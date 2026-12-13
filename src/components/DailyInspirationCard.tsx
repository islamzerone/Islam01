import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MoreVertical,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type { BookmarkDraft } from '../hooks/useBookmarks';
import type { DailyHadith, HadithItem, Lang } from '../types/islam01';
import { makeHadithBookmarkId, makeQuranBookmarkId } from '../utils/bookmarkQueue';
import { triggerHaptic } from '../utils/haptics';
import { localizeRef } from '../utils/localize';
import { copyToClipboard, shareArabicAndTranslation } from '../utils/share';

type InspirationKind = 'quran' | 'hadith';
type InspirationFilter = 'all' | 'quran' | 'hadith';

interface InspirationEntry {
  key: string;
  kind: InspirationKind;
  ar: string;
  ur: string;
  en: string;
  refEn: string;
  refUr: string;
  surah?: number;
  ayah?: number;
}

const DAILY_QURAN_VERSES: InspirationEntry[] = [
  {
    key: 'q-94-5-6',
    kind: 'quran',
    ar: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    ur: 'پس بے شک مشکل کے ساتھ آسانی ہے، یقیناً مشکل کے ساتھ آسانی ہے۔',
    en: 'For indeed, with hardship will be ease. Indeed, with hardship will be ease.',
    refEn: 'Surah Al-Inshirah 94:5-6',
    refUr: 'سورۃ الم نشرح 94:5-6',
    surah: 94,
    ayah: 5,
  },
  {
    key: 'q-13-28',
    kind: 'quran',
    ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    ur: 'خبردار! اللہ کے ذکر ہی سے دلوں کو اطمینان نصیب ہوتا ہے۔',
    en: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    refEn: 'Surah Ar-Rad 13:28',
    refUr: 'سورۃ الرعد 13:28',
    surah: 13,
    ayah: 28,
  },
  {
    key: 'q-2-286',
    kind: 'quran',
    ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    ur: 'اللہ کسی جان پر اس کی طاقت سے بڑھ کر بوجھ نہیں ڈالتا۔',
    en: 'Allah does not charge a soul except with that within its capacity.',
    refEn: 'Surah Al-Baqarah 2:286',
    refUr: 'سورۃ البقرہ 2:286',
    surah: 2,
    ayah: 286,
  },
  {
    key: 'q-2-152',
    kind: 'quran',
    ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    ur: 'پس تم مجھے یاد رکھو میں تمہیں یاد رکھوں گا، اور میرا شکر ادا کرو اور ناشکری نہ کرو۔',
    en: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    refEn: 'Surah Al-Baqarah 2:152',
    refUr: 'سورۃ البقرہ 2:152',
    surah: 2,
    ayah: 152,
  },
  {
    key: 'q-65-3',
    kind: 'quran',
    ar: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    ur: 'اور جو شخص اللہ پر بھروسا کرے تو اللہ اسے کافی ہے۔',
    en: 'And whoever relies upon Allah — then He is sufficient for him.',
    refEn: 'Surah At-Talaq 65:3',
    refUr: 'سورۃ الطلاق 65:3',
    surah: 65,
    ayah: 3,
  },
  {
    key: 'q-14-7',
    kind: 'quran',
    ar: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    ur: 'اگر تم شکر گزاری کرو گے تو میں تمہیں ضرور اور زیادہ عطا کروں گا۔',
    en: 'If you are grateful, I will surely increase you in favor.',
    refEn: 'Surah Ibrahim 14:7',
    refUr: 'سورۃ ابراہیم 14:7',
    surah: 14,
    ayah: 7,
  },
  {
    key: 'q-39-53',
    kind: 'quran',
    ar: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    ur: 'اللہ کی رحمت سے مایوس نہ ہو جاؤ، بے شک اللہ تمام گناہ بخش دیتا ہے۔',
    en: 'Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.',
    refEn: 'Surah Az-Zumar 39:53',
    refUr: 'سورۃ الزمر 39:53',
    surah: 39,
    ayah: 53,
  },
  {
    key: 'q-2-153',
    kind: 'quran',
    ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    ur: 'اے ایمان والو! صبر اور نماز کے ذریعے مدد طلب کرو، بے شک اللہ صبر کرنے والوں کے ساتھ ہے۔',
    en: 'O you who believe, seek help through patience and prayer. Indeed, Allah is with the patient.',
    refEn: 'Surah Al-Baqarah 2:153',
    refUr: 'سورۃ البقرہ 2:153',
    surah: 2,
    ayah: 153,
  },
  {
    key: 'q-40-60',
    kind: 'quran',
    ar: 'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ',
    ur: 'اور تمہارے رب نے فرمایا: مجھ سے دعا مانگو، میں تمہاری دعا قبول کروں گا۔',
    en: 'And your Lord says, "Call upon Me; I will respond to you."',
    refEn: 'Surah Ghafir 40:60',
    refUr: 'سورۃ المؤمن 40:60',
    surah: 40,
    ayah: 60,
  },
  {
    key: 'q-25-74',
    kind: 'quran',
    ar: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    ur: 'اے ہمارے رب! ہمیں ہماری بیویوں اور اولاد سے آنکھوں کی ٹھنڈک عطا فرما اور ہمیں پرہیزگاروں کا پیشوا بنا۔',
    en: 'Our Lord, grant us from among our spouses and offspring comfort to our eyes and make us an example for the righteous.',
    refEn: 'Surah Al-Furqan 25:74',
    refUr: 'سورۃ الفرقان 25:74',
    surah: 25,
    ayah: 74,
  },
  {
    key: 'q-29-69',
    kind: 'quran',
    ar: 'وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا',
    ur: 'اور جن لوگوں نے ہماری راہ میں کوشش کی ہم انہیں ضرور اپنے راستے دکھا دیں گے۔',
    en: 'And those who strive for Us — We will surely guide them to Our ways.',
    refEn: 'Surah Al-Ankabut 29:69',
    refUr: 'سورۃ العنکبوت 29:69',
    surah: 29,
    ayah: 69,
  },
  {
    key: 'q-20-114',
    kind: 'quran',
    ar: 'رَّبِّ زِدْنِي عِلْمًا',
    ur: 'اے میرے رب! میرے علم میں اضافہ فرما۔',
    en: 'My Lord, increase me in knowledge.',
    refEn: 'Surah Ta-Ha 20:114',
    refUr: 'سورۃ طٰہٰ 20:114',
    surah: 20,
    ayah: 114,
  },
];

const HADITH_EN_MAP: Record<string, string> = {
  'Sahih Bukhari 1, Sahih Muslim 1907':
    'Actions are judged by intentions, and every person will get the reward according to what they intended.',
  'Sahih Bukhari 13, Sahih Muslim 45':
    'None of you truly believes until he loves for his brother what he loves for himself.',
  'Sahih Bukhari 6018, Sahih Muslim 47':
    'Whoever believes in Allah and the Last Day should speak good or remain silent.',
  'Sahih Muslim 55': 'The religion is sincerity and sincere good counsel.',
  'Sahih Bukhari 5027':
    'The best among you are those who learn the Quran and teach it.',
  'Jami at-Tirmidhi 1956':
    'Your smiling in the face of your brother is charity for you.',
  'Sahih Bukhari 10, Sahih Muslim 40':
    'A Muslim is the one from whose tongue and hand other Muslims are safe.',
  'Sahih Muslim 1893':
    'Whoever guides someone to goodness will have a reward like one who did it.',
  'Sahih Bukhari 6116': 'Do not become angry.',
  'Jami at-Tirmidhi 1987':
    'Fear Allah wherever you are, follow a bad deed with a good deed to erase it, and treat people with good character.',
  'Sahih Muslim 2699':
    'Whoever treads a path in search of knowledge, Allah will make easy for him the path to Paradise.',
  'Sahih Bukhari 2989, Sahih Muslim 1009': 'A good word is charity.',
  'Sahih Muslim 2956':
    'This world is a prison for the believer and a paradise for the disbeliever.',
  'Sahih Bukhari 6021, Sahih Muslim 1005': 'Every act of goodness is charity.',
  'Sahih Muslim 223':
    'Cleanliness is half of faith, and Alhamdulillah fills the scale.',
  'Sahih Bukhari 3559, Sahih Muslim 2321':
    'The best among you are those who have the best manners and character.',
  'Sahih Bukhari 6013, Sahih Muslim 2318':
    'He who does not show mercy will not be shown mercy.',
  'Sahih Bukhari 69, Sahih Muslim 1734':
    'Make things easy and do not make them difficult; give glad tidings and do not drive people away.',
  'Jami at-Tirmidhi 2317':
    "Part of the perfection of one's Islam is leaving alone that which does not concern him.",
  'Jami at-Tirmidhi 3372, Sunan Abu Dawud 1479': 'Supplication (Dua) is the essence of worship.',
  'Sahih Bukhari 6464, Sahih Muslim 783':
    'The most beloved deeds to Allah are those that are most consistent, even if they are small.',
  'Sahih Bukhari 6114, Sahih Muslim 2609':
    'The strong person is not the one who overcomes others in wrestling, but the one who controls himself when angry.',
  'Sahih Muslim 408':
    'Whoever sends blessings upon me once, Allah will send blessings upon him tenfold.',
  'Sahih Bukhari 3461': 'Convey from me, even if it is only a single verse.',
  'Al-Muajam al-Awsat 5787':
    'The best of people are those who bring the most benefit to others.',
  'Sahih Muslim 2553': 'Righteousness is good character.',
  'Jami at-Tirmidhi 2501': 'Whoever keeps silent is saved.',
  'Sahih Bukhari 9, Sahih Muslim 35': 'Modesty is a branch of faith.',
  'Sahih Muslim 101': 'Whoever deceives us is not one of us.',
  'Sahih Muslim 2564':
    'Verily, Allah does not look at your appearance or your wealth, but rather He looks at your hearts and your deeds.',
};

interface DailyInspirationCardProps {
  lang: Lang;
  dayOfYear: number;
  dailyHadiths: DailyHadith[];
  allowQuran: boolean;
  allowHadith: boolean;
  onOpenSurahVerse?: (surahIdx: number, verseIdx: number) => void;
  onOpenHadithMenu: (item: HadithItem) => void;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (draft: BookmarkDraft) => void;
  onToast: (msg: string) => void;
}

export const DailyInspirationCard: React.FC<DailyInspirationCardProps> = ({
  lang,
  dayOfYear,
  dailyHadiths,
  allowQuran,
  allowHadith,
  onOpenSurahVerse,
  onOpenHadithMenu,
  isBookmarked,
  onToggleBookmark,
  onToast,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [filter, setFilter] = useState<InspirationFilter>('all');
  const [offset, setOffset] = useState(0);
  const [copied, setCopied] = useState(false);

  const hadithEntries: InspirationEntry[] = useMemo(
    () =>
      dailyHadiths.map((h, idx) => ({
        key: `h-${idx}-${h.s}`,
        kind: 'hadith',
        ar: h.ar,
        ur: h.ur,
        en: HADITH_EN_MAP[h.s] || h.ur,
        refEn: h.s,
        refUr: localizeRef(h.s, 'ur'),
      })),
    [dailyHadiths]
  );

  // Interleave Quranic verses & selected Hadiths cleanly so consecutive days alternate nicely
  const allEntries: InspirationEntry[] = useMemo(() => {
    const out: InspirationEntry[] = [];
    const verses = allowQuran ? DAILY_QURAN_VERSES : [];
    const hadiths = allowHadith ? hadithEntries : [];
    const maxLen = Math.max(verses.length, hadiths.length);
    for (let i = 0; i < maxLen; i++) {
      if (verses.length > 0) out.push(verses[i % verses.length]);
      if (hadiths.length > 0) out.push(hadiths[i % hadiths.length]);
    }
    return out;
  }, [allowQuran, allowHadith, hadithEntries]);

  const effectiveFilter: InspirationFilter =
    filter === 'quran' && !allowQuran
      ? 'hadith'
      : filter === 'hadith' && !allowHadith
        ? 'quran'
        : filter;

  const pool: InspirationEntry[] = useMemo(() => {
    if (effectiveFilter === 'quran') return allowQuran ? DAILY_QURAN_VERSES : [];
    if (effectiveFilter === 'hadith') return allowHadith ? hadithEntries : [];
    return allEntries;
  }, [effectiveFilter, allowQuran, allowHadith, hadithEntries, allEntries]);

  useEffect(() => {
    setOffset(0);
  }, [effectiveFilter]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (pool.length === 0) return null;

  const baseIdx = dayOfYear % pool.length;
  const activeIdx = ((baseIdx + offset) % pool.length + pool.length) % pool.length;
  const item = pool[activeIdx];
  const isTodayPick = offset === 0;

  const refText = lang === 'ur' ? item.refUr : item.refEn;
  const primaryTranslation = lang === 'ur' ? item.ur : item.en;
  const kindLabel =
    item.kind === 'quran'
      ? lang === 'ur'
        ? 'آیتِ قرآنی'
        : 'Quranic Verse'
      : lang === 'ur'
        ? 'منتخب حدیث'
        : 'Selected Hadith';

  const bookmarkId =
    item.kind === 'quran' && item.surah && item.ayah
      ? makeQuranBookmarkId(item.surah, item.ayah)
      : makeHadithBookmarkId('inspiration', '', item.ar);
  const bookmarked = isBookmarked(bookmarkId);

  const handleBookmark = () => {
    triggerHaptic('toggle');
    onToggleBookmark({
      id: bookmarkId,
      type: item.kind === 'quran' ? 'quran' : 'hadith',
      title: refText,
      arabic: item.ar,
      translation: primaryTranslation,
      reference: refText,
      surahNumber: item.kind === 'quran' ? item.surah || 1 : 0,
      ayahNumber: item.kind === 'quran' ? item.ayah || 1 : 0,
      bookId: item.kind === 'hadith' ? 'inspiration' : '',
      hadithNumber: '',
    });
  };

  const handleShare = () => {
    triggerHaptic('tap');
    void shareArabicAndTranslation({
      title: `${lang === 'ur' ? 'روزانہ کی روشنی' : 'Daily Inspiration'} — ${refText}`,
      arabic: item.ar,
      translation: primaryTranslation,
      reference: refText,
      lang,
      onToast,
    });
  };

  const handleCopy = async () => {
    triggerHaptic('tap');
    const appUrl = window.location.href.split('#')[0];
    const formatted = `${item.ar}\n\n${primaryTranslation}\n— ${refText}\n\nIslam01: ${appUrl}`;
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopied(true);
      onToast(lang === 'ur' ? 'کاپی ہو گیا — اب کہیں بھی شیئر کریں' : 'Copied to clipboard');
    }
  };

  const stepItem = (delta: -1 | 1) => {
    triggerHaptic('tap');
    setOffset((prev) => prev + delta);
  };

  return (
    <section
      aria-label={lang === 'ur' ? 'روزانہ کی روشنی' : 'Daily Inspiration'}
      className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-4"
    >
      {/* Header Row: Clean Unboxed Metadata + Interactive Source Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pri)]">
            <span>{lang === 'ur' ? 'روزانہ کی روشنی' : 'Daily Inspiration'}</span>
            <span aria-hidden="true" className="text-[var(--mut)]">
              ·
            </span>
            <span className="text-[var(--mut)] font-medium">{kindLabel}</span>
            {isTodayPick && (
              <>
                <span aria-hidden="true" className="text-[var(--mut)]">
                  ·
                </span>
                <span className="text-[var(--acc)] font-semibold">
                  {lang === 'ur' ? 'آج کا انتخاب' : "Today's Pick"}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Interactive Rounded Pill Filter Bar */}
        {allowQuran && allowHadith && (
          <div
            role="tablist"
            aria-label={lang === 'ur' ? 'مواد کی قسم' : 'Inspiration source'}
            className="pill-bar-track inline-flex items-center gap-0.5 p-1 shrink-0"
          >
            {(
              [
                { id: 'all', en: 'All', ur: 'سب' },
                { id: 'quran', en: 'Verse', ur: 'آیت' },
                { id: 'hadith', en: 'Hadith', ur: 'حدیث' },
              ] as const
            ).map((tab) => {
              const active = effectiveFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    triggerHaptic('tap');
                    setFilter(tab.id);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 min-h-[30px] ${
                    active
                      ? 'pill-bar-thumb'
                      : 'text-[var(--mut)] hover:text-[var(--tx)]'
                  }`}
                >
                  {lang === 'ur' ? tab.ur : tab.en}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Rotating Inspiration Body */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${effectiveFilter}-${item.key}`}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2.5"
        >
          <p
            className="font-arabic text-[var(--tx)] text-xl sm:text-2xl leading-[2.1] text-end"
            dir="rtl"
          >
            {item.ar}
          </p>

          <p
            className={
              lang === 'ur'
                ? 'font-urdu text-[var(--mut)] text-base leading-loose text-start'
                : 'text-sm sm:text-[15px] text-[var(--mut)] leading-relaxed'
            }
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
          >
            {primaryTranslation}
          </p>

          <div className="flex items-center justify-between gap-2 pt-0.5 text-xs font-medium text-[var(--acc)]">
            <span className="truncate">{refText}</span>
            <span className="tabular-nums text-[var(--mut)] shrink-0" dir="ltr">
              {activeIdx + 1} / {pool.length}
            </span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Footer Actions: Primary Share CTA + Copy + Bookmark + Prev/Next */}
      <div className="pt-3 border-t border-[var(--bd)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[var(--pri)] text-[var(--on)] text-xs font-bold whitespace-nowrap shrink-0 min-h-[44px] active:scale-[0.98] transition-transform duration-150"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>{lang === 'ur' ? 'شیئر کریں' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] whitespace-nowrap shrink-0 min-h-[44px] transition-colors"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[var(--pri)] shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-[var(--mut)] shrink-0" />
            )}
            <span>
              {copied
                ? lang === 'ur'
                  ? 'کاپی ہو گیا'
                  : 'Copied'
                : lang === 'ur'
                  ? 'کاپی'
                  : 'Copy'}
            </span>
          </button>

          {item.kind === 'quran' && item.surah && item.ayah && onOpenSurahVerse && (
            <button
              type="button"
              onClick={() => onOpenSurahVerse(item.surah! - 1, item.ayah! - 1)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] whitespace-nowrap shrink-0 min-h-[44px] transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[var(--pri)] shrink-0" />
              <span>{lang === 'ur' ? 'سورۃ پڑھیں' : 'Read Surah'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 ms-auto shrink-0">
          {!isTodayPick && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setOffset(0);
              }}
              aria-label={lang === 'ur' ? 'آج کے انتخاب پر واپس جائیں' : "Back to Today's Pick"}
              title={lang === 'ur' ? 'آج کا انتخاب' : "Today's Pick"}
              className="w-11 h-11 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--pri)] hover:border-[var(--pri)] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleBookmark}
            aria-pressed={bookmarked}
            aria-label={
              bookmarked
                ? lang === 'ur'
                  ? 'بک مارک ہٹائیں'
                  : 'Remove bookmark'
                : lang === 'ur'
                  ? 'محفوظ کریں'
                  : 'Bookmark inspiration'
            }
            className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
              bookmarked
                ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)] text-[var(--acc)]'
                : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--pri)] hover:border-[var(--pri)]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
          </button>

          {item.kind === 'hadith' && (
            <button
              type="button"
              onClick={() =>
                onOpenHadithMenu({
                  n: '',
                  ar: item.ar,
                  ur: item.ur,
                  lt: item.en,
                  g: '',
                  bk: '',
                  sec: '',
                  ref: refText,
                  url: '',
                })
              }
              aria-label={lang === 'ur' ? 'مزید اختیارات' : 'More options'}
              className="w-11 h-11 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--pri)] hover:border-[var(--pri)] transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => stepItem(-1)}
            aria-label={lang === 'ur' ? 'پچھلی روشنی' : 'Previous inspiration'}
            className="w-11 h-11 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] transition-colors"
          >
            {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => stepItem(1)}
            aria-label={lang === 'ur' ? 'اگلی روشنی' : 'Next inspiration'}
            className="w-11 h-11 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] transition-colors"
          >
            {lang === 'ur' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </section>
  );
};
