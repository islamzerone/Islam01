import type { Lang } from '../types/islam01';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export async function shareArabicAndTranslation(params: {
  title?: string;
  arabic: string;
  translation?: string;
  reference?: string;
  lang: Lang;
  onToast: (msg: string) => void;
}): Promise<void> {
  const { title = 'Islam01', arabic, translation, reference, lang, onToast } = params;
  const appUrl = window.location.href.split('#')[0];
  const parts = [arabic.trim()];
  if (translation && translation.trim()) {
    parts.push(translation.trim());
  }
  if (reference && reference.trim()) {
    parts.push(`— ${reference.trim()}`);
  }
  parts.push(`Islam01: ${appUrl}`);
  const text = parts.filter(Boolean).join('\n\n');

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
    }
  }

  const copied = await copyToClipboard(text);
  if (copied) {
    onToast(
      lang === 'ur'
        ? 'عربی اور ترجمہ کاپی ہو گیا — اب کہیں بھی پیسٹ کر کے شیئر کریں'
        : 'Copied Arabic & translation — paste anywhere to share'
    );
  }
}
