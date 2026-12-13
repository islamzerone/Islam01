import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Gamepad2,
  HeartHandshake,
  LogOut,
  Moon,
  MoonStar,
  Play,
  RefreshCw,
  ScrollText,
  Sparkles,
  Square,
  Sun,
  User,
  Volume2,
} from 'lucide-react';
import {
  KIDS_AFTER_NAMAZ_DHIKR,
  KIDS_DUAS,
  KIDS_DUA_CATEGORIES,
  KIDS_HADITHS,
  KIDS_HADITH_CATEGORIES,
  KIDS_MAKHARIJ_GROUPS,
  KIDS_NAMAZ_RAKATS,
  KIDS_NAMAZ_STEPS,
  KIDS_QAIDA_LESSONS,
  KIDS_SHORT_SURAHS,
  KIDS_WUDU_STEPS,
  type KidsDuaCategory,
  type KidsHadithCategory,
  type KidsQaidaTile,
} from '../data/kidsData';
import type { SehriIftarState } from '../hooks/usePrayerTimes';
import type { Lang, ThemeMode } from '../types/islam01';
import { localizeRef } from '../utils/localize';
import { IconGlyph, MasjidBrandLogo } from './IconGlyph';
import { RamadanCountdownCard } from './RamadanCountdownCard';

type KidsTab = 'qaida' | 'duas' | 'namaz' | 'hadith' | 'related';

interface KidsModeSectionProps {
  lang: Lang;
  themeMode: ThemeMode;
  hijriAdj: number;
  ramadanMode: boolean;
  sehriIftar: SehriIftarState | null;
  locationLabel: string;
  userName?: string | null;
  isGuest: boolean;
  completedLessons: string[];
  onToggleLessonComplete: (lessonId: string) => void;
  onSetLang: (l: Lang) => void;
  onToggleTheme: () => void;
  onToggleRamadanMode: () => void;
  onExitKidsMode: () => void;
  onOpenAuth: () => void;
  onToast: (msg: string) => void;
}

export const KidsModeSection: React.FC<KidsModeSectionProps> = ({
  lang,
  themeMode,
  hijriAdj,
  ramadanMode,
  sehriIftar,
  locationLabel,
  userName,
  isGuest,
  completedLessons,
  onToggleLessonComplete,
  onSetLang,
  onToggleTheme,
  onToggleRamadanMode,
  onExitKidsMode,
  onOpenAuth,
  onToast,
}) => {
  const [activeKidsTab, setActiveKidsTab] = useState<KidsTab>('qaida');
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [duaCategory, setDuaCategory] = useState<KidsDuaCategory>('all');
  const [hadithCategory, setHadithCategory] = useState<KidsHadithCategory>('all');
  const [namazSubTab, setNamazSubTab] = useState<'steps' | 'wudu' | 'rakat'>('steps');
  const [namazGuidedMode, setNamazGuidedMode] = useState(false);
  const [namazStepIdx, setNamazStepIdx] = useState(0);

  // Interactive Quiz State for "Qaida Related"
  const [quizSeed, setQuizSeed] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);

  const sequenceCancelRef = useRef(false);

  const stopAudio = useCallback(() => {
    sequenceCancelRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingId(null);
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const speakArabic = useCallback(
    (text: string, id: string, rate = 0.78) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        onToast(
          lang === 'ur'
            ? 'اس براؤزر میں آڈیو دستیاب نہیں ہے۔'
            : 'Audio playback is not supported in this browser.'
        );
        return;
      }

      if (playingId === id) {
        stopAudio();
        return;
      }

      sequenceCancelRef.current = false;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ar-SA';
      utter.rate = rate;
      utter.onstart = () => setPlayingId(id);
      utter.onend = () => setPlayingId((cur) => (cur === id ? null : cur));
      utter.onerror = () => setPlayingId((cur) => (cur === id ? null : cur));
      setPlayingId(id);
      window.speechSynthesis.speak(utter);
    },
    [lang, onToast, playingId, stopAudio]
  );

  const currentLesson = KIDS_QAIDA_LESSONS[selectedLessonIdx] || KIDS_QAIDA_LESSONS[0];
  const isLessonDone = completedLessons.includes(currentLesson.id);

  const playFullLesson = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (playingId === `lesson-${currentLesson.id}`) {
      stopAudio();
      return;
    }
    window.speechSynthesis.cancel();
    sequenceCancelRef.current = false;

    const tiles = currentLesson.tiles;
    let idx = 0;

    const playNext = () => {
      if (sequenceCancelRef.current || idx >= tiles.length) {
        setPlayingId(null);
        return;
      }
      const tile = tiles[idx];
      const utter = new SpeechSynthesisUtterance(tile.ar);
      utter.lang = 'ar-SA';
      utter.rate = 0.72;
      setPlayingId(`tile-${tile.id}`);
      utter.onend = () => {
        idx += 1;
        setTimeout(playNext, 280);
      };
      utter.onerror = () => {
        setPlayingId(null);
      };
      window.speechSynthesis.speak(utter);
    };

    playNext();
  };

  // Quiz pool combines Lesson 1 Huruf + Lesson 3 Harakaat
  const quizData = useMemo(() => {
    const pool: KidsQaidaTile[] = [
      ...KIDS_QAIDA_LESSONS[0].tiles.slice(0, 18),
      ...KIDS_QAIDA_LESSONS[2].tiles.slice(0, 9),
    ];
    const targetIdx = (quizSeed * 7 + 3) % pool.length;
    const target = pool[targetIdx];
    const options: KidsQaidaTile[] = [target];
    let step = 1;
    while (options.length < 4 && step < pool.length) {
      const cand = pool[(targetIdx + step * 5) % pool.length];
      if (!options.some((o) => o.id === cand.id)) {
        options.push(cand);
      }
      step += 1;
    }
    // Deterministic shuffle per seed
    options.sort((a, b) => {
      const ha = (a.id.charCodeAt(0) + quizSeed * 13) % 29;
      const hb = (b.id.charCodeAt(0) + quizSeed * 13) % 29;
      return ha - hb;
    });
    return { target, options };
  }, [quizSeed]);

  const handleQuizPick = (opt: KidsQaidaTile) => {
    setPickedOptionId(opt.id);
    if (opt.id === quizData.target.id) {
      setQuizFeedback('correct');
      setQuizScore((s) => s + 1);
      speakArabic(opt.ar, `quiz-${opt.id}`, 0.75);
    } else {
      setQuizFeedback('wrong');
    }
  };

  const nextQuizQuestion = () => {
    setQuizFeedback(null);
    setPickedOptionId(null);
    setQuizSeed((s) => s + 1);
  };

  const filteredDuas = useMemo(
    () =>
      duaCategory === 'all'
        ? KIDS_DUAS
        : KIDS_DUAS.filter((d) => d.category === duaCategory),
    [duaCategory]
  );

  const filteredHadiths = useMemo(
    () =>
      hadithCategory === 'all'
        ? KIDS_HADITHS
        : KIDS_HADITHS.filter((h) => h.category === hadithCategory),
    [hadithCategory]
  );

  const KIDS_TABS: { id: KidsTab; ur: string; en: string; icon: React.ReactNode }[] = [
    {
      id: 'qaida',
      ur: 'نورانی قاعدہ',
      en: 'Noorani Qaida',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'duas',
      ur: 'بچوں کی دعائیں',
      en: 'Kids Duas',
      icon: <HeartHandshake className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'namaz',
      ur: 'مکمل نماز',
      en: 'Full Namaz',
      icon: <Sparkles className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'hadith',
      ur: 'بچوں کی احادیث',
      en: 'Kids Hadith',
      icon: <ScrollText className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'related',
      ur: 'مشق و سورتیں',
      en: 'Qaida Practice',
      icon: <Gamepad2 className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--tx)] flex flex-col">
      {/* Kids Mode Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--bd)] bg-[var(--card-elevated)] px-4 sm:px-6 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <MasjidBrandLogo className="w-10 h-10 rounded-full border border-[var(--bd)]" />
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-xl font-bold text-[var(--pri)] truncate">
                {lang === 'ur' ? 'Islam01 بچوں کا موڈ' : 'Islam01 Kids'}
              </div>
              <div className="text-[11px] text-[var(--mut)] truncate">
                {userName
                  ? lang === 'ur'
                    ? `خوش آمدید، ${userName}`
                    : `Salaam, ${userName}`
                  : isGuest
                    ? lang === 'ur'
                      ? 'مہمان بچہ پروفائل'
                      : 'Kids Guest Mode'
                    : lang === 'ur'
                      ? 'نورانی قاعدہ اور آسان اسلام'
                      : 'Noorani Qaida & Easy Learning'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language Switch */}
            <div
              className="inline-flex items-center p-0.5 rounded-full border border-[var(--bd)] bg-[var(--card)]"
              dir="ltr"
            >
              <button
                type="button"
                onClick={() => onSetLang('ur')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold min-h-[32px] whitespace-nowrap ${
                  lang === 'ur' ? 'bg-[var(--pri)] text-[var(--on)]' : 'text-[var(--mut)]'
                }`}
              >
                اردو
              </button>
              <button
                type="button"
                onClick={() => onSetLang('en')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold min-h-[32px] whitespace-nowrap ${
                  lang === 'en' ? 'bg-[var(--pri)] text-[var(--on)]' : 'text-[var(--mut)]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleRamadanMode}
              aria-pressed={ramadanMode}
              aria-label={lang === 'ur' ? 'رمضان موڈ' : 'Ramadan Mode'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-bold min-h-[36px] whitespace-nowrap shrink-0 transition-colors ${
                ramadanMode
                  ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_16%,var(--card))] text-[var(--acc)]'
                  : 'border-[var(--bd)] bg-[var(--card)] text-[var(--tx)] hover:border-[var(--acc)]'
              }`}
            >
              <MoonStar className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {lang === 'ur' ? 'رمضان' : 'Ramadan'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-full border border-[var(--bd)] bg-[var(--card)] flex items-center justify-center text-[var(--tx)] shrink-0"
              aria-label="Toggle theme"
            >
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isGuest && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-bold text-[var(--tx)] min-h-[38px] whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-[var(--pri)]" />
                {lang === 'ur' ? 'لاگ ان' : 'Login'}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                stopAudio();
                onExitKidsMode();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[38px] whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'بند کریں' : 'Exit Kids'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Kids Workspace */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 pb-24 space-y-5">
        {/* Progress & Welcome Banner */}
        <section
          className="hero-pattern rounded-3xl p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ background: 'linear-gradient(135deg, var(--g1), var(--g2))' }}
        >
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-balance">
              {lang === 'ur'
                ? 'آؤ پیارے بچو! نورانی قاعدہ، دعائیں، مکمل نماز اور احادیث سیکھیں'
                : 'Learn Noorani Qaida, Duas, Full Namaz & Kids Hadith'}
            </h1>
            <p className="text-xs sm:text-sm text-white/85">
              {lang === 'ur'
                ? 'کسی بھی حرف، دعا، نماز یا حدیث پر ٹیپ کر کے آواز سنیں اور روزانہ مشق کریں۔'
                : 'Tap any letter, dua, namaz step, or hadith to listen clearly and practice every day.'}
            </p>
          </div>

          <div className="rounded-2xl bg-white/15 backdrop-blur-md px-4 py-3 flex items-center gap-3 shrink-0">
            <Award className="w-7 h-7 text-[#f3d58a] shrink-0" />
            <div>
              <div className="text-xs text-white/80">
                {lang === 'ur' ? 'مکمل اسباق' : 'Qaida Stars'}
              </div>
              <div className="text-lg font-bold tabular-nums" dir="ltr">
                {completedLessons.length} / {KIDS_QAIDA_LESSONS.length}
              </div>
            </div>
          </div>
        </section>

        {ramadanMode && (
          <RamadanCountdownCard
            lang={lang}
            sehriIftar={sehriIftar}
            locationLabel={locationLabel}
            hijriAdj={hijriAdj}
            kidsVariant
            onToast={onToast}
          />
        )}

        {/* Kids Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {KIDS_TABS.map((t) => {
            const active = activeKidsTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  stopAudio();
                  setActiveKidsTab(t.id);
                }}
                className={`flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-xs sm:text-sm font-bold min-h-[48px] transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)] shadow-sm'
                    : 'bg-[var(--card)] text-[var(--tx)] border-[var(--bd)] hover:border-[var(--pri)]'
                }`}
              >
                {t.icon}
                <span>{lang === 'ur' ? t.ur : t.en}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: NOORANI QAIDA */}
        {activeKidsTab === 'qaida' && (
          <div className="space-y-4">
            {/* Lesson Selector Strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {KIDS_QAIDA_LESSONS.map((lesson, idx) => {
                const active = idx === selectedLessonIdx;
                const done = completedLessons.includes(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      stopAudio();
                      setSelectedLessonIdx(idx);
                    }}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border text-xs font-bold whitespace-nowrap shrink-0 min-h-[44px] transition-colors ${
                      active
                        ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                        : 'bg-[var(--card)] text-[var(--tx)] border-[var(--bd)] hover:border-[var(--pri)]'
                    }`}
                  >
                    <span className="tabular-nums">
                      {lang === 'ur' ? `سبق ${lesson.number}` : `Lesson ${lesson.number}`}
                    </span>
                    {done && (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#f3d58a]' : 'text-emerald-500'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Lesson Header + Controls */}
            <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--tx)]">
                    {lang === 'ur' ? currentLesson.titleUr : currentLesson.titleEn}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--mut)]">
                    {lang === 'ur' ? currentLesson.subtitleUr : currentLesson.subtitleEn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={
                      playingId?.startsWith('tile-') ? stopAudio : playFullLesson
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold min-h-[44px] whitespace-nowrap ${
                      playingId?.startsWith('tile-')
                        ? 'bg-red-600 text-white'
                        : 'bg-[var(--pri)] text-[var(--on)]'
                    }`}
                  >
                    {playingId?.startsWith('tile-') ? (
                      <>
                        <Square className="w-3.5 h-3.5" fill="currentColor" />
                        <span>{lang === 'ur' ? 'بند کریں' : 'Stop Lesson'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" fill="currentColor" />
                        <span>{lang === 'ur' ? 'پورا سبق سنیں' : 'Listen All'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleLessonComplete(currentLesson.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold min-h-[44px] whitespace-nowrap transition-colors ${
                      isLessonDone
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {isLessonDone
                        ? lang === 'ur'
                          ? 'مکمل ہو گیا'
                          : 'Completed'
                        : lang === 'ur'
                          ? 'سبق مکمل کریں'
                          : 'Mark Learned'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--bg)] border border-[var(--bd)] px-3.5 py-2.5 text-xs text-[var(--mut)] flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[var(--acc)] shrink-0" />
                <span>{lang === 'ur' ? currentLesson.tipUr : currentLesson.tipEn}</span>
              </div>

              {/* Qaida Tiles Grid (RTL order for authentic Qaida reading) */}
              <div
                className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-2.5 pt-2"
                dir="rtl"
              >
                {currentLesson.tiles.map((tile) => {
                  const isPlaying = playingId === `tile-${tile.id}`;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => speakArabic(tile.ar, `tile-${tile.id}`, 0.72)}
                      className={`group rounded-2xl border p-3 text-center transition-all min-h-[104px] flex flex-col items-center justify-center gap-1 ${
                        isPlaying
                          ? 'border-[var(--pri)] ring-2 ring-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] scale-[1.03]'
                          : 'border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)] active:scale-[0.97]'
                      }`}
                    >
                      <span className="font-display text-3xl sm:text-4xl leading-tight text-[var(--tx)]">
                        {tile.ar}
                      </span>
                      <span className="text-xs font-bold text-[var(--pri)]">
                        {lang === 'ur' ? tile.nameUr : tile.nameEn}
                      </span>
                      {lang === 'en' && tile.soundHint && (
                        <span className="text-[11px] text-[var(--mut)]" dir="ltr">
                          {tile.soundHint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KIDS DUAS */}
        {activeKidsTab === 'duas' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist">
                {KIDS_DUA_CATEGORIES.map((cat) => {
                  const selected = duaCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        stopAudio();
                        setDuaCategory(cat.id);
                      }}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
                        selected
                          ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                          : 'bg-[var(--card)] text-[var(--tx)] border-[var(--bd)] hover:border-[var(--pri)]'
                      }`}
                    >
                      {lang === 'ur' ? cat.ur : cat.en}
                    </button>
                  );
                })}
              </div>

              <div className="text-xs font-semibold text-[var(--mut)] tabular-nums shrink-0">
                {lang === 'ur'
                  ? `کل دعائیں: ${filteredDuas.length}`
                  : `${filteredDuas.length} Duas`}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDuas.map((dua) => {
                const isPlaying = playingId === `dua-${dua.id}`;
                const catMeta = KIDS_DUA_CATEGORIES.find((c) => c.id === dua.category);
                return (
                  <article
                    key={dua.id}
                    className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--acc)] flex items-center gap-1.5 flex-wrap">
                            <span>{lang === 'ur' ? dua.momentUr : dua.momentEn}</span>
                            {catMeta && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[var(--mut)]">
                                  {lang === 'ur' ? catMeta.ur : catMeta.en}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[var(--tx)] mt-0.5">
                            {lang === 'ur' ? dua.titleUr : dua.titleEn}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => speakArabic(dua.ar, `dua-${dua.id}`, 0.78)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold min-h-[44px] whitespace-nowrap shrink-0 ${
                            isPlaying
                              ? 'bg-red-600 text-white'
                              : 'bg-[var(--pri)] text-[var(--on)]'
                          }`}
                        >
                          {isPlaying ? (
                            <>
                              <Square className="w-3.5 h-3.5" fill="currentColor" />
                              <span>{lang === 'ur' ? 'رکیں' : 'Stop'}</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" fill="currentColor" />
                              <span>{lang === 'ur' ? 'سنیں' : 'Listen'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="rounded-2xl bg-[var(--bg)] border border-[var(--bd)] p-3.5">
                        <p className="font-arabic text-[var(--tx)] text-2xl sm:text-[26px] leading-loose">
                          {dua.ar}
                        </p>
                      </div>

                      <p
                        className={
                          lang === 'ur'
                            ? 'font-urdu text-sm text-[var(--tx)]'
                            : 'text-sm text-[var(--tx)] leading-relaxed'
                        }
                      >
                        {lang === 'ur' ? dua.ur : dua.en}
                      </p>
                    </div>

                    <div className="text-[11px] font-medium text-[var(--mut)]">
                      {localizeRef(dua.ref, lang)}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: FULL NAMAZ FOR KIDS */}
        {activeKidsTab === 'namaz' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'steps', ur: 'مکمل نماز (۱۴ مراحل)', en: 'Full Namaz (14)' },
                  { id: 'wudu', ur: 'آسان وضو', en: 'Asan Wudu' },
                  { id: 'rakat', ur: '۵ نمازیں اور نیت', en: '5 Prayers & Niyyah' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setNamazSubTab(s.id);
                  }}
                  className={`py-2.5 px-2.5 sm:px-3 rounded-2xl border text-xs sm:text-sm font-bold min-h-[44px] whitespace-nowrap ${
                    namazSubTab === s.id
                      ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                      : 'bg-[var(--card)] text-[var(--tx)] border-[var(--bd)]'
                  }`}
                >
                  {lang === 'ur' ? s.ur : s.en}
                </button>
              ))}
            </div>

            {namazSubTab === 'steps' && (
              <div className="space-y-4">
                {/* Full Namaz Toolbar: View All vs Guided Step-by-Step */}
                <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm font-semibold text-[var(--tx)]">
                    {lang === 'ur'
                      ? 'تکبیرِ تحریمہ سے سلام اور تسبیح تک مکمل نماز'
                      : 'Complete Namaz from Takbeer to Salam & Tasbeeh'}
                  </div>

                  <div className="inline-flex items-center p-0.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setNamazGuidedMode(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold min-h-[36px] whitespace-nowrap ${
                        !namazGuidedMode
                          ? 'bg-[var(--pri)] text-[var(--on)]'
                          : 'text-[var(--mut)] hover:text-[var(--tx)]'
                      }`}
                    >
                      {lang === 'ur' ? 'تمام ۱۴ مراحل' : 'All 14 Steps'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setNamazGuidedMode(true);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold min-h-[36px] whitespace-nowrap ${
                        namazGuidedMode
                          ? 'bg-[var(--pri)] text-[var(--on)]'
                          : 'text-[var(--mut)] hover:text-[var(--tx)]'
                      }`}
                    >
                      {lang === 'ur' ? 'ایک ایک مرحلہ' : 'Step-by-Step'}
                    </button>
                  </div>
                </div>

                {namazGuidedMode ? (
                  (() => {
                    const activeStep =
                      KIDS_NAMAZ_STEPS[namazStepIdx] || KIDS_NAMAZ_STEPS[0];
                    const isPlaying = playingId === `namaz-${activeStep.step}`;
                    const pct = Math.round(
                      ((namazStepIdx + 1) / KIDS_NAMAZ_STEPS.length) * 100
                    );
                    return (
                      <div className="space-y-3">
                        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3 space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[var(--pri)] tabular-nums">
                              {lang === 'ur'
                                ? `مرحلہ ${activeStep.step} از ${KIDS_NAMAZ_STEPS.length}`
                                : `Step ${activeStep.step} of ${KIDS_NAMAZ_STEPS.length}`}
                            </span>
                            <span className="text-[var(--mut)] tabular-nums" dir="ltr">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[var(--bd)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--pri)] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <article className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-11 h-11 rounded-2xl bg-[var(--pri)] text-[var(--on)] font-bold text-base flex items-center justify-center shrink-0 tabular-nums">
                                {activeStep.step}
                              </span>
                              <div className="min-w-0">
                                <h3 className="font-bold text-base sm:text-lg text-[var(--tx)]">
                                  {lang === 'ur' ? activeStep.titleUr : activeStep.titleEn}
                                </h3>
                                <p className="text-xs text-[var(--mut)]">
                                  {lang === 'ur'
                                    ? activeStep.postureUr
                                    : activeStep.postureEn}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                speakArabic(
                                  activeStep.ar,
                                  `namaz-${activeStep.step}`,
                                  0.76
                                )
                              }
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold min-h-[44px] whitespace-nowrap shrink-0 ${
                                isPlaying
                                  ? 'bg-red-600 text-white'
                                  : 'bg-[var(--pri)] text-[var(--on)]'
                              }`}
                            >
                              {isPlaying ? (
                                <>
                                  <Square className="w-3.5 h-3.5" fill="currentColor" />
                                  <span>{lang === 'ur' ? 'رکیں' : 'Stop'}</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" fill="currentColor" />
                                  <span>{lang === 'ur' ? 'سنیں' : 'Listen'}</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="rounded-2xl bg-[var(--bg)] border border-[var(--bd)] p-4">
                            <p className="font-arabic text-[var(--tx)] text-2xl sm:text-[26px] leading-loose">
                              {activeStep.ar}
                            </p>
                          </div>

                          <p
                            className={
                              lang === 'ur'
                                ? 'font-urdu text-sm text-[var(--mut)] leading-relaxed'
                                : 'text-sm text-[var(--mut)] leading-relaxed'
                            }
                          >
                            {lang === 'ur' ? activeStep.ur : activeStep.en}
                          </p>

                          <div className="pt-2 border-t border-[var(--bd)] flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={namazStepIdx === 0}
                              onClick={() => {
                                stopAudio();
                                setNamazStepIdx((i) => Math.max(0, i - 1));
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold text-[var(--tx)] min-h-[44px] disabled:opacity-45"
                            >
                              {lang === 'ur' ? (
                                <ChevronRight className="w-4 h-4" />
                              ) : (
                                <ChevronLeft className="w-4 h-4" />
                              )}
                              <span>{lang === 'ur' ? 'پچھلا مرحلہ' : 'Previous'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={namazStepIdx === KIDS_NAMAZ_STEPS.length - 1}
                              onClick={() => {
                                stopAudio();
                                setNamazStepIdx((i) =>
                                  Math.min(KIDS_NAMAZ_STEPS.length - 1, i + 1)
                                );
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[44px] disabled:opacity-45"
                            >
                              <span>{lang === 'ur' ? 'اگلا مرحلہ' : 'Next Step'}</span>
                              {lang === 'ur' ? (
                                <ChevronLeft className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </article>
                      </div>
                    );
                  })()
                ) : (
                  <div className="space-y-3">
                    {KIDS_NAMAZ_STEPS.map((st) => {
                      const isPlaying = playingId === `namaz-${st.step}`;
                      return (
                        <article
                          key={st.step}
                          className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-10 h-10 rounded-2xl bg-[var(--pri)] text-[var(--on)] font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                                {st.step}
                              </span>
                              <div className="min-w-0">
                                <h3 className="font-bold text-base text-[var(--tx)]">
                                  {lang === 'ur' ? st.titleUr : st.titleEn}
                                </h3>
                                <p className="text-xs text-[var(--mut)]">
                                  {lang === 'ur' ? st.postureUr : st.postureEn}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => speakArabic(st.ar, `namaz-${st.step}`, 0.76)}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold min-h-[44px] whitespace-nowrap shrink-0 ${
                                isPlaying
                                  ? 'bg-red-600 text-white'
                                  : 'bg-[var(--pri)] text-[var(--on)]'
                              }`}
                            >
                              {isPlaying ? (
                                <>
                                  <Square className="w-3.5 h-3.5" fill="currentColor" />
                                  <span>{lang === 'ur' ? 'رکیں' : 'Stop'}</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" fill="currentColor" />
                                  <span>{lang === 'ur' ? 'سنیں' : 'Listen'}</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="rounded-2xl bg-[var(--bg)] border border-[var(--bd)] p-3.5">
                            <p className="font-arabic text-[var(--tx)] text-2xl leading-loose">
                              {st.ar}
                            </p>
                          </div>

                          <p
                            className={
                              lang === 'ur'
                                ? 'font-urdu text-sm text-[var(--mut)]'
                                : 'text-sm text-[var(--mut)] leading-relaxed'
                            }
                          >
                            {lang === 'ur' ? st.ur : st.en}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* After-Namaz Dhikr & Tasbeeh Fatimah */}
                <section className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-3">
                  <h3 className="font-bold text-base text-[var(--tx)]">
                    {lang === 'ur'
                      ? 'نماز کے بعد کے اذکار اور تسبیحِ فاطمہ'
                      : 'After-Namaz Dhikr & Tasbeeh'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {KIDS_AFTER_NAMAZ_DHIKR.map((item) => {
                      const isPlaying = playingId === `dhikr-${item.id}`;
                      return (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[var(--tx)]">
                                {lang === 'ur' ? item.titleUr : item.titleEn}
                              </div>
                              <div className="text-xs font-medium text-[var(--acc)]">
                                {lang === 'ur' ? item.countUr : item.countEn}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakArabic(item.ar, `dhikr-${item.id}`, 0.78)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[40px] shrink-0 ${
                                isPlaying
                                  ? 'bg-red-600 text-white'
                                  : 'bg-[var(--pri)] text-[var(--on)]'
                              }`}
                            >
                              {isPlaying ? (
                                <Square className="w-3.5 h-3.5" fill="currentColor" />
                              ) : (
                                <Play className="w-3.5 h-3.5" fill="currentColor" />
                              )}
                              <span>
                                {isPlaying
                                  ? lang === 'ur'
                                    ? 'رکیں'
                                    : 'Stop'
                                  : lang === 'ur'
                                    ? 'سنیں'
                                    : 'Listen'}
                              </span>
                            </button>
                          </div>
                          <p className="font-arabic text-xl text-[var(--tx)] leading-loose">
                            {item.ar}
                          </p>
                          <p
                            className={
                              lang === 'ur'
                                ? 'font-urdu text-xs text-[var(--mut)]'
                                : 'text-xs text-[var(--mut)] leading-relaxed'
                            }
                          >
                            {lang === 'ur' ? item.ur : item.en}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {namazSubTab === 'wudu' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {KIDS_WUDU_STEPS.map((w) => (
                    <div
                      key={w.step}
                      className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 flex items-start gap-3 shadow-sm"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                        {w.step}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <h3 className="font-bold text-sm text-[var(--tx)] flex items-center gap-1.5">
                          <Droplets className="w-3.5 h-3.5 text-[var(--pri)] shrink-0" />
                          <span>{lang === 'ur' ? w.titleUr : w.titleEn}</span>
                        </h3>
                        <p className="text-xs text-[var(--mut)] leading-relaxed">
                          {lang === 'ur' ? w.descUr : w.descEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold text-sm text-[var(--tx)]">
                      {lang === 'ur' ? 'وضو کے بعد کی دعا' : 'Dua After Wudu'}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        speakArabic(
                          'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيكَ لَهٗ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهٗ وَرَسُولُهٗ',
                          'wudu-dua',
                          0.78
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[40px] ${
                        playingId === 'wudu-dua'
                          ? 'bg-red-600 text-white'
                          : 'bg-[var(--pri)] text-[var(--on)]'
                      }`}
                    >
                      {playingId === 'wudu-dua' ? (
                        <Square className="w-3.5 h-3.5" fill="currentColor" />
                      ) : (
                        <Play className="w-3.5 h-3.5" fill="currentColor" />
                      )}
                      <span>
                        {playingId === 'wudu-dua'
                          ? lang === 'ur'
                            ? 'رکیں'
                            : 'Stop'
                          : lang === 'ur'
                            ? 'سنیں'
                            : 'Listen'}
                      </span>
                    </button>
                  </div>
                  <p className="font-arabic text-[var(--tx)] text-xl leading-loose">
                    أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيكَ لَهٗ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهٗ وَرَسُولُهٗ
                  </p>
                  <p
                    className={
                      lang === 'ur'
                        ? 'font-urdu text-xs text-[var(--mut)]'
                        : 'text-xs text-[var(--mut)] leading-relaxed'
                    }
                  >
                    {lang === 'ur'
                      ? 'میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے اور محمد ﷺ اس کے بندے اور رسول ہیں۔'
                      : 'I bear witness that none is worthy of worship except Allah alone, and Muhammad (PBUH) is His servant and messenger.'}
                  </p>
                </div>
              </div>
            )}

            {namazSubTab === 'rakat' && (
              <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-3">
                <h3 className="font-bold text-base text-[var(--tx)]">
                  {lang === 'ur'
                    ? 'پانچ وقت کی نمازوں کی رکعات اور نیت'
                    : '5 Daily Prayers Rakats & Niyyah Guide'}
                </h3>
                <div className="divide-y divide-[var(--bd)]">
                  {KIDS_NAMAZ_RAKATS.map((r) => (
                    <div key={r.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2.5">
                          <IconGlyph name="mosque" className="w-4 h-4 text-[var(--pri)] shrink-0" />
                          <span className="font-bold text-sm text-[var(--tx)]">
                            {lang === 'ur' ? r.ur : r.en}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-medium text-[var(--mut)]">
                          <strong className="text-[var(--pri)] tabular-nums">
                            {r.fard} {lang === 'ur' ? 'فرض' : 'Fard'}
                          </strong>{' '}
                          · {lang === 'ur' ? r.breakdownUr : r.breakdownEn}
                        </div>
                      </div>
                      <p className="text-xs text-[var(--mut)] leading-relaxed">
                        {lang === 'ur' ? r.niyyahUr : r.niyyahEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: KIDS HADITH */}
        {activeKidsTab === 'hadith' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist">
                {KIDS_HADITH_CATEGORIES.map((cat) => {
                  const selected = hadithCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        stopAudio();
                        setHadithCategory(cat.id);
                      }}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
                        selected
                          ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                          : 'bg-[var(--card)] text-[var(--tx)] border-[var(--bd)] hover:border-[var(--pri)]'
                      }`}
                    >
                      {lang === 'ur' ? cat.ur : cat.en}
                    </button>
                  );
                })}
              </div>

              <div className="text-xs font-semibold text-[var(--mut)] tabular-nums shrink-0">
                {lang === 'ur'
                  ? `کل احادیث: ${filteredHadiths.length}`
                  : `${filteredHadiths.length} Hadiths`}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredHadiths.map((hadith) => {
                const isPlaying = playingId === `khadith-${hadith.id}`;
                const catMeta = KIDS_HADITH_CATEGORIES.find((c) => c.id === hadith.category);
                return (
                  <article
                    key={hadith.id}
                    className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--acc)] flex items-center gap-1.5 flex-wrap">
                            <span>{localizeRef(hadith.ref, lang)}</span>
                            {catMeta && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[var(--mut)]">
                                  {lang === 'ur' ? catMeta.ur : catMeta.en}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[var(--tx)] mt-0.5">
                            {lang === 'ur' ? hadith.titleUr : hadith.titleEn}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => speakArabic(hadith.ar, `khadith-${hadith.id}`, 0.78)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold min-h-[44px] whitespace-nowrap shrink-0 ${
                            isPlaying
                              ? 'bg-red-600 text-white'
                              : 'bg-[var(--pri)] text-[var(--on)]'
                          }`}
                        >
                          {isPlaying ? (
                            <>
                              <Square className="w-3.5 h-3.5" fill="currentColor" />
                              <span>{lang === 'ur' ? 'رکیں' : 'Stop'}</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" fill="currentColor" />
                              <span>{lang === 'ur' ? 'سنیں' : 'Listen'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="rounded-2xl bg-[var(--bg)] border border-[var(--bd)] p-3.5">
                        <p className="font-arabic text-[var(--tx)] text-xl sm:text-2xl leading-loose">
                          {hadith.ar}
                        </p>
                      </div>

                      <p
                        className={
                          lang === 'ur'
                            ? 'font-urdu text-sm text-[var(--tx)] leading-relaxed'
                            : 'text-sm text-[var(--tx)] leading-relaxed'
                        }
                      >
                        {lang === 'ur' ? hadith.ur : hadith.en}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--pri)]">
                      {lang === 'ur' ? hadith.moralUr : hadith.moralEn}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: QAIDA RELATED PRACTICE, MAKHARIJ & SHORT SURAHS */}
        {activeKidsTab === 'related' && (
          <div className="space-y-5">
            {/* Interactive Listen & Match Game */}
            <section className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-base sm:text-lg text-[var(--tx)] flex items-center gap-2">
                    <Gamepad2 className="w-5 h-5 text-[var(--pri)]" />
                    <span>
                      {lang === 'ur'
                        ? 'نورانی قاعدہ گیم: سنو اور پہچانو!'
                        : 'Qaida Game: Listen & Pick the Letter'}
                    </span>
                  </h2>
                  <p className="text-xs text-[var(--mut)]">
                    {lang === 'ur'
                      ? 'آواز سن کر درست عربی حرف منتخب کریں'
                      : 'Press Listen, then tap the matching Arabic letter below'}
                  </p>
                </div>

                <div className="text-xs font-bold text-[var(--acc)] tabular-nums">
                  {lang === 'ur' ? `اسکور: ${quizScore}` : `Score: ${quizScore}`}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => speakArabic(quizData.target.ar, `quiz-target-${quizSeed}`, 0.7)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[var(--pri)] text-[var(--on)] text-sm font-bold min-h-[48px] shadow-sm"
                >
                  <Volume2 className="w-5 h-5" />
                  <span>
                    {lang === 'ur'
                      ? `آواز سنیں (${quizData.target.nameUr})`
                      : `Listen (${quizData.target.nameEn})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={nextQuizQuestion}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl border border-[var(--bd)] bg-[var(--bg)] text-sm font-bold text-[var(--tx)] min-h-[48px]"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{lang === 'ur' ? 'اگلا سوال' : 'Next Letter'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" dir="rtl">
                {quizData.options.map((opt) => {
                  const isPicked = pickedOptionId === opt.id;
                  const isTarget = opt.id === quizData.target.id;
                  const ringClass =
                    isPicked && quizFeedback === 'correct' && isTarget
                      ? 'border-emerald-500 ring-2 ring-emerald-500 bg-emerald-500/10'
                      : isPicked && quizFeedback === 'wrong'
                        ? 'border-red-500 ring-2 ring-red-500 bg-red-500/10'
                        : 'border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)]';

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleQuizPick(opt)}
                      className={`rounded-2xl border p-4 min-h-[96px] flex flex-col items-center justify-center gap-1 transition-all ${ringClass}`}
                    >
                      <span className="font-display text-4xl text-[var(--tx)]">{opt.ar}</span>
                      <span className="text-xs text-[var(--mut)]">
                        {lang === 'ur' ? opt.nameUr : opt.nameEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              {quizFeedback && (
                <div
                  className={`rounded-2xl px-4 py-2.5 text-sm font-bold ${
                    quizFeedback === 'correct'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {quizFeedback === 'correct'
                    ? lang === 'ur'
                      ? 'ماشاء اللہ! بالکل درست جواب!'
                      : 'Mashallah! Correct answer!'
                    : lang === 'ur'
                      ? 'دوبارہ کوشش کریں — اوپر سن کر صحیح حرف چنیں۔'
                      : 'Nice try! Tap Listen again and try another letter.'}
                </div>
              )}
            </section>

            {/* Makharij Groups */}
            <section className="space-y-3">
              <h2 className="font-bold text-base text-[var(--tx)] px-1">
                {lang === 'ur'
                  ? 'نورانی قاعدہ مخارج (حروف کی آواز کہاں سے نکلتی ہے)'
                  : 'Qaida Pronunciation Groups (Makharij)'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {KIDS_MAKHARIJ_GROUPS.map((grp) => (
                  <div
                    key={grp.id}
                    className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-4 shadow-sm space-y-3"
                  >
                    <div>
                      <h3 className="font-bold text-sm text-[var(--pri)]">
                        {lang === 'ur' ? grp.titleUr : grp.titleEn}
                      </h3>
                      <p className="text-xs text-[var(--mut)] mt-0.5">
                        {lang === 'ur' ? grp.descUr : grp.descEn}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2" dir="rtl">
                      {grp.letters.map((l) => (
                        <button
                          key={`${grp.id}-${l.ar}`}
                          type="button"
                          onClick={() => speakArabic(l.ar, `makhraj-${grp.id}-${l.ar}`, 0.7)}
                          className="px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)] text-center min-w-[52px] min-h-[52px]"
                        >
                          <div className="font-display text-2xl text-[var(--tx)]">{l.ar}</div>
                          <div className="text-[10px] text-[var(--mut)]">
                            {lang === 'ur' ? l.nameUr : l.nameEn}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Short Practice Surahs */}
            <section className="space-y-3">
              <h2 className="font-bold text-base text-[var(--tx)] px-1">
                {lang === 'ur'
                  ? 'نورانی قاعدہ کے بعد پڑھنے کی چھوٹی سورتیں'
                  : 'Short Surahs for Kids Practice'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {KIDS_SHORT_SURAHS.map((surah) => {
                  const isPlaying = playingId === `surah-${surah.id}`;
                  return (
                    <article
                      key={surah.id}
                      className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-base text-[var(--tx)]">
                          {lang === 'ur' ? surah.titleUr : surah.titleEn}
                        </h3>
                        <button
                          type="button"
                          onClick={() => speakArabic(surah.ar, `surah-${surah.id}`, 0.78)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold min-h-[40px] ${
                            isPlaying
                              ? 'bg-red-600 text-white'
                              : 'bg-[var(--pri)] text-[var(--on)]'
                          }`}
                        >
                          {isPlaying ? (
                            <>
                              <Square className="w-3.5 h-3.5" fill="currentColor" />
                              <span>{lang === 'ur' ? 'رکیں' : 'Stop'}</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" fill="currentColor" />
                              <span>{lang === 'ur' ? 'تلاوت سنیں' : 'Listen'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="rounded-2xl bg-[var(--bg)] border border-[var(--bd)] p-3.5">
                        <p className="font-arabic text-[var(--tx)] text-xl leading-loose">
                          {surah.ar}
                        </p>
                      </div>
                      <p
                        className={
                          lang === 'ur'
                            ? 'font-urdu text-xs text-[var(--mut)]'
                            : 'text-xs text-[var(--mut)] leading-relaxed'
                        }
                      >
                        {lang === 'ur' ? surah.ur : surah.en}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
