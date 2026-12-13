package com.islam01.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        final WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.addJavascriptInterface(new Islam01DownloadBridge(), "Islam01DownloadBridge");
            webView.setDownloadListener(new DownloadListener() {
                @Override
                public void onDownloadStart(
                    String url,
                    String userAgent,
                    String contentDisposition,
                    String mimeType,
                    long contentLength
                ) {
                    final String safeMime = (mimeType != null && !mimeType.trim().isEmpty())
                        ? mimeType
                        : "application/octet-stream";
                    final String guessedName = URLUtil.guessFileName(url, contentDisposition, safeMime);

                    if (url != null && url.startsWith("data:")) {
                        new Islam01DownloadBridge().saveDataUrl(url, guessedName, safeMime);
                        return;
                    }

                    if (url != null && url.startsWith("blob:")) {
                        final String safeUrlJson = org.json.JSONObject.quote(url);
                        final String safeNameJson = org.json.JSONObject.quote(guessedName);
                        final String safeMimeJson = org.json.JSONObject.quote(safeMime);
                        final String js = "(function(){"
                            + "fetch(" + safeUrlJson + ")"
                            + ".then(function(r){return r.blob();})"
                            + ".then(function(b){"
                            + "var reader=new FileReader();"
                            + "reader.onloadend=function(){"
                            + "if(window.Islam01DownloadBridge&&reader.result){"
                            + "window.Islam01DownloadBridge.saveDataUrl(reader.result," + safeNameJson + "," + safeMimeJson + ");"
                            + "}"
                            + "};"
                            + "reader.readAsDataURL(b);"
                            + "})"
                            + ".catch(function(){});"
                            + "})();";
                        webView.post(() -> webView.evaluateJavascript(js, null));
                    }
                }
            });
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView currentWebView = getBridge() != null ? getBridge().getWebView() : null;
                if (currentWebView != null && currentWebView.canGoBack()) {
                    currentWebView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });
    }

    public class Islam01DownloadBridge {
        @JavascriptInterface
        public void saveDataUrl(String dataUrl, String suggestedFilename, String fallbackMimeType) {
            if (dataUrl == null || !dataUrl.startsWith("data:")) {
                return;
            }
            try {
                int commaIdx = dataUrl.indexOf(',');
                if (commaIdx <= 5) {
                    return;
                }
                String header = dataUrl.substring(5, commaIdx);
                String payload = dataUrl.substring(commaIdx + 1);
                String mimeType = fallbackMimeType != null && !fallbackMimeType.isEmpty()
                    ? fallbackMimeType
                    : "application/octet-stream";

                int semiIdx = header.indexOf(';');
                if (semiIdx > 0) {
                    mimeType = header.substring(0, semiIdx);
                } else if (!header.isEmpty() && !header.contains("base64")) {
                    mimeType = header;
                }

                byte[] bytes = header.contains(";base64")
                    ? Base64.decode(payload, Base64.DEFAULT)
                    : Uri.decode(payload).getBytes(StandardCharsets.UTF_8);

                String cleanName = sanitizeFilename(suggestedFilename, mimeType);
                saveBytesToDownloads(bytes, cleanName, mimeType);

                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "Saved to Downloads/Islam01: " + cleanName,
                    Toast.LENGTH_LONG
                ).show());
            } catch (Exception ignored) {
                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "Unable to save file to Downloads",
                    Toast.LENGTH_SHORT
                ).show());
            }
        }

        private String sanitizeFilename(String name, String mimeType) {
            String base = (name == null || name.trim().isEmpty()) ? "islam01-export" : name.trim();
            base = base.replaceAll("[\\\\/:*?\"<>|]", "_");
            if (!base.contains(".")) {
                String ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType);
                if (ext != null && !ext.isEmpty()) {
                    base = base + "." + ext;
                }
            }
            return base;
        }

        private void saveBytesToDownloads(byte[] data, String filename, String mimeType) throws Exception {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Islam01");

                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    throw new IllegalStateException("Failed to create MediaStore download entry");
                }
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) {
                        throw new IllegalStateException("Failed to open output stream");
                    }
                    out.write(data);
                    out.flush();
                }
            } else {
                File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                File appDir = new File(downloadsDir, "Islam01");
                if (!appDir.exists() && !appDir.mkdirs()) {
                    throw new IllegalStateException("Failed to create Downloads directory");
                }
                File outFile = new File(appDir, filename);
                try (FileOutputStream out = new FileOutputStream(outFile)) {
                    out.write(data);
                    out.flush();
                }
            }
        }
    }
}
