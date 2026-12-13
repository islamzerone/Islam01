import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clock,
  Eye,
  EyeOff,
  LayoutGrid,
  Quote,
  RotateCcw,
  ScrollText,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { Lang } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import { getStore, setStore } from '../utils/storage';

export type HomeSectionId =
  | 'prayer'
  | 'inspiration'
  | 'quickAccess'
  | 'customPages'
  | 'dailyDua'
  | 'hadith'
  | 'wisdom';

export interface HomeDashboardPrefs {
  order: HomeSectionId[];
  hidden: HomeSectionId[];
}

export const DEFAULT_HOME_ORDER: HomeSectionId[] = [
  'prayer',
  'inspiration',
  'quickAccess',
  'customPages',
  'dailyDua',
  'hadith',
  'wisdom',
];

const HOME_DASH_STORAGE_KEY = 'home_dash_v1';

const VALID_SECTION_IDS = new Set<HomeSectionId>(DEFAULT_HOME_ORDER);

export function sanitizeHomeDashboardPrefs(raw: unknown): HomeDashboardPrefs {
  if (!raw || typeof raw !== 'object') {
    return { order: [...DEFAULT_HOME_ORDER], hidden: [] };
  }
  const obj = raw as { order?: unknown; hidden?: unknown };
  const seen = new Set<HomeSectionId>();
  const order: HomeSectionId[] = [];

  if (Array.isArray(obj.order)) {
    for (const item of obj.order) {
      if (
        typeof item === 'string' &&
        VALID_SECTION_IDS.has(item as HomeSectionId) &&
        !seen.has(item as HomeSectionId)
      ) {
        const key = item as HomeSectionId;
        seen.add(key);
        order.push(key);
      }
    }
  }
  for (const fallback of DEFAULT_HOME_ORDER) {
    if (!seen.has(fallback)) {
      if (fallback === 'inspiration') {
        const prayerIdx = order.indexOf('prayer');
        if (prayerIdx !== -1) {
          order.splice(prayerIdx + 1, 0, fallback);
          continue;
        }
      }
      order.push(fallback);
    }
  }

  const hiddenSet = new Set<HomeSectionId>();
  if (Array.isArray(obj.hidden)) {
    for (const item of obj.hidden) {
      if (typeof item === 'string' && VALID_SECTION_IDS.has(item as HomeSectionId)) {
        hiddenSet.add(item as HomeSectionId);
      }
    }
  }

  return {
    order,
    hidden: Array.from(hiddenSet),
  };
}

export function loadHomeDashboardPrefs(): HomeDashboardPrefs {
  const raw = getStore(HOME_DASH_STORAGE_KEY);
  if (!raw) return { order: [...DEFAULT_HOME_ORDER], hidden: [] };
  try {
    return sanitizeHomeDashboardPrefs(JSON.parse(raw));
  } catch {
    return { order: [...DEFAULT_HOME_ORDER], hidden: [] };
  }
}

export function saveHomeDashboardPrefs(prefs: HomeDashboardPrefs): void {
  const clean = sanitizeHomeDashboardPrefs(prefs);
  setStore(HOME_DASH_STORAGE_KEY, JSON.stringify(clean));
}

interface DashboardCustomizeModalProps {
  open: boolean;
  lang: Lang;
  prefs: HomeDashboardPrefs;
  adminHiddenSections?: Partial<Record<HomeSectionId, boolean>>;
  customPagesCount: number;
  onChangePrefs: (next: HomeDashboardPrefs) => void;
  onResetPrefs: () => void;
  onClose: () => void;
}

const SECTION_META: Record<
  HomeSectionId,
  {
    en: string;
    ur: string;
    descEn: string;
    descUr: string;
    icon: React.ReactNode;
  }
> = {
  prayer: {
    en: 'Next Prayer Countdown',
    ur: 'اگلی نماز اور کاؤنٹ ڈاؤن',
    descEn: 'Live timer & progress until next prayer',
    descUr: 'اگلی نماز کا وقت اور لائیو کاؤنٹ ڈاؤن',
    icon: <Clock className="w-4 h-4" />,
  },
  inspiration: {
    en: 'Daily Inspiration',
    ur: 'روزانہ کی روشنی',
    descEn: 'Rotating Quranic verse or Hadith with quick share',
    descUr: 'آیتِ قرآنی یا منتخب حدیث اور فوری شیئرنگ',
    icon: <Sun className="w-4 h-4" />,
  },
  quickAccess: {
    en: 'Quick Access & Guides',
    ur: 'فوری رسائی اور رہنمائی',
    descEn: "Quran, Qibla, Tasbeeh, Zakat & Guides",
    descUr: 'قرآن، قبلہ، تسبیح، زکوٰۃ اور رہنمائی',
    icon: <LayoutGrid className="w-4 h-4" />,
  },
  customPages: {
    en: 'Custom Pages',
    ur: 'کسٹم صفحات',
    descEn: 'Featured pages published by admin',
    descUr: 'ایڈمن کے شامل کردہ خصوصی صفحات',
    icon: <Sparkles className="w-4 h-4" />,
  },
  dailyDua: {
    en: 'Daily Dua',
    ur: 'آج کی دعا',
    descEn: 'Daily supplication, audio & memorization',
    descUr: 'روزانہ کی مسنون دعا، تلاوت اور یادداشت',
    icon: <BookOpen className="w-4 h-4" />,
  },
  hadith: {
    en: "Today's Hadith",
    ur: 'آج کی حدیث',
    descEn: 'Daily prophetic narration & reference',
    descUr: 'روزانہ کی مستند حدیثِ مبارکہ مع حوالہ',
    icon: <ScrollText className="w-4 h-4" />,
  },
  wisdom: {
    en: 'Daily Wisdom',
    ur: 'آج کی نصیحت',
    descEn: 'Reflective Islamic quote of the day',
    descUr: 'آج کا ایمان افروز اسلامی قول',
    icon: <Quote className="w-4 h-4" />,
  },
};

export const DashboardCustomizeModal: React.FC<DashboardCustomizeModalProps> = ({
  open,
  lang,
  prefs,
  adminHiddenSections = {},
  customPagesCount,
  onChangePrefs,
  onResetPrefs,
  onClose,
}) => {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= prefs.order.length) return;
    triggerHaptic('tap');
    const nextOrder = [...prefs.order];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(target, 0, moved);
    onChangePrefs({ ...prefs, order: nextOrder });
  };

  const toggleVisibility = (id: HomeSectionId) => {
    triggerHaptic('toggle');
    const isHidden = prefs.hidden.includes(id);
    const nextHidden = isHidden
      ? prefs.hidden.filter((item) => item !== id)
      : [...prefs.hidden, id];
    onChangePrefs({ ...prefs, hidden: nextHidden });
  };

  const visibleCount = prefs.order.filter(
    (id) => !prefs.hidden.includes(id) && !adminHiddenSections[id]
  ).length;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customize-dashboard-title"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 24, scale: 0.98 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
            }
            className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-[var(--bd)] bg-[var(--card-elevated)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            {/* Mobile Grabber Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-[var(--bd)]" aria-hidden="true" />
            </div>

            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-[var(--bd)] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2
                  id="customize-dashboard-title"
                  className="text-base font-bold text-[var(--tx)] truncate"
                >
                  {lang === 'ur' ? 'ڈیش بورڈ ترتیب دیں' : 'Customize Dashboard'}
                </h2>
                <p className="text-xs text-[var(--mut)] mt-0.5 truncate">
                  {lang === 'ur'
                    ? `حصوں کی ترتیب بدلیں یا دکھائیں/چھپائیں (${visibleCount}/${prefs.order.length} فعال)`
                    : `Reorder or toggle Home sections (${visibleCount}/${prefs.order.length} active)`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'ur' ? 'بند کریں' : 'Close'}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)] hover:bg-[var(--bg)] shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Reorder & Visibility Rows */}
            <div className="p-4 space-y-2 overflow-y-auto overscroll-contain">
              {prefs.order.map((id, idx) => {
                const meta = SECTION_META[id];
                const isUserHidden = prefs.hidden.includes(id);
                const isAdminHidden = Boolean(adminHiddenSections[id]);
                const isVisible = !isUserHidden && !isAdminHidden;

                let subtext = lang === 'ur' ? meta.descUr : meta.descEn;
                if (isAdminHidden) {
                  subtext =
                    lang === 'ur'
                      ? 'ایڈمن کی جانب سے بند ہے'
                      : 'Currently hidden by admin';
                } else if (id === 'customPages' && customPagesCount === 0) {
                  subtext =
                    lang === 'ur'
                      ? 'ابھی کوئی کسٹم صفحہ شامل نہیں'
                      : 'No custom pages published yet';
                }

                return (
                  <div
                    key={id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-colors ${
                      isVisible
                        ? 'border-[var(--bd)] bg-[var(--card)]'
                        : 'border-[var(--bd)]/70 bg-[var(--bg)] opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isVisible
                            ? 'bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)]'
                            : 'bg-[var(--bd)]/50 text-[var(--mut)]'
                        }`}
                      >
                        {meta.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--tx)] truncate">
                          {lang === 'ur' ? meta.ur : meta.en}
                        </div>
                        <div className="text-[11px] text-[var(--mut)] truncate">{subtext}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label={
                          lang === 'ur'
                            ? `${meta.ur} اوپر لے جائیں`
                            : `Move ${meta.en} up`
                        }
                        className="w-9 h-9 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === prefs.order.length - 1}
                        aria-label={
                          lang === 'ur'
                            ? `${meta.ur} نیچے لے جائیں`
                            : `Move ${meta.en} down`
                        }
                        className="w-9 h-9 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!isUserHidden}
                        disabled={isAdminHidden}
                        onClick={() => toggleVisibility(id)}
                        aria-label={
                          isUserHidden
                            ? lang === 'ur'
                              ? `${meta.ur} دکھائیں`
                              : `Show ${meta.en}`
                            : lang === 'ur'
                              ? `${meta.ur} چھپائیں`
                              : `Hide ${meta.en}`
                        }
                        className={`w-10 h-9 rounded-xl border flex items-center justify-center transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                          !isUserHidden && !isAdminHidden
                            ? 'bg-[var(--pri)] border-[var(--pri)] text-[var(--on)]'
                            : 'bg-[var(--bg)] border-[var(--bd)] text-[var(--mut)] hover:text-[var(--tx)]'
                        }`}
                      >
                        {!isUserHidden && !isAdminHidden ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="px-4 py-3 border-t border-[var(--bd)] bg-[var(--card)] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  onResetPrefs();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold text-[var(--tx)] hover:border-[var(--pri)] min-h-[42px]"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[var(--pri)]" />
                <span>{lang === 'ur' ? 'ڈیفالٹ بحال کریں' : 'Reset Default'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[42px]"
              >
                {lang === 'ur' ? 'مکمل' : 'Done'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
