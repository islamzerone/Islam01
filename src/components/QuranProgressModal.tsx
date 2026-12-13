import React, { useEffect, useState } from 'react';
import { BookCheck, Check, Download, LayoutGrid, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getSurahName, SURAH_NAMES } from '../data/islamicData';
import type { Lang } from '../types/islam01';

export interface JuzProgressItem {
  juz: number;
  ar: string;
  en: string;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  surahNums: number[];
  finishedSurahs: number[];
  isCompleted: boolean;
  isCurrent: boolean;
  juzPct: number;
}

interface QuranProgressModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  lastReadSurah: number | null;
  completedCount: number;
  remainingCount: number;
  completionPct: number;
  completedJuzCount: number;
  juzProgressList: JuzProgressItem[];
  currentActiveJuz: JuzProgressItem;
  selectedJuzNum: number;
  onSelectJuzNum: (juz: number) => void;
  hasFullOfflineQuran: boolean;
  downloadingAllQuran: boolean;
  onDownloadFullQuranOffline: () => void;
  onOpenSurah: (surahIdx: number, verseIdx?: number | null) => void;
  celebrationKey: number;
}

interface ConfettiParticle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  size: number;
  color: string;
  delay: number;
}

const CONFETTI_PARTICLES: ConfettiParticle[] = [
  { id: 0, x: -78, y: -22, rotate: -35, size: 6, color: '#10b981', delay: 0 },
  { id: 1, x: -54, y: -30, rotate: 28, size: 5, color: '#d4af37', delay: 0.03 },
  { id: 2, x: -32, y: -24, rotate: -20, size: 6, color: '#14b8a6', delay: 0.05 },
  { id: 3, x: -12, y: -32, rotate: 42, size: 5, color: '#f59e0b', delay: 0.02 },
  { id: 4, x: 10, y: -30, rotate: -40, size: 6, color: '#10b981', delay: 0.04 },
  { id: 5, x: 34, y: -25, rotate: 25, size: 5, color: '#d4af37', delay: 0.01 },
  { id: 6, x: 58, y: -28, rotate: -30, size: 6, color: '#0d9488', delay: 0.06 },
  { id: 7, x: 80, y: -20, rotate: 38, size: 5, color: '#fbbf24', delay: 0.03 },
  { id: 8, x: -42, y: 18, rotate: 22, size: 4, color: '#d4af37', delay: 0.05 },
  { id: 9, x: 0, y: 20, rotate: -26, size: 5, color: '#10b981', delay: 0.04 },
  { id: 10, x: 44, y: 18, rotate: 32, size: 4, color: '#14b8a6', delay: 0.02 },
  { id: 11, x: 68, y: 14, rotate: -18, size: 4, color: '#f59e0b', delay: 0.06 },
];

export const ConfettiBurst: React.FC<{ burstKey: number; active: boolean }> = ({
  burstKey,
  active,
}) => {
  const shouldReduceMotion = useReducedMotion();
  if (!active || burstKey <= 0 || shouldReduceMotion) return null;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-10"
    >
      {CONFETTI_PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.3, rotate: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: p.x,
            y: p.y,
            scale: [0.3, 1.15, 0.9, 0.4],
            rotate: p.rotate,
          }}
          transition={{
            duration: 0.85,
            delay: p.delay,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
          className="absolute rounded-[2px]"
        />
      ))}
    </div>
  );
};

export const QuranProgressModal: React.FC<QuranProgressModalProps> = ({
  open,
  onClose,
  lang,
  lastReadSurah,
  completedCount,
  remainingCount,
  completionPct,
  completedJuzCount,
  juzProgressList,
  currentActiveJuz,
  selectedJuzNum,
  onSelectJuzNum,
  hasFullOfflineQuran,
  downloadingAllQuran,
  onDownloadFullQuranOffline,
  onOpenSurah,
  celebrationKey,
}) => {
  const [juzGridExpanded, setJuzGridExpanded] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const inspectedJuz =
    juzProgressList.find((j) => j.juz === selectedJuzNum) || currentActiveJuz;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ur' ? 'قرآنِ پاک خوانی کی پیشرفت' : 'Quran Reading Progress'}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--card)] border border-[var(--bd)] p-4 sm:p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="w-10 h-1 rounded-full bg-[var(--bd)] mx-auto sm:hidden" />

            {/* Compact Header */}
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                  <BookCheck className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-[var(--tx)] leading-snug">
                    {lang === 'ur' ? 'قرآنِ پاک خوانی کی پیشرفت' : 'Quran Reading Progress'}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[var(--mut)] tabular-nums">
                    {completedCount > 0
                      ? lang === 'ur'
                        ? `114 میں سے ${completedCount} سورتیں · ${completedJuzCount}/30 پارے · ${remainingCount} باقی`
                        : `${completedCount}/114 Surahs · ${completedJuzCount}/30 Juz · ${remainingCount} remaining`
                      : lang === 'ur'
                        ? 'اپنی پیشرفت دیکھنے کے لیے تلاوت شروع کریں'
                        : 'Start reading to track all 114 Surahs & 30 Juz'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-extrabold tabular-nums text-[var(--pri)] whitespace-nowrap">
                  {completedCount}/114 · {completionPct}%
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)] transition-colors"
                  aria-label={lang === 'ur' ? 'بند کریں' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Primary Animated Progress Bar with Confetti + Spring Scale */}
            <div className="relative py-1">
              <ConfettiBurst burstKey={celebrationKey} active={open && celebrationKey > 0} />
              <motion.div
                key={`modal-bar-${celebrationKey}`}
                role="progressbar"
                aria-valuenow={completedCount}
                aria-valuemin={0}
                aria-valuemax={114}
                aria-label={
                  lang === 'ur'
                    ? `قرآن کی ${completedCount} سورتیں مکمل`
                    : `${completedCount} of 114 Surahs completed`
                }
                initial={shouldReduceMotion ? false : { scale: 1 }}
                animate={
                  shouldReduceMotion || celebrationKey <= 0
                    ? { scale: 1 }
                    : { scale: [1, 1.035, 1] }
                }
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-2.5 w-full rounded-full bg-[var(--bg)] border border-[var(--bd)] overflow-hidden origin-center"
              >
                <motion.div
                  className="h-full rounded-full"
                  initial={
                    shouldReduceMotion
                      ? { width: `${completionPct}%` }
                      : { width: `${Math.max(0, completionPct - 6)}%` }
                  }
                  animate={{ width: `${completionPct}%` }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    background: 'linear-gradient(90deg, var(--pri), var(--acc))',
                  }}
                />
              </motion.div>
            </div>

            {/* 30-Juz Interactive Visualization */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                  {lang === 'ur'
                    ? '30 پاروں کی پیشرفت (کسی پارے پر دبائیں)'
                    : '30-Juz Breakdown (tap any Juz)'}
                </span>
                <button
                  type="button"
                  onClick={() => setJuzGridExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pri)] hover:underline whitespace-nowrap min-h-[30px]"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>
                    {juzGridExpanded
                      ? lang === 'ur'
                        ? 'مختصر پٹی'
                        : 'Compact Strip'
                      : lang === 'ur'
                        ? 'تمام 30 پارے'
                        : 'All 30 Juz'}
                  </span>
                </button>
              </div>

              <div
                role="listbox"
                aria-label={lang === 'ur' ? 'تیس پاروں کی پیشرفت' : '30 Juz progress map'}
                className={
                  juzGridExpanded
                    ? 'grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-1.5'
                    : 'flex items-stretch gap-1.5 overflow-x-auto pb-1.5 snap-x'
                }
              >
                {juzProgressList.map((j) => {
                  const isSelected = inspectedJuz.juz === j.juz;
                  const displaySegments =
                    j.surahNums.length <= 10
                      ? j.surahNums
                      : j.surahNums.filter(
                          (_, i) =>
                            i % Math.ceil(j.surahNums.length / 8) === 0 ||
                            i === j.surahNums.length - 1
                        );
                  return (
                    <button
                      key={j.juz}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => onSelectJuzNum(j.juz)}
                      className={`snap-start rounded-xl border p-2 text-start transition-colors flex flex-col justify-between gap-1 min-h-[56px] ${
                        juzGridExpanded ? 'w-full' : 'min-w-[84px] sm:min-w-[92px] shrink-0'
                      } ${
                        isSelected
                          ? 'border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_12%,var(--card))] ring-2 ring-[var(--pri)]/25'
                          : j.isCompleted
                            ? 'border-[color-mix(in_srgb,var(--pri)_45%,var(--bd))] bg-[color-mix(in_srgb,var(--pri)_6%,var(--bg))]'
                            : j.isCurrent
                              ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_10%,var(--bg))]'
                              : 'border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span
                          className={`text-[11px] font-bold tabular-nums ${
                            j.isCompleted
                              ? 'text-[var(--pri)]'
                              : j.isCurrent
                                ? 'text-[var(--acc)]'
                                : 'text-[var(--tx)]'
                          }`}
                        >
                          {lang === 'ur' ? `پارہ ${j.juz}` : `Juz ${j.juz}`}
                        </span>
                        {j.isCompleted ? (
                          <Check className="w-3 h-3 text-[var(--pri)] shrink-0" />
                        ) : (
                          <span className="text-[10px] font-semibold text-[var(--mut)] tabular-nums">
                            {j.finishedSurahs.length}/{j.surahNums.length}
                          </span>
                        )}
                      </div>

                      <div className="font-arabic text-[11px] leading-tight text-[var(--tx)] truncate w-full">
                        {j.ar}
                      </div>

                      <div className="flex items-center gap-0.5 w-full pt-0.5" aria-hidden="true">
                        {displaySegments.map((sn) => {
                          const isLastSurahSegment =
                            lastReadSurah !== null && sn === lastReadSurah + 1;
                          const isFinishedSegment = sn <= completedCount;
                          return (
                            <span
                              key={sn}
                              className={`h-1 flex-1 rounded-full ${
                                isLastSurahSegment
                                  ? 'bg-[var(--acc)]'
                                  : isFinishedSegment
                                    ? 'bg-[var(--pri)]'
                                    : 'bg-[var(--bd)]'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Selected Juz Surah Strip */}
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-2.5 sm:p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap text-xs font-bold text-[var(--tx)] tabular-nums">
                      <span>
                        {lang === 'ur'
                          ? `پارہ ${inspectedJuz.juz} · ${inspectedJuz.ar}`
                          : `Juz ${inspectedJuz.juz} · ${inspectedJuz.en}`}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--mut)]">
                        ({inspectedJuz.startSurah}:{inspectedJuz.startAyah} –{' '}
                        {inspectedJuz.endSurah}:{inspectedJuz.endAyah})
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--mut)] tabular-nums">
                      {inspectedJuz.isCompleted
                        ? lang === 'ur'
                          ? 'اس پارے کی تمام سورتیں مکمل ہیں'
                          : 'All Surahs in this Juz completed'
                        : lang === 'ur'
                          ? `${inspectedJuz.surahNums.length} میں سے ${inspectedJuz.finishedSurahs.length} سورتیں مکمل`
                          : `${inspectedJuz.finishedSurahs.length} of ${inspectedJuz.surahNums.length} Surahs reached`}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSurah(
                        inspectedJuz.startSurah - 1,
                        Math.max(0, inspectedJuz.startAyah - 1)
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_10%,var(--card))] text-[11px] font-bold text-[var(--pri)] hover:bg-[var(--pri)] hover:text-[var(--on)] transition-colors whitespace-nowrap min-h-[32px]"
                  >
                    {lang === 'ur'
                      ? `پارہ ${inspectedJuz.juz} کھولیں`
                      : `Open Juz ${inspectedJuz.juz}`}
                  </button>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`modal-juz-strip-${inspectedJuz.juz}`}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: lang === 'ur' ? -12 : 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: lang === 'ur' ? 10 : -10 }}
                    transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                  >
                    {inspectedJuz.surahNums.map((sn, sIdx) => {
                      const idx = sn - 1;
                      const isFinished = sn <= completedCount;
                      const isLastHere = lastReadSurah === idx;
                      return (
                        <motion.button
                          key={sn}
                          type="button"
                          initial={
                            shouldReduceMotion
                              ? { opacity: 1 }
                              : { opacity: 0, y: 6, x: lang === 'ur' ? -8 : 8 }
                          }
                          animate={{ opacity: 1, y: 0, x: 0 }}
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : {
                                  duration: 0.2,
                                  delay: Math.min(sIdx, 10) * 0.024,
                                  ease: [0.16, 1, 0.3, 1],
                                }
                          }
                          onClick={() => {
                            onClose();
                            onOpenSurah(idx);
                          }}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[32px] tabular-nums ${
                            isLastHere
                              ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_16%,var(--card))] text-[var(--tx)] font-bold'
                              : isFinished
                                ? 'border-[var(--pri)]/50 bg-[color-mix(in_srgb,var(--pri)_12%,var(--card))] text-[var(--pri)]'
                                : 'border-[var(--bd)] bg-[var(--card)] text-[var(--mut)] hover:text-[var(--tx)] hover:border-[var(--pri)]'
                          }`}
                        >
                          {isFinished && <Check className="w-3 h-3 text-[var(--pri)] shrink-0" />}
                          <span>
                            {sn}. {getSurahName(idx, lang)}
                          </span>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Compact Footer */}
            <div className="flex items-center justify-between gap-2.5 flex-wrap pt-2 border-t border-[var(--bd)]">
              <div className="min-w-0 text-xs text-[var(--tx)]">
                {lastReadSurah !== null && SURAH_NAMES[lastReadSurah] ? (
                  <span>
                    <span className="text-[var(--mut)]">
                      {lang === 'ur' ? 'آخری بار:' : 'Last read:'}
                    </span>{' '}
                    <b className="tabular-nums text-[var(--pri)]">
                      {lastReadSurah + 1}. {getSurahName(lastReadSurah, lang)}
                    </b>
                    <span className="text-[11px] text-[var(--mut)] tabular-nums">
                      {' '}
                      · {lang === 'ur' ? `پارہ ${currentActiveJuz.juz}` : `Juz ${currentActiveJuz.juz}`}
                    </span>
                  </span>
                ) : (
                  <span className="text-[var(--mut)]">
                    {lang === 'ur'
                      ? 'آخری پڑھی گئی سورت کی بنیاد پر خودکار پیشرفت'
                      : 'Updates automatically as you read or mark Surahs'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!hasFullOfflineQuran && (
                  <button
                    type="button"
                    disabled={downloadingAllQuran}
                    onClick={onDownloadFullQuranOffline}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] disabled:opacity-50 min-h-[36px]"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--pri)]" />
                    <span>
                      {downloadingAllQuran
                        ? lang === 'ur'
                          ? 'محفوظ ہو رہا ہے…'
                          : 'Saving…'
                        : lang === 'ur'
                          ? 'آف لائن محفوظ'
                          : 'Save Offline'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSurah(
                      lastReadSurah !== null && SURAH_NAMES[lastReadSurah] ? lastReadSurah : 0
                    );
                  }}
                  className="px-4 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold whitespace-nowrap min-h-[36px]"
                >
                  {lastReadSurah !== null && SURAH_NAMES[lastReadSurah]
                    ? lang === 'ur'
                      ? 'جاری رکھیں'
                      : 'Continue'
                    : lang === 'ur'
                      ? 'تلاوت شروع کریں'
                      : 'Start Reading'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
