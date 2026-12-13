import type { Lang } from '../types/islam01';
import { getStore, setStore } from './storage';

const TASBEEH_HISTORY_KEY = 'tasbeeh_history_v1';

export interface DhikrPreset {
  id: string;
  ar: string;
  ur: string;
  en: string;
  target: number;
}

export const DHIKR_PRESETS: DhikrPreset[] = [
  {
    id: 'subhanallah',
    ar: 'سُبْحَانَ اللّٰهِ',
    ur: 'سبحان اللہ',
    en: 'SubhanAllah',
    target: 33,
  },
  {
    id: 'alhamdulillah',
    ar: 'اَلْحَمْدُ لِلّٰهِ',
    ur: 'الحمد للہ',
    en: 'Alhamdulillah',
    target: 33,
  },
  {
    id: 'allahuakbar',
    ar: 'اَللّٰهُ أَكْبَرُ',
    ur: 'اللہ اکبر',
    en: 'Allahu Akbar',
    target: 34,
  },
  {
    id: 'astaghfirullah',
    ar: 'أَسْتَغْفِرُ اللّٰهَ',
    ur: 'استغفراللہ',
    en: 'Astaghfirullah',
    target: 100,
  },
  {
    id: 'durood',
    ar: 'صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ',
    ur: 'درودِ پاک',
    en: 'Durood Sharif',
    target: 100,
  },
];

export interface TasbeehDailyRecord {
  total: number;
  byDhikr: Record<string, number>;
  updatedAt: number;
}

export type TasbeehDailyMap = Record<string, TasbeehDailyRecord>;

export interface TasbeehDayChartDatum {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  count: number;
  isToday: boolean;
  byDhikr: Record<string, number>;
}

/**
 * Formats a Date object as local YYYY-MM-DD so daily buckets match user midnight.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function pruneOldHistory(map: TasbeehDailyMap, keepDays = 90): TasbeehDailyMap {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - keepDays);
  const cutoffKey = toLocalDateKey(cutoff);
  const out: TasbeehDailyMap = {};
  for (const [k, v] of Object.entries(map)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && k >= cutoffKey && v && typeof v.total === 'number') {
      out[k] = {
        total: Math.max(0, Math.round(v.total)),
        byDhikr: v.byDhikr && typeof v.byDhikr === 'object' ? v.byDhikr : {},
        updatedAt: Number(v.updatedAt) || Date.now(),
      };
    }
  }
  return out;
}

export function loadTasbeehDailyHistory(seedTodayFallback = 0): TasbeehDailyMap {
  try {
    const raw = getStore(TASBEEH_HISTORY_KEY);
    const parsed: TasbeehDailyMap = raw ? JSON.parse(raw) : {};
    const clean = pruneOldHistory(parsed && typeof parsed === 'object' ? parsed : {});
    const todayKey = toLocalDateKey();
    if (seedTodayFallback > 0 && !clean[todayKey]) {
      clean[todayKey] = {
        total: seedTodayFallback,
        byDhikr: { subhanallah: seedTodayFallback },
        updatedAt: Date.now(),
      };
      setStore(TASBEEH_HISTORY_KEY, JSON.stringify(clean));
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveTasbeehDailyHistory(map: TasbeehDailyMap): void {
  try {
    setStore(TASBEEH_HISTORY_KEY, JSON.stringify(pruneOldHistory(map)));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordTasbeehIncrement(
  currentMap: TasbeehDailyMap,
  dhikrId: string,
  delta = 1
): TasbeehDailyMap {
  const todayKey = toLocalDateKey();
  const prev = currentMap[todayKey] || { total: 0, byDhikr: {}, updatedAt: Date.now() };
  const nextByDhikr = {
    ...(prev.byDhikr || {}),
    [dhikrId]: Math.max(0, (prev.byDhikr?.[dhikrId] || 0) + delta),
  };
  const nextMap: TasbeehDailyMap = {
    ...currentMap,
    [todayKey]: {
      total: Math.max(0, prev.total + delta),
      byDhikr: nextByDhikr,
      updatedAt: Date.now(),
    },
  };
  saveTasbeehDailyHistory(nextMap);
  return nextMap;
}

export function clearTasbeehDailyHistory(): TasbeehDailyMap {
  try {
    setStore(TASBEEH_HISTORY_KEY, JSON.stringify({}));
  } catch {
    // Ignore
  }
  return {};
}

export function buildLast30DaysChartData(
  historyMap: TasbeehDailyMap,
  lang: Lang
): TasbeehDayChartDatum[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toLocalDateKey(today);
  const locale = lang === 'ur' ? 'ur-PK' : 'en-US';
  const list: TasbeehDayChartDatum[] = [];

  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = toLocalDateKey(d);
    const rec = historyMap[key];
    const isToday = key === todayKey;
    const shortLabel = String(d.getDate());
    const fullLabel = isToday
      ? lang === 'ur'
        ? 'آج'
        : 'Today'
      : offset === 1
        ? lang === 'ur'
          ? 'کل'
          : 'Yesterday'
        : d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });

    list.push({
      dateKey: key,
      shortLabel,
      fullLabel,
      count: rec?.total || 0,
      isToday,
      byDhikr: rec?.byDhikr || {},
    });
  }

  return list;
}
