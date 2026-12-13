import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { build, loadEnv } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TMP_OUT_DIR = path.join(ROOT_DIR, '.tmp-singlefile');
const OUTPUT_HTML = path.join(ROOT_DIR, 'public', 'islam01.html');

function mimeForExt(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.woff2':
      return 'font/woff2';
    case '.woff':
      return 'font/woff';
    case '.ttf':
      return 'font/ttf';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.svg':
      return 'image/svg+xml';
    case '.webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}

function toDataUri(filePath) {
  const buf = fs.readFileSync(filePath);
  return `data:${mimeForExt(filePath)};base64,${buf.toString('base64')}`;
}

function replaceAllLiteral(haystack, needle, replacement) {
  return haystack.split(needle).join(replacement);
}

async function main() {
  const env = loadEnv('production', ROOT_DIR, '');
  const mapsKey =
    env.VITE_GOOGLE_MAPS_API_KEY ||
    env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    '';

  fs.rmSync(TMP_OUT_DIR, { recursive: true, force: true });

  await build({
    configFile: false,
    root: ROOT_DIR,
    mode: 'production',
    base: './',
    publicDir: false,
    logLevel: 'warn',
    define: {
      'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(mapsKey),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'virtual-pwa-register-noop',
        resolveId(id) {
          if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
          return null;
        },
        load(id) {
          if (id === '\0virtual:pwa-register') {
            return 'export function registerSW() { return () => Promise.resolve(); }';
          }
          return null;
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': ROOT_DIR,
      },
    },
    build: {
      outDir: TMP_OUT_DIR,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 0,
      sourcemap: false,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          format: 'iife',
          name: 'Islam01App',
          codeSplitting: false,
          entryFileNames: 'assets/app.js',
          chunkFileNames: 'assets/[name].js',
          assetFileNames: 'assets/[name][extname]',
        },
      },
    },
  });

  const assetsDir = path.join(TMP_OUT_DIR, 'assets');
  const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];

  const jsFile = assetFiles.find((f) => f.endsWith('.js'));
  const cssFiles = assetFiles.filter((f) => f.endsWith('.css'));

  if (!jsFile) {
    throw new Error('Standalone build did not emit a JS bundle.');
  }

  let jsBundle = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');

  // Inline static CSS and embed local offline Urdu/Arabic .woff2 fonts as base64 data URIs
  let cssBundle = cssFiles
    .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
    .join('\n');

  // Strip redundant legacy .woff fallback when .woff2 is present to keep standalone HTML compact
  cssBundle = cssBundle.replace(
    /,\s*url\((['"]?)[^)'"]+\.woff\1\)\s*format\((['"]?)woff\2\)/gi,
    ''
  );

  // Inline any referenced built asset URLs (fonts, images) inside CSS
  cssBundle = cssBundle.replace(/url\((['"]?)([^)'"]+)\1\)/g, (full, _q, rawUrl) => {
    if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('http')) {
      return full;
    }
    const cleanRel = rawUrl.replace(/^\.?\/+/, '');
    const candidateA = path.join(TMP_OUT_DIR, cleanRel);
    const candidateB = path.join(assetsDir, path.basename(cleanRel));
    const resolved = fs.existsSync(candidateA)
      ? candidateA
      : fs.existsSync(candidateB)
        ? candidateB
        : null;
    if (!resolved) {
      return full;
    }
    return `url("${toDataUri(resolved)}")`;
  });

  // Inline brand logo and PWA icon directly inside JS & HTML for 100% file:// compatibility
  const logoPath = path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'FB_IMG_1794836964701_fd20ffca.jpg');
  const icon192Path = path.join(ROOT_DIR, 'public', 'pwa-192x192.png');

  const logoDataUri = fs.existsSync(logoPath) ? toDataUri(logoPath) : '';
  const icon192DataUri = fs.existsSync(icon192Path) ? toDataUri(icon192Path) : '';

  if (logoDataUri) {
    jsBundle = replaceAllLiteral(
      jsBundle,
      '/assets/aistudio/FB_IMG_1794836964701_fd20ffca.jpg',
      logoDataUri
    );
  }
  if (icon192DataUri) {
    jsBundle = replaceAllLiteral(jsBundle, '/pwa-192x192.png', icon192DataUri);
  }

  // Prevent premature closing of inline style/script tags inside HTML
  const safeCss = cssBundle.replace(/<\/style/gi, '<\\/style');
  const safeJs = jsBundle.replace(/<\/script/gi, '<\\/script');

  // Construct self-contained index.html from source index.html
  let html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  // Remove Vite module entry script, modulepreload, or external stylesheet tags
  html = html.replace(/<script\b[^>]*type=["']module["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');
  html = html.replace(/<link\b[^>]*rel=["'](?:modulepreload|stylesheet|manifest)["'][^>]*\/?>\s*/gi, (tag) => {
    // Keep external Google Fonts stylesheet links as optional online enhancement
    if (/fonts\.googleapis\.com/i.test(tag)) return tag;
    return '';
  });

  if (icon192DataUri) {
    html = replaceAllLiteral(html, '/apple-touch-icon.png', icon192DataUri);
    html = replaceAllLiteral(html, '/pwa-192x192.png', icon192DataUri);
  }

  const headCloseIdx = html.lastIndexOf('</head>');
  if (headCloseIdx === -1) {
    throw new Error('Could not locate </head> in index.html');
  }
  html = `${html.slice(0, headCloseIdx)}  <style>\n${safeCss}\n  </style>\n${html.slice(headCloseIdx)}`;

  const bodyCloseIdx = html.lastIndexOf('</body>');
  if (bodyCloseIdx === -1) {
    throw new Error('Could not locate </body> in index.html');
  }
  html = `${html.slice(0, bodyCloseIdx)}  <script>\n${safeJs}\n  </script>\n${html.slice(bodyCloseIdx)}`;

  fs.mkdirSync(path.dirname(OUTPUT_HTML), { recursive: true });
  fs.writeFileSync(OUTPUT_HTML, html, 'utf8');
  fs.rmSync(TMP_OUT_DIR, { recursive: true, force: true });

  const sizeMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
  console.log(`Generated standalone HTML: ${path.relative(ROOT_DIR, OUTPUT_HTML)} (${sizeMb} MB)`);
}

main().catch((err) => {
  fs.rmSync(TMP_OUT_DIR, { recursive: true, force: true });
  console.error(err);
  process.exit(1);
});
