import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BookOpen, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import {
  DAILY_DUAS,
  GUIDE_TABS,
  HADITH_BOOKS,
  SURAH_NAMES,
  SURAH_NAMES_UR,
} from '../data/islamicData';
import type { AppAdminControls, CustomBook, Lang, TabId } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import { IconGlyph } from './IconGlyph';

interface QuickSearchModalProps {
  open: boolean;
  lang: Lang;
  adminControls: AppAdminControls;
  customBooks?: CustomBook[];
  onClose: () => void;
  onOpenSurah: (surahIdx: number) => void;
  onOpenBook: (bookId: string) => void;
  onOpenGuide: (guideId: string) => void;
  onNavigate: (tab: TabId) => void;
}

interface SearchEntry {
  id: string;
  kind: 'tool' | 'guide' | 'surah' | 'hadith' | 'dua';
  icon: string;
  title: string;
  subtitle: string;
  keywords: string;
  action: () => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  lang,
  adminControls,
  customBooks = [],
  onClose,
  onOpenSurah,
  onOpenBook,
  onOpenGuide,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const entries = useMemo<SearchEntry[]>(() => {
    const list: SearchEntry[] = [];

    if (!adminControls.hidePrayer) {
      list.push({
        id: 'tool-namaz',
        kind: 'tool',
        icon: 'mosque',
        title: lang === 'ur' ? 'اوقاتِ نماز' : 'Prayer Times',
        subtitle: lang === 'ur' ? 'آج کی نمازوں کا شیڈول' : 'Daily prayer & adhan schedule',
        keywords: 'prayer namaz salah fajr dhuhr asr maghrib isha اوقات نماز',
        action: () => onNavigate('namaz'),
      });
    }

    if (!adminControls.hideQibla) {
      list.push({
        id: 'tool-qibla',
        kind: 'tool',
        icon: 'compass',
        title: lang === 'ur' ? 'قبلہ رخ' : 'Qibla Compass',
        subtitle: lang === 'ur' ? 'کعبہ کی درست سمت' : 'Direction to Kaaba',
        keywords: 'qibla compass kaaba direction قبلہ رخ کعبہ',
        action: () => onNavigate('qibla'),
      });
    }

    if (!adminControls.hideTools) {
      list.push(
        {
          id: 'tool-zakat',
          kind: 'tool',
          icon: 'zakat',
          title: lang === 'ur' ? 'زکوٰۃ کیلکولیٹر' : 'Zakat Calculator',
          subtitle: lang === 'ur' ? 'نصاب اور 2.5٪ زکوٰۃ حساب' : 'Calculate 2.5% Zakat on assets',
          keywords: 'zakat calculator nisab gold silver cash زکوٰۃ کیلکولیٹر نصاب',
          action: () => onNavigate('zakat'),
        },
        {
          id: 'tool-tasbeeh',
          kind: 'tool',
          icon: 'beads',
          title: lang === 'ur' ? 'تسبیح کاؤنٹر' : 'Tasbeeh Counter',
          subtitle: lang === 'ur' ? 'ڈیجیٹل ذکر و تسبیح' : 'Digital dhikr counter',
          keywords: 'tasbeeh dhikr zikr subhanallah تسبیح ذکر',
          action: () => onNavigate('tasbeeh'),
        },
        {
          id: 'tool-cal',
          kind: 'tool',
          icon: 'calendar',
          title: lang === 'ur' ? 'ہجری کیلنڈر' : 'Hijri Calendar',
          subtitle: lang === 'ur' ? 'اسلامی تاریخ اور اہم ایام' : 'Islamic dates & events',
          keywords: 'calendar hijri ramadan eid events کیلنڈر ہجری',
          action: () => onNavigate('cal'),
        }
      );
    }

    if (!adminControls.hideIbadaat) {
      list.push(
        {
          id: 'tool-mens',
          kind: 'tool',
          icon: 'shield',
          title: "For Men's",
          subtitle: lang === 'ur' ? 'مرد کے فرائض اور احکام' : 'Obligations & family duties',
          keywords: "men mens duties halal haram مرد احکام",
          action: () => onNavigate('mens'),
        },
        {
          id: 'tool-womans',
          kind: 'tool',
          icon: 'heart',
          title: 'For Women',
          subtitle: lang === 'ur' ? 'عورت کے حقوق اور مسائل' : 'Rights & daily guidance',
          keywords: 'women womans hijab family عورت حقوق مسائل',
          action: () => onNavigate('womans'),
        }
      );

      for (const g of GUIDE_TABS) {
        if (g.id === 'dua' && adminControls.hideDuas) continue;
        list.push({
          id: `guide-${g.id}`,
          kind: 'guide',
          icon: 'kaaba',
          title: lang === 'ur' ? g.ur : g.en,
          subtitle: lang === 'ur' ? g.en : g.ur,
          keywords: `${g.en} ${g.ur} guide worship`,
          action: () => onOpenGuide(g.id),
        });
      }
    }

    if (!adminControls.hideQuran) {
      SURAH_NAMES.forEach((enName, idx) => {
        const urName = SURAH_NAMES_UR[idx] || enName;
        list.push({
          id: `surah-${idx}`,
          kind: 'surah',
          icon: 'quran',
          title: lang === 'ur' ? `${idx + 1}. ${urName}` : `${idx + 1}. ${enName}`,
          subtitle: lang === 'ur' ? enName : urName,
          keywords: `${idx + 1} surah ${enName} ${urName} quran سورت قرآن`,
          action: () => onOpenSurah(idx),
        });
      });
    }

    if (!adminControls.hideHadith) {
      for (const b of HADITH_BOOKS) {
        list.push({
          id: `hadith-${b.id}`,
          kind: 'hadith',
          icon: 'hadith',
          title: lang === 'ur' ? b.ur : b.en,
          subtitle: lang === 'ur' ? b.en : b.ar,
          keywords: `${b.en} ${b.ur} ${b.ar} hadith کتاب حدیث`,
          action: () => onOpenBook(b.id),
        });
      }
      for (const cb of customBooks) {
        const title = (lang === 'ur' ? cb.ur || cb.en : cb.en || cb.ur) || cb.id;
        list.push({
          id: `hadith-custom-${cb.id}`,
          kind: 'hadith',
          icon: 'hadith',
          title,
          subtitle: cb.ar || (lang === 'ur' ? 'حدیث مجموعہ' : 'Hadith collection'),
          keywords: `${cb.en || ''} ${cb.ur || ''} ${cb.ar || ''} hadith`,
          action: () => onOpenBook(cb.id),
        });
      }
    }

    if (!adminControls.hideDuas) {
      for (const d of DAILY_DUAS) {
        list.push({
          id: `dua-${d.id}`,
          kind: 'dua',
          icon: 'moon',
          title: lang === 'ur' ? d.titleUr : d.titleEn,
          subtitle: lang === 'ur' ? d.titleEn : d.titleUr,
          keywords: `${d.titleEn} ${d.titleUr} ${d.source} dua دعا`,
          action: () => onOpenGuide('dua'),
        });
      }
    }

    return list;
  }, [
    adminControls.hideDuas,
    adminControls.hideHadith,
    adminControls.hideIbadaat,
    adminControls.hidePrayer,
    adminControls.hideQibla,
    adminControls.hideQuran,
    adminControls.hideTools,
    customBooks,
    lang,
    onNavigate,
    onOpenBook,
    onOpenGuide,
    onOpenSurah,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show curated top quick-picks when query is empty
      const defaultTools = entries.filter((e) => e.kind === 'tool').slice(0, 5);
      const defaultSurahs = entries
        .filter((e) => ['surah-0', 'surah-35', 'surah-54', 'surah-66'].includes(e.id));
      return [...defaultTools, ...defaultSurahs];
    }
    return entries
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [entries, query]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-16"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ur' ? 'ایپ میں تلاش کریں' : 'Search Islam01'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -10, scale: 0.98 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.2, 0, 0, 1] }
            }
            className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--bd)] bg-[var(--card-elevated)] shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
          >
            {/* Search Input Bar */}
            <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[var(--bd)] bg-[var(--card)]">
              <Search className="w-5 h-5 text-[var(--pri)] shrink-0" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === 'ur'
                    ? 'سورتیں، احادیث، دعائیں، نماز، زکوٰۃ تلاش کریں...'
                    : 'Search Surahs, Hadith, Duas, Zakat, Prayer...'
                }
                className="flex-1 min-w-0 bg-transparent text-sm text-[var(--tx)] placeholder:text-[var(--mut)] outline-none min-h-[42px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={lang === 'ur' ? 'صاف کریں' : 'Clear search'}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)] hover:bg-[var(--bg)]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'ur' ? 'بند کریں' : 'Close search'}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--mut)] hover:text-[var(--tx)] hover:bg-[var(--bg)] min-h-[36px] shrink-0"
              >
                {lang === 'ur' ? 'بند' : 'Close'}
              </button>
            </div>

            {/* Results List */}
            <div className="overflow-y-auto p-2 space-y-1">
              <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--mut)]">
                {query.trim()
                  ? lang === 'ur'
                    ? `${filtered.length} نتائج`
                    : `${filtered.length} result${filtered.length === 1 ? '' : 's'}`
                  : lang === 'ur'
                    ? 'فوری رسائی و مقبول سورتیں'
                    : 'Quick access & popular Surahs'}
              </div>

              {filtered.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[var(--mut)]">
                  <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p>
                    {lang === 'ur'
                      ? 'کوئی نتیجہ نہیں ملا۔ کوئی اور لفظ لکھیں۔'
                      : 'No matching results found. Try another keyword.'}
                  </p>
                </div>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      item.action();
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-start hover:bg-[var(--bg)] active:scale-[0.99] transition-all min-h-[52px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                        <IconGlyph name={item.icon} className="w-[18px] h-[18px]" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--tx)] truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-[var(--mut)] truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    {lang === 'ur' ? (
                      <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
