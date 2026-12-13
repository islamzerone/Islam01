import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Play,
  Share2,
  Shuffle,
  Square,
  Volume2,
} from 'lucide-react';
import { DAILY_DUAS, DAILY_DUA_CATEGORIES, QARIS } from '../data/islamicData';
import type { DailyDuaItem, DuaCategoryKey, Lang } from '../types/islam01';
import { shareArabicAndTranslation } from '../utils/share';

interface DailyDuaWidgetProps {
  lang: Lang;
  qariId: string;
  favoriteDuaIds: string[];
  learnedDuaIds: string[];
  onToggleFavoriteDua: (id: string) => void;
  onToggleLearnedDua: (id: string) => void;
  onOpenAllDuas: () => void;
  onToast: (msg: string) => void;
}

const pad3 = (n: number) => String(n).padStart(3, '0');

function getDailySeededIndex(date: Date, length: number): number {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % Math.max(1, length);
}

export const DailyDuaWidget: React.FC<DailyDuaWidgetProps> = ({
  lang,
  qariId,
  favoriteDuaIds,
  learnedDuaIds,
  onToggleFavoriteDua,
  onToggleLearnedDua,
  onOpenAllDuas,
  onToast,
}) => {
  const seededIdx = useMemo(
    () => getDailySeededIndex(new Date(), DAILY_DUAS.length),
    []
  );
  const [selectedCategory, setSelectedCategory] = useState<'all' | DuaCategoryKey>('all');
  const [activeIdx, setActiveIdx] = useState<number>(seededIdx);
  const [viewMode, setViewMode] = useState<'daily' | 'checklist' | 'favorites'>('daily');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioLoadingId, setAudioLoadingId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef(0);

  const stopAudio = useCallback(() => {
    playTokenRef.current++;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setPlayingId(null);
    setAudioLoadingId(null);
  }, []);

  useEffect(() => {
    audioRef.current = new Audio();
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const speakArabicFallback = useCallback(
    (dua: DailyDuaItem, token: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (playTokenRef.current === token) {
          setPlayingId(null);
          setAudioLoadingId(null);
          onToast(
            lang === 'ur'
              ? 'اس ڈیوائس پر آڈیو تلاوت دستیاب نہیں۔'
              : 'Audio recitation is unavailable on this device.'
          );
        }
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(dua.ar);
        const voices = window.speechSynthesis.getVoices();
        const arabicVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('ar')) || null;
        if (arabicVoice) {
          utter.voice = arabicVoice;
          utter.lang = arabicVoice.lang;
        } else {
          utter.lang = 'ar-SA';
        }
        utter.rate = 0.84;
        utter.pitch = 1.0;

        utter.onstart = () => {
          if (playTokenRef.current === token) {
            setAudioLoadingId(null);
            setPlayingId(dua.id);
          }
        };
        utter.onend = () => {
          if (playTokenRef.current === token) {
            setPlayingId(null);
            setAudioLoadingId(null);
          }
        };
        utter.onerror = () => {
          if (playTokenRef.current === token) {
            setPlayingId(null);
            setAudioLoadingId(null);
            onToast(
              lang === 'ur'
                ? 'آڈیو چلانے میں دشواری پیش آئی۔'
                : 'Could not play audio recitation.'
            );
          }
        };

        setAudioLoadingId(null);
        setPlayingId(dua.id);
        window.speechSynthesis.speak(utter);
      } catch {
        if (playTokenRef.current === token) {
          setPlayingId(null);
          setAudioLoadingId(null);
        }
      }
    },
    [lang, onToast]
  );

  const playDua = useCallback(
    (dua: DailyDuaItem) => {
      stopAudio();
      const token = ++playTokenRef.current;

      if (dua.quranVerse && audioRef.current) {
        const qari = QARIS.find((q) => q.id === qariId) || QARIS[0];
        const url = `https://everyayah.com/data/${qari.folder}/${pad3(dua.quranVerse.surah)}${pad3(dua.quranVerse.ayah)}.mp3`;
        const audio = audioRef.current;
        setAudioLoadingId(dua.id);

        audio.oncanplay = () => {
          if (playTokenRef.current === token) {
            setAudioLoadingId(null);
            setPlayingId(dua.id);
          }
        };
        audio.onended = () => {
          if (playTokenRef.current === token) {
            setPlayingId(null);
            setAudioLoadingId(null);
          }
        };
        audio.onerror = () => {
          if (playTokenRef.current === token) {
            speakArabicFallback(dua, token);
          }
        };
        audio.src = url;
        audio.play().catch(() => {
          if (playTokenRef.current === token) {
            speakArabicFallback(dua, token);
          }
        });
        return;
      }

      speakArabicFallback(dua, token);
    },
    [qariId, speakArabicFallback, stopAudio]
  );

  const filteredDuas = useMemo(
    () =>
      selectedCategory === 'all'
        ? DAILY_DUAS
        : DAILY_DUAS.filter((d) => d.category === selectedCategory),
    [selectedCategory]
  );

  const handleSelectCategory = (catId: 'all' | DuaCategoryKey) => {
    stopAudio();
    setSelectedCategory(catId);
    setActiveIdx(catId === 'all' ? seededIdx : 0);
  };

  const safeIdx =
    filteredDuas.length > 0 ? Math.min(activeIdx, filteredDuas.length - 1) : 0;
  const activeDua = filteredDuas[safeIdx] || DAILY_DUAS[0];

  const shuffleAnotherDua = () => {
    stopAudio();
    setViewMode('daily');
    setActiveIdx((prev) => {
      if (filteredDuas.length <= 1) return 0;
      const cur = Math.min(prev, filteredDuas.length - 1);
      let next = Math.floor(Math.random() * filteredDuas.length);
      if (next === cur) next = (cur + 1) % filteredDuas.length;
      return next;
    });
  };

  const stepDua = (delta: number) => {
    if (filteredDuas.length <= 1) return;
    stopAudio();
    setViewMode('daily');
    setActiveIdx((prev) => {
      const cur = Math.min(prev, filteredDuas.length - 1);
      return (cur + delta + filteredDuas.length) % filteredDuas.length;
    });
  };

  const isSaved = favoriteDuaIds.includes(activeDua.id);
  const isLearned = learnedDuaIds.includes(activeDua.id);
  const isPlayingActive = playingId === activeDua.id;
  const isLoadingActive = audioLoadingId === activeDua.id;

  const activeCategoryMeta = DAILY_DUA_CATEGORIES.find(
    (c) => c.id === activeDua.category
  );

  const selectedCategoryMeta = DAILY_DUA_CATEGORIES.find(
    (c) => c.id === selectedCategory
  );

  const favoriteDuas = useMemo(
    () =>
      DAILY_DUAS.filter(
        (d) =>
          favoriteDuaIds.includes(d.id) &&
          (selectedCategory === 'all' || d.category === selectedCategory)
      ),
    [favoriteDuaIds, selectedCategory]
  );

  const totalFavoriteCount = useMemo(
    () => DAILY_DUAS.filter((d) => favoriteDuaIds.includes(d.id)).length,
    [favoriteDuaIds]
  );

  const totalLearnedCount = useMemo(
    () => DAILY_DUAS.filter((d) => learnedDuaIds.includes(d.id)).length,
    [learnedDuaIds]
  );

  const filteredLearnedCount = useMemo(
    () => filteredDuas.filter((d) => learnedDuaIds.includes(d.id)).length,
    [filteredDuas, learnedDuaIds]
  );

  const progressCurrent =
    selectedCategory === 'all' ? totalLearnedCount : filteredLearnedCount;
  const progressTotal =
    selectedCategory === 'all' ? DAILY_DUAS.length : filteredDuas.length;
  const progressPct =
    progressTotal > 0 ? Math.round((progressCurrent / progressTotal) * 100) : 0;

  return (
    <section
      aria-label={lang === 'ur' ? 'آج کی دعا' : 'Daily Dua'}
      className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-4"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--mut)] flex-wrap">
            <span className="text-[var(--pri)] font-bold">
              {lang === 'ur' ? 'آج کی دعا' : 'Daily Dua'}
            </span>
            {activeCategoryMeta && viewMode === 'daily' && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {lang === 'ur' ? activeCategoryMeta.ur : activeCategoryMeta.en}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {viewMode === 'daily'
                ? lang === 'ur'
                  ? activeDua.titleUr
                  : activeDua.titleEn
                : viewMode === 'checklist'
                  ? lang === 'ur'
                    ? 'یادداشت کی فہرست'
                    : 'Memorization list'
                  : lang === 'ur'
                    ? 'محفوظ دعائیں'
                    : 'Saved favorites'}
            </span>
          </div>
        </div>

        {/* Rounded Pill Mode Toggle + More Duas link */}
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <div className="pill-bar-track inline-flex items-center p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 whitespace-nowrap min-h-[34px] ${
                viewMode === 'daily'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              {lang === 'ur' ? 'آج' : 'Today'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('checklist')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 whitespace-nowrap min-h-[34px] tabular-nums ${
                viewMode === 'checklist'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              <span>{lang === 'ur' ? 'فہرست' : 'Checklist'}</span>
              <span>
                ({filteredLearnedCount}/{filteredDuas.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('favorites')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 whitespace-nowrap min-h-[34px] tabular-nums ${
                viewMode === 'favorites'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              <span>{lang === 'ur' ? 'محفوظ' : 'Saved'}</span>
              <span>({totalFavoriteCount})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAllDuas}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] transition-colors whitespace-nowrap min-h-[38px]"
            aria-label={lang === 'ur' ? 'تمام دعائیں' : 'All Duas'}
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--pri)]" />
            <span className="hidden sm:inline">
              {lang === 'ur' ? 'تمام دعائیں' : 'All Duas'}
            </span>
          </button>
        </div>
      </div>

      {/* Category Filter Bar & Memorization Progress (shown in Checklist & Saved tabs for calm Home UI) */}
      {viewMode !== 'daily' && (
        <div className="space-y-3 pt-1">
          {viewMode === 'checklist' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--tx)] truncate">
                  {selectedCategory === 'all'
                    ? lang === 'ur'
                      ? 'یاد کی گئی دعائیں'
                      : 'Duas memorized'
                    : lang === 'ur'
                      ? `${selectedCategoryMeta?.ur || ''} · یاد کی گئی`
                      : `${selectedCategoryMeta?.en || ''} memorized`}
                </span>
                <div className="flex items-center gap-2 shrink-0 tabular-nums" dir="ltr">
                  <span className="font-bold text-[var(--tx)]">
                    {progressCurrent}/{progressTotal}
                  </span>
                  <span className="font-bold text-[var(--pri)]">{progressPct}%</span>
                </div>
              </div>
              <div
                role="progressbar"
                aria-valuenow={progressCurrent}
                aria-valuemin={0}
                aria-valuemax={Math.max(1, progressTotal)}
                aria-label={
                  lang === 'ur' ? 'دعاؤں کی یادداشت کی پیشرفت' : 'Dua memorization progress'
                }
                className="h-2 w-full rounded-full bg-[var(--bd)] overflow-hidden"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    progressPct === 100 ? 'bg-emerald-600' : 'bg-[var(--pri)]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div
            role="tablist"
            aria-label={lang === 'ur' ? 'دعاؤں کی اقسام' : 'Dua categories'}
            className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
          >
            {DAILY_DUA_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors duration-200 min-h-[36px] ${
                    isSelected
                      ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                      : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:text-[var(--tx)] hover:border-[var(--pri)]/50'
                  }`}
                >
                  {lang === 'ur' ? cat.ur : cat.en}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'daily' ? (
        <div className="space-y-3">
          {/* Arabic Dua Text */}
          <p className="font-arabic text-[var(--tx)] leading-loose">
            {activeDua.ar}
          </p>

          {/* Translation (Urdu + English based on language) */}
          <p
            className={
              lang === 'ur'
                ? 'font-urdu text-[var(--mut)] leading-relaxed'
                : 'text-sm text-[var(--mut)] leading-relaxed'
            }
          >
            {lang === 'ur' ? activeDua.ur : activeDua.en}
          </p>

          {/* Quiet Unboxed Source Metadata & Category Position */}
          <div className="flex items-center justify-between gap-2 text-xs font-medium">
            <span className="text-[var(--acc)]">{activeDua.source}</span>
            {filteredDuas.length > 1 && (
              <span className="text-[var(--mut)] tabular-nums" dir="ltr">
                {safeIdx + 1} / {filteredDuas.length}
              </span>
            )}
          </div>

          {/* Interactive Actions Toolbar */}
          <div className="pt-3 border-t border-[var(--bd)] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => playDua(activeDua)}
                disabled={isLoadingActive}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[44px] whitespace-nowrap disabled:opacity-70 transition-opacity"
              >
                {isPlayingActive ? (
                  <Volume2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Play className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {isLoadingActive
                    ? lang === 'ur'
                      ? 'تیاری…'
                      : 'Loading…'
                    : isPlayingActive
                      ? lang === 'ur'
                        ? 'دوبارہ سنیں'
                        : 'Replay'
                      : lang === 'ur'
                        ? 'تلاوت سنیں'
                        : 'Listen'}
                </span>
              </button>

              {isPlayingActive && (
                <button
                  type="button"
                  onClick={stopAudio}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/40 bg-rose-500/12 text-rose-600 dark:text-rose-400 text-xs font-semibold min-h-[44px] whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>{lang === 'ur' ? 'روکیں' : 'Stop'}</span>
                </button>
              )}

              <button
                type="button"
                role="checkbox"
                aria-checked={isLearned}
                onClick={() => onToggleLearnedDua(activeDua.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold min-h-[44px] whitespace-nowrap transition-colors ${
                  isLearned
                    ? 'border-emerald-600/50 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                    : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                    isLearned
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-[var(--mut)]/60 bg-[var(--card)]'
                  }`}
                >
                  {isLearned && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span>
                  {isLearned
                    ? lang === 'ur'
                      ? 'یاد ہو گئی'
                      : 'Learned'
                    : lang === 'ur'
                      ? 'یاد کریں'
                      : 'Learned'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavoriteDua(activeDua.id)}
                aria-pressed={isSaved}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold min-h-[44px] whitespace-nowrap transition-colors ${
                  isSaved
                    ? 'border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                }`}
              >
                <Heart
                  className="w-4 h-4 shrink-0"
                  fill={isSaved ? 'currentColor' : 'none'}
                />
                <span>
                  {isSaved
                    ? lang === 'ur'
                      ? 'محفوظ'
                      : 'Saved'
                    : lang === 'ur'
                      ? 'محفوظ کریں'
                      : 'Save'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {filteredDuas.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepDua(-1)}
                    className="w-11 h-11 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] hover:text-[var(--pri)] transition-colors"
                    aria-label={lang === 'ur' ? 'پچھلی دعا' : 'Previous Dua'}
                  >
                    {lang === 'ur' ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => stepDua(1)}
                    className="w-11 h-11 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] hover:text-[var(--pri)] transition-colors"
                    aria-label={lang === 'ur' ? 'اگلی دعا' : 'Next Dua'}
                  >
                    {lang === 'ur' ? (
                      <ChevronLeft className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={shuffleAnotherDua}
                className="w-11 h-11 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] hover:text-[var(--pri)] transition-colors"
                aria-label={lang === 'ur' ? 'دوسری دعا دیکھیں' : 'Another Dua'}
                title={lang === 'ur' ? 'دوسری دعا' : 'Another Dua'}
              >
                <Shuffle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  shareArabicAndTranslation({
                    title: lang === 'ur' ? activeDua.titleUr : activeDua.titleEn,
                    arabic: activeDua.ar,
                    translation: lang === 'ur' ? activeDua.ur : activeDua.en,
                    reference: activeDua.source,
                    lang,
                    onToast,
                  })
                }
                className="w-11 h-11 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] hover:text-[var(--pri)] transition-colors"
                aria-label={lang === 'ur' ? 'دعا شیئر کریں' : 'Share Dua'}
                title={lang === 'ur' ? 'شیئر کریں' : 'Share'}
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : viewMode === 'checklist' ? (
        <div className="divide-y divide-[var(--bd)] max-h-80 overflow-y-auto pe-1">
          {filteredDuas.map((dua, idx) => {
            const rowLearned = learnedDuaIds.includes(dua.id);
            const rowSaved = favoriteDuaIds.includes(dua.id);
            const isPlayingItem = playingId === dua.id;
            const catMeta = DAILY_DUA_CATEGORIES.find((c) => c.id === dua.category);
            return (
              <div
                key={dua.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={rowLearned}
                    onClick={() => onToggleLearnedDua(dua.id)}
                    aria-label={
                      rowLearned
                        ? lang === 'ur'
                          ? `${dua.titleUr} کو غیر یاد شدہ نشان لگائیں`
                          : `Unmark ${dua.titleEn} as learned`
                        : lang === 'ur'
                          ? `${dua.titleUr} کو یاد شدہ نشان لگائیں`
                          : `Mark ${dua.titleEn} as learned`
                    }
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 hover:bg-[var(--bg)] transition-colors"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-md flex items-center justify-center border-2 transition-colors ${
                        rowLearned
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-[var(--mut)]/60 bg-[var(--bg)]'
                      }`}
                    >
                      {rowLearned && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      stopAudio();
                      setActiveIdx(idx);
                      setViewMode('daily');
                    }}
                    className="min-w-0 flex-1 text-start py-1"
                  >
                    <div
                      className={`text-xs font-bold truncate transition-colors ${
                        rowLearned ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--tx)]'
                      }`}
                    >
                      {lang === 'ur' ? dua.titleUr : dua.titleEn}
                    </div>
                    <div className="text-[11px] text-[var(--mut)] truncate">
                      {catMeta ? `${lang === 'ur' ? catMeta.ur : catMeta.en} · ` : ''}
                      <span className="text-[var(--acc)]">{dua.source}</span>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => (isPlayingItem ? stopAudio() : playDua(dua))}
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                      isPlayingItem
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--pri)] hover:border-[var(--pri)]'
                    }`}
                    aria-label={
                      isPlayingItem
                        ? lang === 'ur'
                          ? 'روکیں'
                          : 'Stop'
                        : lang === 'ur'
                          ? 'تلاوت سنیں'
                          : 'Listen'
                    }
                  >
                    {isPlayingItem ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteDua(dua.id)}
                    aria-pressed={rowSaved}
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                      rowSaved
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                        : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:text-rose-500'
                    }`}
                    aria-label={
                      rowSaved
                        ? lang === 'ur'
                          ? 'پسندیدہ سے ہٹائیں'
                          : 'Remove from favorites'
                        : lang === 'ur'
                          ? 'پسندیدہ میں محفوظ کریں'
                          : 'Save to favorites'
                    }
                  >
                    <Heart className="w-4 h-4" fill={rowSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : favoriteDuas.length === 0 ? (
        <div className="py-6 text-center space-y-2">
          <p className="text-sm text-[var(--mut)]">
            {selectedCategory !== 'all'
              ? lang === 'ur'
                ? 'اس قسم میں کوئی دعا محفوظ نہیں کی گئی۔'
                : 'No favorite Duas saved in this category yet.'
              : lang === 'ur'
                ? 'ابھی کوئی دعا پسندیدہ میں محفوظ نہیں کی گئی۔'
                : 'No favorite Duas saved yet.'}
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {selectedCategory !== 'all' && totalFavoriteCount > 0 && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] min-h-[40px]"
              >
                {lang === 'ur' ? 'تمام محفوظ دکھائیں' : 'Show all saved'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[40px]"
            >
              {lang === 'ur' ? 'آج کی دعا دیکھیں' : "View today's Dua"}
            </button>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[var(--bd)] max-h-80 overflow-y-auto pe-1">
          {favoriteDuas.map((dua) => {
            const isPlayingItem = playingId === dua.id;
            const rowLearned = learnedDuaIds.includes(dua.id);
            const catMeta = DAILY_DUA_CATEGORIES.find((c) => c.id === dua.category);
            return (
              <div key={dua.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--tx)] truncate">
                      {lang === 'ur' ? dua.titleUr : dua.titleEn}
                    </div>
                    <div className="text-[11px] text-[var(--acc)] truncate">
                      {catMeta ? `${lang === 'ur' ? catMeta.ur : catMeta.en} · ` : ''}
                      {dua.source}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rowLearned}
                      onClick={() => onToggleLearnedDua(dua.id)}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                        rowLearned
                          ? 'border-emerald-600/50 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                          : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:border-[var(--pri)]'
                      }`}
                      aria-label={
                        rowLearned
                          ? lang === 'ur'
                            ? 'یاد شدہ (ہٹانے کے لیے دبائیں)'
                            : 'Learned (click to unmark)'
                          : lang === 'ur'
                            ? 'یاد شدہ نشان لگائیں'
                            : 'Mark as learned'
                      }
                      title={
                        rowLearned
                          ? lang === 'ur'
                            ? 'یاد ہو گئی'
                            : 'Learned'
                          : lang === 'ur'
                            ? 'یاد کریں'
                            : 'Mark learned'
                      }
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isPlayingItem ? stopAudio() : playDua(dua)
                      }
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                        isPlayingItem
                          ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--pri)] hover:border-[var(--pri)]'
                      }`}
                      aria-label={
                        isPlayingItem
                          ? lang === 'ur'
                            ? 'روکیں'
                            : 'Stop'
                          : lang === 'ur'
                            ? 'تلاوت سنیں'
                            : 'Listen'
                      }
                    >
                      {isPlayingItem ? (
                        <Square className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteDua(dua.id)}
                      className="w-10 h-10 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 flex items-center justify-center"
                      aria-label={
                        lang === 'ur' ? 'پسندیدہ سے ہٹائیں' : 'Remove from favorites'
                      }
                    >
                      <Heart className="w-4 h-4" fill="currentColor" />
                    </button>
                  </div>
                </div>
                <p className="font-arabic text-base text-[var(--tx)] leading-relaxed">
                  {dua.ar}
                </p>
                <p
                  className={
                    lang === 'ur'
                      ? 'font-urdu text-xs text-[var(--mut)]'
                      : 'text-xs text-[var(--mut)]'
                  }
                >
                  {lang === 'ur' ? dua.ur : dua.en}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
