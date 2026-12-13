import type { HijriDate, Lang } from '../types/islam01';

export const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  'Rabi ul Awwal',
  'Rabi ul Akhir',
  'Jumada ul Awwal',
  'Jumada ul Akhir',
  'Rajab',
  'Shaban',
  'Ramadan',
  'Shawwal',
  'Zil Qadah',
  'Zil Hijjah',
];

export const HIJRI_MONTHS_UR = [
  'محرم',
  'صفر',
  'ربیع الاول',
  'ربیع الآخر',
  'جمادی الاول',
  'جمادی الآخر',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذوالقعدہ',
  'ذوالحجہ',
];

export const ISLAMIC_EVENTS: [number, number, string, string][] = [
  [1, 1, 'Islamic New Year (1 Muharram)', 'اسلامی نیا سال (یکم محرم)'],
  [1, 10, 'Youm-e-Ashura', 'یومِ عاشورہ'],
  [2, 20, 'Arbaeen (20 Safar)', 'اربعین (20 صفر)'],
  [3, 12, 'Eid Milad un Nabi ﷺ', 'عید میلاد النبی ﷺ'],
  [7, 27, 'Shab-e-Meraj', 'شبِ معراج'],
  [8, 15, 'Shab-e-Barat', 'شبِ برات'],
  [9, 1, 'First Fast of Ramadan', 'رمضان کا پہلا روزہ'],
  [9, 17, 'Youm-e-Badr', 'یومِ بدر'],
  [9, 27, 'Shab-e-Qadr (27th Night)', 'شبِ قدر (مشہور رات)'],
  [10, 1, 'Eid ul Fitr', 'عید الفطر'],
  [12, 9, 'Youm-e-Arafah', 'یومِ عرفہ'],
  [12, 10, 'Eid ul Adha', 'عید الاضحیٰ'],
];

const ummAlQuraFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

export function toHijri(date: Date, adjustmentDays: number): HijriDate {
  const shifted = new Date(date.getTime() + adjustmentDays * 86400000);
  const parts: Record<string, string> = {};
  ummAlQuraFormatter.formatToParts(shifted).forEach((p) => {
    parts[p.type] = p.value;
  });
  return {
    d: Number(parts.day) || 1,
    m: Number(parts.month) || 1,
    y: parseInt(parts.year || parts.relatedYear || '1448', 10),
  };
}

export function getHijriMonthName(monthIndex1Based: number, lang: Lang): string {
  const list = lang === 'ur' ? HIJRI_MONTHS_UR : HIJRI_MONTHS_EN;
  return list[monthIndex1Based - 1] || '';
}

export function hijriToGregorian(
  hijriYear: number,
  hijriMonth: number,
  hijriDay: number,
  adjustmentDays: number
): Date | null {
  if (hijriYear < 1300 || hijriYear > 1600 || hijriMonth < 1 || hijriMonth > 12 || hijriDay < 1 || hijriDay > 30) {
    return null;
  }
  // Approximate Gregorian timestamp from Umm al-Qura epoch (16 July 622 CE)
  const approxDays = Math.floor((hijriYear - 1) * 354.36667 + (hijriMonth - 1) * 29.530588 + hijriDay);
  const epochMs = Date.UTC(622, 6, 16);
  const approxDate = new Date(epochMs + approxDays * 86400000);

  // Scan +/- 10 days around estimate to find exact Umm al-Qura match with adjustmentDays
  for (let delta = -10; delta <= 10; delta++) {
    const candidate = new Date(
      approxDate.getUTCFullYear(),
      approxDate.getUTCMonth(),
      approxDate.getUTCDate() + delta,
      12,
      0,
      0
    );
    const h = toHijri(candidate, adjustmentDays);
    if (h.y === hijriYear && h.m === hijriMonth && h.d === hijriDay) {
      return candidate;
    }
  }
  return null;
}

export function getIslamicEvent(hijri: HijriDate, lang: Lang): string {
  const found = ISLAMIC_EVENTS.find(
    ([m, d]) => m === hijri.m && d === hijri.d
  );
  if (!found) return '';
  return lang === 'ur' ? found[3] : found[2];
}

export function getUpcomingEvents(adjustmentDays: number, lang: Lang) {
  const now = new Date();
  const list: {
    date: Date;
    title: string;
    hijri: HijriDate;
    daysLeft: number;
  }[] = [];

  for (let i = 0; i < 365; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const h = toHijri(d, adjustmentDays);
    const title = getIslamicEvent(h, lang);
    if (title) {
      list.push({ date: d, title, hijri: h, daysLeft: i });
    }
  }
  return list;
}
