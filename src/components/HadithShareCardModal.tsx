import React, { useEffect, useState } from 'react';
import { Copy, Download, FileText, Share2, X } from 'lucide-react';
import type { HadithItem, Lang } from '../types/islam01';
import {
  renderHadithShareCard,
  SHARE_CARD_ARABIC_FONTS,
  SHARE_CARD_FORMATS,
  SHARE_CARD_THEMES,
  SHARE_CARD_URDU_FONTS,
  type ShareCardArabicFontId,
  type ShareCardFormatId,
  type ShareCardThemeId,
  type ShareCardUrduFontId,
} from '../utils/hadithShareCard';
import { localizeRef } from '../utils/localize';
import { copyToClipboard, shareArabicAndTranslation } from '../utils/share';

interface HadithShareCardModalProps {
  item: HadithItem | null;
  lang: Lang;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const HadithShareCardModal: React.FC<HadithShareCardModalProps> = ({
  item,
  lang,
  onClose,
  onToast,
}) => {
  const [themeId, setThemeId] = useState<ShareCardThemeId>('emerald');
  const [formatId, setFormatId] = useState<ShareCardFormatId>('portrait');
  const [arabicFontId, setArabicFontId] = useState<ShareCardArabicFontId>('scheherazade');
  const [urduFontId, setUrduFontId] = useState<ShareCardUrduFontId>('nastaliq');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    setRendering(true);

    void renderHadithShareCard({
      item,
      themeId,
      formatId,
      arabicFontId,
      urduFontId,
      lang,
    })
      .then((res) => {
        if (cancelled) return;
        setPreviewUrl(res.dataUrl);
        setCardBlob(res.blob);
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [item, themeId, formatId, arabicFontId, urduFontId, lang]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const bookSlug =
    (item.bk || 'hadith')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'hadith';
  const fileName = `islam01-${bookSlug}-${item.n || 'daily'}.png`;
  const refLabel = [
    item.bk ? localizeRef(item.bk, lang) : lang === 'ur' ? 'حدیثِ مبارکہ' : 'Prophetic Hadith',
    item.n ? (lang === 'ur' ? `حدیث ${item.n}` : `Hadith ${item.n}`) : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const triggerDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onToast(lang === 'ur' ? 'شیئر کارڈ تصویر ڈاؤن لوڈ ہو گئی' : 'Share Card image downloaded');
  };

  const handleShareImage = async () => {
    if (cardBlob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const file = new File([cardBlob], fileName, { type: 'image/png' });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;
      if (canShareFiles) {
        try {
          await navigator.share({
            title: refLabel || 'Islam01 Hadith',
            text: `${refLabel} — Islam01`,
            files: [file],
          });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }
    }
    triggerDownload();
  };

  const handleCopyImage = async () => {
    if (
      cardBlob &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof ClipboardItem !== 'undefined'
    ) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': cardBlob })]);
        onToast(
          lang === 'ur'
            ? 'شیئر کارڈ تصویر کلپ بورڈ میں کاپی ہو گئی'
            : 'Share Card image copied to clipboard'
        );
        return;
      } catch {
        // Fallback to text copy below
      }
    }
    const fallbackText = `${item.ar}\n\n${item.ur || ''}\n\n— ${refLabel}`;
    const ok = await copyToClipboard(fallbackText);
    if (ok) {
      onToast(
        lang === 'ur'
          ? 'تصویر کاپی سپورٹ نہیں — حدیث کا متن کاپی کر دیا گیا'
          : 'Image copy unsupported here — copied Hadith text instead'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ur' ? 'حدیث شیئر کارڈ' : 'Hadith Share Card'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[var(--card)] border border-[var(--bd)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[var(--mut)]/35 mx-auto mt-2.5 sm:hidden shrink-0" />

        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--bd)] shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[var(--tx)] truncate">
              {lang === 'ur' ? 'حدیث شیئر کارڈ' : 'Hadith Share Card'}
            </h3>
            <p className="text-xs text-[var(--mut)] truncate">{refLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)] active:scale-95 transition-all shrink-0"
            aria-label={lang === 'ur' ? 'بند کریں' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body: Card Preview + Style & Calligraphy Controls */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Card Preview Surface */}
          <div className="rounded-2xl bg-[var(--bg)] border border-[var(--bd)] p-3 flex items-center justify-center min-h-[250px]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={refLabel}
                className={`max-h-[42vh] w-auto rounded-xl shadow-lg object-contain transition-opacity duration-200 ${
                  rendering ? 'opacity-65' : 'opacity-100'
                }`}
              />
            ) : (
              <div className="w-full max-w-[280px] aspect-[4/5] rounded-xl bg-[var(--card-elevated)] animate-pulse" />
            )}
          </div>

          {/* Theme Swatches */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[var(--mut)]">
              {lang === 'ur' ? 'کارڈ کا رنگ و انداز' : 'Card Style & Theme'}
            </span>
            <div
              role="group"
              aria-label={lang === 'ur' ? 'کارڈ تھیم' : 'Card theme'}
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
            >
              {SHARE_CARD_THEMES.map((t) => {
                const selected = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setThemeId(t.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 min-h-[38px] border transition-colors duration-200 ${
                      selected
                        ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                        : 'bg-[var(--bg)] text-[var(--tx)] border-[var(--bd)] hover:border-[var(--pri)]/55'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/45 shrink-0"
                      style={{ background: t.swatch }}
                    />
                    <span>{lang === 'ur' ? t.nameUr : t.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Arabic & Urdu Calligraphy Font Bars + Aspect Ratio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'عربی خط' : 'Arabic Font'}
              </span>
              <div
                role="group"
                aria-label={lang === 'ur' ? 'عربی خط' : 'Arabic font'}
                className="pill-bar-track flex items-center p-1 gap-0.5 overflow-x-auto no-scrollbar"
              >
                {SHARE_CARD_ARABIC_FONTS.map((f) => {
                  const selected = f.id === arabicFontId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setArabicFontId(f.id)}
                      className={`flex-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 min-h-[34px] transition-colors duration-200 ${
                        selected
                          ? 'pill-bar-thumb'
                          : 'text-[var(--mut)] hover:text-[var(--tx)]'
                      }`}
                    >
                      {lang === 'ur' ? f.labelUr : f.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'اردو خط' : 'Urdu Font'}
              </span>
              <div
                role="group"
                aria-label={lang === 'ur' ? 'اردو خط' : 'Urdu font'}
                className="pill-bar-track flex items-center p-1 gap-0.5 overflow-x-auto no-scrollbar"
              >
                {SHARE_CARD_URDU_FONTS.map((f) => {
                  const selected = f.id === urduFontId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setUrduFontId(f.id)}
                      className={`flex-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 min-h-[34px] transition-colors duration-200 ${
                        selected
                          ? 'pill-bar-thumb'
                          : 'text-[var(--mut)] hover:text-[var(--tx)]'
                      }`}
                    >
                      {lang === 'ur' ? f.labelUr : f.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card Aspect Format Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--mut)]">
              {lang === 'ur' ? 'کارڈ سائز' : 'Card Format'}
            </span>
            <div className="pill-bar-track inline-flex items-center p-1 gap-0.5 overflow-x-auto max-w-full no-scrollbar">
              {SHARE_CARD_FORMATS.map((f) => {
                const selected = f.id === formatId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFormatId(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 min-h-[34px] transition-colors duration-200 ${
                      selected
                        ? 'pill-bar-thumb'
                        : 'text-[var(--mut)] hover:text-[var(--tx)]'
                    }`}
                  >
                    {lang === 'ur' ? f.labelUr : f.labelEn}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Footer Rounded Pill Actions */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[var(--bd)] bg-[var(--card)] grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
          <button
            type="button"
            disabled={!previewUrl || rendering}
            onClick={() => void handleShareImage()}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[44px] disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>{lang === 'ur' ? 'کارڈ شیئر' : 'Share Card'}</span>
          </button>
          <button
            type="button"
            disabled={!previewUrl || rendering}
            onClick={triggerDownload}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] text-xs font-semibold min-h-[44px] hover:border-[var(--pri)] disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0 text-[var(--pri)]" />
            <span>{lang === 'ur' ? 'ڈاؤن لوڈ' : 'Download'}</span>
          </button>
          <button
            type="button"
            disabled={!previewUrl || rendering}
            onClick={() => void handleCopyImage()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] text-xs font-semibold min-h-[44px] hover:border-[var(--pri)] disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Copy className="w-4 h-4 shrink-0 text-[var(--pri)]" />
            <span>{lang === 'ur' ? 'تصویر کاپی' : 'Copy Image'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void shareArabicAndTranslation({
                title: refLabel || 'Islam01 Hadith',
                arabic: item.ar,
                translation: item.ur,
                reference: item.ref ? localizeRef(item.ref, lang) : refLabel,
                lang,
                onToast,
              })
            }
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] text-xs font-semibold min-h-[44px] hover:border-[var(--pri)] active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <FileText className="w-4 h-4 shrink-0 text-[var(--pri)]" />
            <span>{lang === 'ur' ? 'متن شیئر' : 'Share Text'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
