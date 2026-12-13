import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Moon, RotateCcw, Sun } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SKINS } from '../data/islamicData';
import type { Lang, SkinId, ThemeMode } from '../types/islam01';

interface SkinPreviewCardProps {
  lang: Lang;
  themeMode: ThemeMode;
  appliedSkin: SkinId;
  previewSkin: SkinId;
  ramadanMode: boolean;
  onResetPreview: () => void;
  onApplySkin: (skinId: SkinId) => void;
}

export const SkinPreviewCard: React.FC<SkinPreviewCardProps> = ({
  lang,
  themeMode,
  appliedSkin,
  previewSkin,
  ramadanMode,
  onResetPreview,
  onApplySkin,
}) => {
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>(themeMode);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setPreviewTheme(themeMode);
  }, [themeMode]);

  const skinMeta = SKINS.find((s) => s.id === previewSkin) || SKINS[0];
  const skinTitle = lang === 'ur' ? skinMeta.nameUr : skinMeta.name;
  const isApplied = previewSkin === appliedSkin;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--mut)]">
          {lang === 'ur' ? 'تھیم کا پیش نظارہ' : 'Theme preview'}
        </span>
        <span className="text-[11px] font-semibold text-[var(--mut)] whitespace-nowrap">
          {isApplied
            ? lang === 'ur'
              ? 'فی الحال لاگو ہے'
              : 'Currently active'
            : lang === 'ur'
              ? 'لاگو کرنے سے پہلے پیش نظارہ'
              : 'Preview before applying'}
        </span>
      </div>

      <div
        data-skin-preview={previewSkin}
        data-preview-theme={previewTheme}
        className="rounded-2xl border border-[var(--pv-bd)] bg-[var(--pv-bg)] overflow-hidden shadow-sm transition-colors duration-200"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${previewSkin}-${previewTheme}`}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.72, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.72 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Miniature Hero Header Preview */}
            <div className="hero-pattern bg-gradient-to-br from-[var(--pv-g1)] to-[var(--pv-g2)] px-3.5 py-3 text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold tracking-tight truncate">
                  {skinTitle}
                </div>
                <div className="text-[11px] text-white/80 tabular-nums flex items-center gap-1.5 whitespace-nowrap">
                  <span>{lang === 'ur' ? 'فجر' : 'Fajr'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--pv-acc)] font-semibold">05:12</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {previewTheme === 'dark'
                      ? lang === 'ur'
                        ? 'رات'
                        : 'Dark'
                      : lang === 'ur'
                        ? 'روشن'
                        : 'Light'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setPreviewTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
                }
                aria-label={
                  lang === 'ur'
                    ? 'پیش نظارہ روشن یا رات تھیم تبدیل کریں'
                    : 'Toggle preview light or dark mode'
                }
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-colors"
              >
                {previewTheme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Miniature App Canvas & Card Surface Preview */}
            <div className="p-3 space-y-2.5 bg-[var(--pv-bg)]">
              <div className="rounded-xl border border-[var(--pv-bd)] bg-[var(--pv-card)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <BookOpen className="w-3.5 h-3.5 text-[var(--pv-pri)] shrink-0" />
                    <span className="text-xs font-bold text-[var(--pv-tx)] truncate">
                      {lang === 'ur' ? 'سورۃ الفاتحہ' : 'Surah Al-Fatiha'}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-[var(--pv-acc)] tabular-nums whitespace-nowrap shrink-0">
                    {lang === 'ur' ? '۷ آیات' : '7 verses'}
                  </span>
                </div>

                <div
                  className="font-arabic text-base leading-relaxed text-[var(--pv-tx)]"
                  dir="rtl"
                >
                  بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ
                </div>

                <p className="text-[11px] text-[var(--pv-mut)] leading-snug">
                  {lang === 'ur'
                    ? 'شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے'
                    : 'In the name of Allah, the Entirely Merciful, the Especially Merciful.'}
                </p>

                {/* Sample Progress Bar & Swatch Tokens */}
                <div
                  aria-hidden="true"
                  className="h-1.5 w-full rounded-full bg-[var(--pv-bg)] border border-[var(--pv-bd)] overflow-hidden"
                >
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[var(--pv-pri)] to-[var(--pv-acc)]" />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="px-3 py-1 rounded-lg bg-[var(--pv-pri)] text-[var(--pv-on)] text-[11px] font-bold whitespace-nowrap">
                    {lang === 'ur' ? 'تلاوت جاری رکھیں' : 'Continue reading'}
                  </span>
                  <span className="px-3 py-1 rounded-lg border border-[var(--pv-bd)] text-[var(--pv-tx)] text-[11px] font-semibold whitespace-nowrap">
                    {lang === 'ur' ? 'حوالہ' : 'Reference'}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Preview-to-Apply Action Footer */}
        <div className="px-3 py-2.5 border-t border-[var(--pv-bd)] bg-[var(--pv-card)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-3 h-3 rounded-full bg-[var(--pv-pri)] shrink-0"
              aria-hidden="true"
            />
            <span
              className="w-3 h-3 rounded-full bg-[var(--pv-acc)] shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-bold text-[var(--pv-tx)] truncate">
              {skinTitle}
            </span>
          </div>

          {isApplied ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--pv-pri)] whitespace-nowrap shrink-0">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ur' ? 'لاگو شدہ' : 'Applied'}</span>
            </span>
          ) : (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onResetPreview}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--pv-bd)] text-[var(--pv-tx)] text-xs font-semibold min-h-[38px] whitespace-nowrap hover:border-[var(--pv-pri)] transition-colors"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>{lang === 'ur' ? 'منسوخ' : 'Reset'}</span>
              </button>
              <button
                type="button"
                onClick={() => onApplySkin(previewSkin)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--pv-pri)] text-[var(--pv-on)] text-xs font-bold min-h-[38px] whitespace-nowrap transition-opacity hover:opacity-95"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'ur' ? 'تھیم لاگو کریں' : 'Apply Theme'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {ramadanMode && (
        <p className="text-[11px] text-[var(--mut)] leading-snug">
          {lang === 'ur'
            ? 'رمضان موڈ فعال ہے۔ پوری ایپ پر یہ تھیم دیکھنے کے لیے رمضان موڈ بند کریں۔'
            : 'Ramadan Mode is currently active and overrides skin colors across the app until turned off.'}
        </p>
      )}
    </div>
  );
};
