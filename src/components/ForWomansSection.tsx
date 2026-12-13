import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  HeartHandshake,
  Languages,
  Scale,
  Search,
  Share2,
  Shirt,
  Users,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  FOR_WOMANS_CATEGORIES,
  type ForWomansCategory,
  type ForWomansTopic,
  type WomensRulingKind,
} from '../data/forWomansData';
import type { Lang } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';

type SectionTransMode = 'ur' | 'en' | 'both';

interface ForWomansSectionProps {
  lang: Lang;
  onBack?: () => void;
  onToast: (msg: string) => void;
}

function getCategoryIcon(icon: ForWomansCategory['icon'], className = 'w-5 h-5') {
  switch (icon) {
    case 'mosque':
      return <BookOpenCheck className={className} />;
    case 'check':
      return <CheckCircle2 className={className} />;
    case 'ban':
      return <Ban className={className} />;
    case 'heart':
      return <HeartHandshake className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'shirt':
      return <Shirt className={className} />;
    case 'scale':
    default:
      return <Scale className={className} />;
  }
}

function getRulingToneClass(ruling: WomensRulingKind): string {
  switch (ruling) {
    case 'obligatory':
      return 'text-[var(--pri)]';
    case 'permissible':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'prohibited':
      return 'text-red-600 dark:text-red-400';
    case 'duty':
    default:
      return 'text-[var(--acc)]';
  }
}

export const ForWomansSection: React.FC<ForWomansSectionProps> = ({
  lang,
  onBack,
  onToast,
}) => {
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [transMode, setTransMode] = useState<SectionTransMode>(() =>
    lang === 'ur' ? 'ur' : 'both'
  );
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setTransMode((prev) => {
      if (prev === 'both') return 'both';
      return lang === 'ur' ? 'ur' : 'en';
    });
  }, [lang]);

  const showUr = transMode === 'ur' || transMode === 'both';
  const showEn = transMode === 'en' || transMode === 'both';

  const totalTopicsCount = useMemo(
    () => FOR_WOMANS_CATEGORIES.reduce((sum, c) => sum + c.topics.length, 0),
    []
  );

  const selectedCategory = useMemo(
    () => FOR_WOMANS_CATEGORIES.find((c) => c.id === selectedCatId) || null,
    [selectedCatId]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: { category: ForWomansCategory; topic: ForWomansTopic }[] = [];
    for (const cat of FOR_WOMANS_CATEGORIES) {
      for (const topic of cat.topics) {
        const hay = [
          cat.titleUr,
          cat.titleEn,
          topic.titleUr,
          topic.titleEn,
          topic.detailUr,
          topic.detailEn,
          topic.actionUr,
          topic.actionEn,
          topic.refUr,
          topic.refEn,
          topic.ar || '',
        ]
          .join(' ')
          .toLowerCase();
        if (hay.includes(q)) {
          hits.push({ category: cat, topic });
        }
      }
    }
    return hits;
  }, [searchQuery]);

  const handleShareTopic = async (topic: ForWomansTopic, cat: ForWomansCategory) => {
    triggerHaptic('tap');
    const title = showUr ? topic.titleUr : topic.titleEn;
    const catTitle = showUr ? cat.titleUr : cat.titleEn;
    const parts = [
      `For Women — ${catTitle}`,
      showUr && showEn ? `${topic.titleUr}\n${topic.titleEn}` : title,
      topic.ar || '',
      showUr ? topic.detailUr : '',
      showEn ? topic.detailEn : '',
      showUr ? `عمل کی بات: ${topic.actionUr}` : '',
      showEn ? `Practical Action: ${topic.actionEn}` : '',
      showUr && showEn
        ? `${topic.refUr} · ${topic.refEn}`
        : showUr
          ? topic.refUr
          : topic.refEn,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      if (navigator.share) {
        await navigator.share({ title, text: parts });
        return;
      }
    } catch {
      // Fallback to clipboard
    }

    try {
      await navigator.clipboard.writeText(parts);
      onToast(lang === 'ur' ? 'مضمون کاپی ہو گیا' : 'Copied to clipboard');
    } catch {
      onToast(lang === 'ur' ? 'شیئر دستیاب نہیں' : 'Unable to copy');
    }
  };

  const renderTopicCard = (topic: ForWomansTopic, cat: ForWomansCategory, index: number) => {
    const numStr = String(index + 1).padStart(2, '0');
    return (
      <article
        key={topic.id}
        className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 shadow-sm space-y-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <span className="text-[var(--mut)] tabular-nums">{numStr}</span>
              <span className="text-[var(--mut)]" aria-hidden="true">
                ·
              </span>
              <span className={getRulingToneClass(topic.ruling)}>
                {showUr && showEn
                  ? `${topic.rulingUr} / ${topic.rulingEn}`
                  : showUr
                    ? topic.rulingUr
                    : topic.rulingEn}
              </span>
              <span className="text-[var(--mut)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--mut)] truncate">
                {showUr ? cat.titleUr : cat.titleEn}
              </span>
            </div>

            {showUr && (
              <h3 className="text-base sm:text-lg font-bold text-[var(--tx)] leading-snug text-right font-urdu" dir="rtl">
                {topic.titleUr}
              </h3>
            )}
            {showEn && (
              <h3
                className={`font-bold text-[var(--tx)] leading-snug text-left ${
                  showUr ? 'text-sm text-[var(--mut)]' : 'text-base sm:text-lg'
                }`}
                dir="ltr"
              >
                {topic.titleEn}
              </h3>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleShareTopic(topic, cat)}
            aria-label={lang === 'ur' ? 'شیئر یا کاپی کریں' : 'Share or copy topic'}
            className="w-10 h-10 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--pri)] hover:border-[var(--pri)] transition-colors shrink-0"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {topic.ar && (
          <div
            className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-4 py-3 font-arabic text-lg sm:text-xl leading-loose text-[var(--tx)] text-right"
            dir="rtl"
          >
            {topic.ar}
          </div>
        )}

        {showUr && (
          <p
            className="text-sm sm:text-[15px] leading-relaxed text-[var(--tx)] font-urdu text-right"
            dir="rtl"
          >
            {topic.detailUr}
          </p>
        )}

        {showEn && (
          <p
            className={`text-sm sm:text-[15px] leading-relaxed text-left ${
              showUr ? 'text-[var(--mut)] pt-2 border-t border-[var(--bd)]/60' : 'text-[var(--tx)]'
            }`}
            dir="ltr"
          >
            {topic.detailEn}
          </p>
        )}

        <div className="rounded-xl border border-[var(--bd)] bg-[color-mix(in_srgb,var(--pri)_6%,var(--bg))] px-3.5 py-2.5 space-y-1.5">
          {showUr && (
            <div dir="rtl" className="text-right space-y-0.5">
              <div className="text-xs font-bold text-[var(--pri)]">عمل کی بات</div>
              <p className="text-xs sm:text-sm text-[var(--tx)] leading-relaxed font-urdu">
                {topic.actionUr}
              </p>
            </div>
          )}
          {showEn && (
            <div
              dir="ltr"
              className={`text-left space-y-0.5 ${
                showUr ? 'pt-1.5 border-t border-[var(--bd)]/60' : ''
              }`}
            >
              <div className="text-xs font-bold text-[var(--pri)]">Practical Action</div>
              <p className="text-xs sm:text-sm text-[var(--tx)] leading-relaxed">
                {topic.actionEn}
              </p>
            </div>
          )}
        </div>

        <div className="text-xs font-medium text-[var(--mut)] pt-1 border-t border-[var(--bd)] flex flex-wrap items-center justify-between gap-2">
          {showUr && <span dir="rtl">حوالہ: {topic.refUr}</span>}
          {showEn && <span dir="ltr">Reference: {topic.refEn}</span>}
        </div>
      </article>
    );
  };

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  if (selectedCategory && !isSearching) {
                    setSelectedCatId(null);
                  } else {
                    onBack();
                  }
                }}
                aria-label={lang === 'ur' ? 'واپس' : 'Back'}
                className="w-11 h-11 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] shrink-0"
              >
                {lang === 'ur' ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>
            )}
            <span className="w-11 h-11 rounded-2xl bg-[var(--pri)] text-[var(--on)] flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--tx)] leading-tight">
                For Women
              </h2>
              <p className="text-xs sm:text-sm text-[var(--mut)] mt-0.5">
                {showUr && !showEn
                  ? 'اسلام میں عورت کے حقوق، فرائض، جائز و ناجائز امور، والدین اور شوہر کے احکام'
                  : 'Islamic rulings for a believing woman: rights, worship, family duties & daily conduct'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="text-xs font-medium text-[var(--mut)] tabular-nums">
              {FOR_WOMANS_CATEGORIES.length} {lang === 'ur' ? 'ابواب' : 'categories'} ·{' '}
              {totalTopicsCount} {lang === 'ur' ? 'احکام' : 'topics'}
            </div>

            {/* Translation Toggle Control */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--bd)] bg-[var(--bg)]"
              role="group"
              aria-label={lang === 'ur' ? 'زبان منتخب کریں' : 'Select reading language'}
              dir="ltr"
            >
              <Languages className="w-3.5 h-3.5 text-[var(--mut)] mx-1.5 shrink-0" />
              {(
                [
                  { id: 'ur', label: 'اردو' },
                  { id: 'en', label: 'English' },
                  { id: 'both', label: 'اردو + EN' },
                ] as const
              ).map((opt) => {
                const active = transMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic('tap');
                      setTransMode(opt.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold min-h-[34px] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[var(--pri)] text-[var(--on)]'
                        : 'text-[var(--mut)] hover:text-[var(--tx)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--mut)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              showUr && !showEn
                ? 'تلاش کریں: مثلاً نماز، ماں باپ، شوہر، مہر، وراثت، حجاب، سونا…'
                : 'Search topics: Salah, parents, husband, mahr, inheritance, hijab, gold…'
            }
            className="w-full ps-10 pe-10 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm text-[var(--tx)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--pri)] min-h-[44px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={lang === 'ur' ? 'تلاش صاف کریں' : 'Clear search'}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)] absolute top-1/2 -translate-y-1/2 end-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search Results View */}
      {isSearching ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--mut)] px-1 tabular-nums">
            <span>
              {lang === 'ur'
                ? `${searchResults.length} نتائج ملے`
                : `${searchResults.length} matching topic${searchResults.length === 1 ? '' : 's'}`}
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[var(--pri)] hover:underline"
            >
              {lang === 'ur' ? 'تمام ابواب دیکھیں' : 'Show all categories'}
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-8 text-center text-sm text-[var(--mut)]">
              {lang === 'ur'
                ? 'کوئی متعلقہ مضمون نہیں ملا۔ کوئی دوسرا لفظ آزمائیں۔'
                : 'No matching topics found. Try a different keyword.'}
            </div>
          ) : (
            <div className="space-y-3">
              {searchResults.map(({ category, topic }, idx) =>
                renderTopicCard(topic, category, idx)
              )}
            </div>
          )}
        </div>
      ) : selectedCategory ? (
        /* Category Detail View */
        <motion.div
          key={selectedCategory.id}
          initial={shouldReduceMotion ? false : { opacity: 0.01, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          {/* Back to Categories + Quick Horizontal Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setSelectedCatId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-bold text-[var(--tx)] hover:border-[var(--pri)] whitespace-nowrap shrink-0 min-h-[42px]"
            >
              {lang === 'ur' ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" />
              )}
              <span>{lang === 'ur' ? 'تمام ابواب' : 'All Categories'}</span>
            </button>

            {FOR_WOMANS_CATEGORIES.map((cat) => {
              const active = cat.id === selectedCategory.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setSelectedCatId(cat.id);
                    window.scrollTo(0, 0);
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 min-h-[42px] transition-colors ${
                    active
                      ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                      : 'bg-[var(--card)] text-[var(--tx)] border-[var(--bd)] hover:border-[var(--pri)]'
                  }`}
                >
                  {cat.order}. {showUr ? cat.titleUr : cat.titleEn}
                </button>
              );
            })}
          </div>

          {/* Active Category Intro */}
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 shadow-sm flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-[color-mix(in_srgb,var(--pri)_13%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              {getCategoryIcon(selectedCategory.icon, 'w-5 h-5')}
            </span>
            <div className="min-w-0 space-y-1 flex-1">
              <div className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                {selectedCategory.order} · {selectedCategory.topics.length}{' '}
                {lang === 'ur' ? 'تفصیلی احکام' : 'detailed topics'}
              </div>
              {showUr && (
                <h3 className="text-lg font-bold text-[var(--tx)] leading-snug text-right font-urdu" dir="rtl">
                  {selectedCategory.titleUr}
                </h3>
              )}
              {showEn && (
                <h3 className={`font-bold text-[var(--tx)] leading-snug text-left ${showUr ? 'text-sm text-[var(--mut)]' : 'text-lg'}`} dir="ltr">
                  {selectedCategory.titleEn}
                </h3>
              )}
              {showUr && (
                <p className="text-xs sm:text-sm text-[var(--mut)] text-right font-urdu" dir="rtl">
                  {selectedCategory.subtitleUr}
                </p>
              )}
              {showEn && (
                <p className="text-xs sm:text-sm text-[var(--mut)] text-left" dir="ltr">
                  {selectedCategory.subtitleEn}
                </p>
              )}
            </div>
          </div>

          {/* Topics Inside Category */}
          <div className="space-y-3">
            {selectedCategory.topics.map((topic, idx) =>
              renderTopicCard(topic, selectedCategory, idx)
            )}
          </div>
        </motion.div>
      ) : (
        /* Structured 7-Category Directory Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FOR_WOMANS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setSelectedCatId(cat.id);
                window.scrollTo(0, 0);
              }}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 text-start shadow-sm hover:border-[var(--pri)] active:scale-[0.99] transition-all min-h-[164px]"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <span className="w-11 h-11 rounded-2xl bg-[color-mix(in_srgb,var(--pri)_13%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                  {getCategoryIcon(cat.icon, 'w-5 h-5')}
                </span>
                <span className="text-xs font-bold text-[var(--mut)] tabular-nums">
                  {cat.order}
                </span>
              </div>

              <div className="space-y-1 min-w-0 w-full">
                {showUr && (
                  <h3
                    className="text-base font-bold text-[var(--tx)] leading-snug group-hover:text-[var(--pri)] transition-colors text-right font-urdu"
                    dir="rtl"
                  >
                    {cat.titleUr}
                  </h3>
                )}
                {showEn && (
                  <h3
                    className={`font-bold leading-snug transition-colors text-left ${
                      showUr
                        ? 'text-xs text-[var(--mut)]'
                        : 'text-base text-[var(--tx)] group-hover:text-[var(--pri)]'
                    }`}
                    dir="ltr"
                  >
                    {cat.titleEn}
                  </h3>
                )}
                <p className="text-xs text-[var(--mut)] leading-relaxed line-clamp-2">
                  {showUr ? cat.subtitleUr : cat.subtitleEn}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--bd)] text-xs font-semibold text-[var(--pri)] w-full tabular-nums">
                <span>
                  {cat.topics.length} {lang === 'ur' ? 'موضوعات' : 'topics'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span>{lang === 'ur' ? 'تفصیل پڑھیں' : 'Explore'}</span>
                  {lang === 'ur' ? (
                    <ChevronLeft className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
