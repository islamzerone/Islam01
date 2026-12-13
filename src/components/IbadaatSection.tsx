import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  BASE_DUA_CATEGORIES,
  BASE_GUIDES,
  GUIDE_TABS,
  QAIDA_LETTERS,
} from '../data/islamicData';
import type { DuaCategory, GuideCardItem, Lang, LiveConfig } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import { IconGlyph } from './IconGlyph';

interface IbadaatSectionProps {
  lang: Lang;
  view: 'ib' | 'guide';
  guideId: string;
  liveConfig: LiveConfig;
  onSelectGuide: (id: string) => void;
  onBackFromGuide: () => void;
  onOpenForMens?: () => void;
  onOpenForWomans?: () => void;
}

const IB_ITEMS = [
  { id: 'namaz', icon: 'mosque', ur: 'نماز', en: 'Prayer' },
  { id: 'roza', icon: 'moon', ur: 'روزہ', en: 'Fasting' },
  { id: 'hajj', icon: 'tent', ur: 'حج', en: 'Hajj' },
  { id: 'umrah', icon: 'kaaba', ur: 'عمرہ', en: 'Umrah' },
  { id: 'janaza', icon: 'coffin', ur: 'جنازہ', en: 'Janaza' },
  { id: 'wudu', icon: 'drop', ur: 'وضو', en: 'Wudu' },
];

export const IbadaatSection: React.FC<IbadaatSectionProps> = ({
  lang,
  view,
  guideId,
  liveConfig,
  onSelectGuide,
  onBackFromGuide,
  onOpenForMens,
  onOpenForWomans,
}) => {
  const [selectedDuaCat, setSelectedDuaCat] = useState<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  if (view === 'ib') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {IB_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setSelectedDuaCat(null);
                onSelectGuide(item.id);
              }}
              className="flex flex-col items-center justify-center gap-3 min-h-[144px] rounded-[24px] border border-[var(--bd)]/80 bg-[var(--card)] p-4 text-center hover:border-[var(--pri)]/55 active:scale-[0.96] transition-all"
            >
              <span className="w-12 h-12 rounded-[16px] bg-[color-mix(in_srgb,var(--pri)_13%,transparent)] text-[var(--pri)] flex items-center justify-center">
                <IconGlyph name={item.icon} className="w-6 h-6" />
              </span>
              <span className="font-bold text-sm text-[var(--tx)]">
                {lang === 'ur' ? item.ur : item.en}
              </span>
            </button>
          ))}
        </div>

        {(onOpenForMens || onOpenForWomans) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {onOpenForMens && (
              <button
                type="button"
                onClick={onOpenForMens}
                className="w-full flex items-center justify-between gap-4 rounded-[24px] border border-[var(--bd)]/80 bg-[var(--card)] p-4 sm:p-5 text-start hover:border-[var(--pri)]/55 active:scale-[0.985] transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-12 h-12 rounded-[16px] bg-[var(--pri)] text-[var(--on)] flex items-center justify-center shrink-0 shadow-sm">
                    <IconGlyph name="shield" className="w-6 h-6" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <span className="block font-bold text-base text-[var(--tx)]">
                      For Men&apos;s
                    </span>
                    <span className="block text-xs text-[var(--mut)] line-clamp-1">
                      {lang === 'ur'
                        ? 'اسلام میں مرد کے فرائض، جائز امور، ممنوعات اور بیوی و خاندان کے حقوق'
                        : 'Men’s obligations, permissible & prohibited matters, and spouse/family duties'}
                    </span>
                  </div>
                </div>
                {lang === 'ur' ? (
                  <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
                )}
              </button>
            )}

            {onOpenForWomans && (
              <button
                type="button"
                onClick={onOpenForWomans}
                className="w-full flex items-center justify-between gap-4 rounded-[24px] border border-[var(--bd)]/80 bg-[var(--card)] p-4 sm:p-5 text-start hover:border-[var(--pri)]/55 active:scale-[0.985] transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-12 h-12 rounded-[16px] bg-[var(--acc)] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <IconGlyph name="heart" className="w-6 h-6" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <span className="block font-bold text-base text-[var(--tx)]">
                      For Women
                    </span>
                    <span className="block text-xs text-[var(--mut)] line-clamp-1">
                      {lang === 'ur'
                        ? 'اسلام میں عورت کے حقوق، عبادات، ماں باپ اور شوہر کے احکام'
                        : 'Women’s rights, worship, duties to parents & spouse, and daily rulings'}
                    </span>
                  </div>
                </div>
                {lang === 'ur' ? (
                  <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
                )}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // Merge custom duas & categories from liveConfig
  const allDuas: GuideCardItem[] = [...(BASE_GUIDES.dua || [])];
  const allCats: DuaCategory[] = BASE_DUA_CATEGORIES.map((c) => ({
    ...c,
    indices: [...c.indices],
  }));

  (liveConfig.duaCats || []).forEach((c) => {
    allCats.push({
      ur: c.ur || c.en || '',
      en: c.en || c.ur || '',
      icon: c.icon || 'hands',
      indices: [],
    });
  });

  (liveConfig.duas || []).forEach((d) => {
    const idx =
      allDuas.push({
        title: d.t || '',
        ar: d.ar || '',
        body: `${d.ur || ''}${d.src ? ` (${d.src})` : ''}`,
      }) - 1;
    if (allCats[d.cat]) {
      allCats[d.cat].indices.push(idx);
    }
  });

  const activeItems =
    guideId === 'dua' ? allDuas : BASE_GUIDES[guideId] || BASE_GUIDES.namaz;

  return (
    <div className="space-y-4">
      <button
        onClick={() => {
          setSelectedDuaCat(null);
          onBackFromGuide();
        }}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
      >
        {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        {lang === 'ur' ? 'واپس' : 'Back'}
      </button>

      {/* Rounded Topic Bar */}
      <LayoutGroup id="ibadaat-guide-tabs">
        <div className="pill-bar-track flex gap-1 p-1 overflow-x-auto no-scrollbar" role="tablist">
          {GUIDE_TABS.map((t) => {
            const active = t.id === guideId;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  triggerHaptic('tap');
                  setSelectedDuaCat(null);
                  onSelectGuide(t.id);
                }}
                className={`relative px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 min-h-[40px] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pri)] ${
                  active
                    ? 'text-[var(--on)] font-bold'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="ibadaat-guide-active-bg"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { duration: 0.2, ease: [0.2, 0, 0, 1] }
                    }
                    className="absolute inset-0 rounded-full pill-bar-thumb pointer-events-none"
                  />
                )}
                <span className="relative z-10">{lang === 'ur' ? t.ur : t.en}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Dua Category Grid or Specific Category */}
      {guideId === 'dua' && selectedDuaCat === null && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {allCats.map((cat, idx) => (
            <button
              key={`${cat.en}-${idx}`}
              onClick={() => {
                setSelectedDuaCat(idx);
                window.scrollTo(0, 0);
              }}
              className="flex flex-col items-center justify-center gap-2 min-h-[136px] rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 text-center shadow-sm hover:border-[var(--pri)] active:scale-[0.98] transition-all"
            >
              <span className="w-11 h-11 rounded-2xl bg-[color-mix(in_srgb,var(--pri)_13%,transparent)] text-[var(--pri)] flex items-center justify-center">
                <IconGlyph name={cat.icon} className="w-5 h-5" />
              </span>
              <span className="font-bold text-sm text-[var(--tx)]">
                {lang === 'ur' ? cat.ur : cat.en}
              </span>
              <span className="text-xs text-[var(--mut)] tabular-nums">
                {cat.indices.length} {lang === 'ur' ? 'دعائیں' : 'duas'}
              </span>
            </button>
          ))}
        </div>
      )}

      {guideId === 'dua' && selectedDuaCat !== null && allCats[selectedDuaCat] && (
        <div className="space-y-3">
          <button
            onClick={() => setSelectedDuaCat(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
          >
            {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {lang === 'ur' ? 'دعاؤں کے حصے' : 'Dua sections'}
          </button>

          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 shadow-sm">
            <h3 className="font-bold text-base text-[var(--pri)]">
              {lang === 'ur'
                ? allCats[selectedDuaCat].ur
                : allCats[selectedDuaCat].en}
            </h3>
          </div>

          {allCats[selectedDuaCat].indices
            .map((i) => allDuas[i])
            .filter(Boolean)
            .map((d, idx) => (
              <article
                key={idx}
                className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-2"
              >
                <h4 className="font-bold text-sm text-[var(--tx)] text-right" dir="rtl">
                  {d.title}
                </h4>
                {d.ar && <div className="font-arabic text-[var(--tx)]">{d.ar}</div>}
                <div
                  className="font-urdu text-[var(--mut)] whitespace-pre-line"
                  dir="rtl"
                >
                  {d.body}
                </div>
              </article>
            ))}
        </div>
      )}

      {/* Qaida Alphabet Grid */}
      {guideId === 'qaida' && (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 shadow-sm">
          <h3 className="font-bold text-base text-[var(--tx)] mb-3 text-right" dir="rtl">
            سبق ۱: حروفِ تہجی (۲۹ حروف)
          </h3>
          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2" dir="rtl">
            {QAIDA_LETTERS.map(([letter, , nameUr]) => (
              <div
                key={letter}
                className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] py-2.5 text-center"
              >
                <div className="font-display text-3xl text-[var(--tx)]">{letter}</div>
                <div className="text-[11px] text-[var(--mut)] mt-0.5">{nameUr}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Standard Guide Cards */}
      {guideId !== 'dua' && (
        <div className="space-y-3">
          {activeItems.map((item, idx) => (
            <article
              key={idx}
              className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-2"
            >
              <h4 className="font-bold text-base text-[var(--tx)] text-right" dir="rtl">
                {item.title}
              </h4>
              {item.ar && <div className="font-arabic text-[var(--tx)]">{item.ar}</div>}
              <div
                className="font-urdu text-[var(--mut)] whitespace-pre-line"
                dir="rtl"
              >
                {item.body}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
