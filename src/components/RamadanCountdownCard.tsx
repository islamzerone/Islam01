import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  MoonStar,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import type { SehriIftarState } from '../hooks/usePrayerTimes';
import type { Lang } from '../types/islam01';
import { getHijriMonthName, toHijri } from '../utils/hijri';
import { triggerHaptic } from '../utils/haptics';
import { getStore, setStore } from '../utils/storage';

interface RamadanCountdownCardProps {
  lang: Lang;
  sehriIftar: SehriIftarState | null;
  locationLabel: string;
  hijriAdj: number;
  kidsVariant?: boolean;
  onOpenPrayer?: () => void;
  onToast?: (msg: string) => void;
}

const RAMADAN_DUAS = [
  {
    id: 'suhoor',
    titleUr: 'سحری / روزے کی نیت',
    titleEn: 'Suhoor / Intention of Fast',
    ar: 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ',
    ur: 'اور میں نے ماہِ رمضان کے کل کے روزے کی نیت کی۔',
    en: 'I intend to keep the fast for tomorrow in the month of Ramadan.',
  },
  {
    id: 'iftar',
    titleUr: 'افطار کی مسنون دعا',
    titleEn: 'Iftar Dua (Sunnah)',
    ar: 'اَللّٰهُمَّ إِنِّيْ لَكَ صُمْتُ وَبِكَ اٰمَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَعَلٰى رِزْقِكَ أَفْطَرْتُ',
    ur: 'اے اللہ! میں نے تیرے لیے روزہ رکھا، تجھ پر ایمان لایا، تجھ پر بھروسہ کیا اور تیرے دیے ہوئے رزق سے افطار کیا۔',
    en: 'O Allah, I fasted for You, believed in You, trusted in You, and with Your provision I break my fast.',
  },
  {
    id: 'iftar2',
    titleUr: 'افطار کے وقت کی ایک اور دعا (ابو داؤد)',
    titleEn: 'Iftar Supplication (Abu Dawud)',
    ar: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللّٰهُ',
    ur: 'پیاس بجھ گئی، رگیں تر ہو گئیں اور ان شاء اللہ اجر ثابت ہو گیا۔',
    en: 'The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills.',
  },
];

const KIDS_RAMADAN_DEEDS: { id: string; ur: string; en: string }[] = [
  { id: 'suhoor_wake', ur: 'سحری میں بیدار ہونا یا والدین کا ساتھ دینا', en: 'Wake up for Suhoor or help set the table' },
  { id: 'namaz_time', ur: 'پانچوں نمازیں وقت پر ادا کرنا', en: 'Pray all 5 daily prayers on time' },
  { id: 'qaida_quran', ur: 'نورانی قاعدہ یا قرآنِ پاک کی تلاوت', en: 'Read Noorani Qaida or recite the Quran' },
  { id: 'kind_words', ur: 'سب سے میٹھے اور اچھے اخلاق سے بات کرنا', en: 'Speak kindly and show good manners' },
  { id: 'share_iftar', ur: 'افطار میں کھجور یا پانی بانٹنے میں مدد کرنا', en: 'Help share dates and water at Iftar' },
  { id: 'iftar_dua', ur: 'افطار سے پہلے اللہ سے پیاری دعا مانگنا', en: 'Make heartfelt Dua right before Iftar' },
];

export const RamadanCountdownCard: React.FC<RamadanCountdownCardProps> = ({
  lang,
  sehriIftar,
  locationLabel,
  hijriAdj,
  kidsVariant = false,
  onOpenPrayer,
  onToast,
}) => {
  const [activeDuaTab, setActiveDuaTab] = useState<'suhoor' | 'iftar' | 'iftar2'>(
    sehriIftar?.targetKey === 'iftar' ? 'iftar' : 'suhoor'
  );
  const [deedsDone, setDeedsDone] = useState<string[]>(() => {
    try {
      const raw = getStore('kids_ramadan_deeds');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const hijriToday = useMemo(() => {
    const h = toHijri(new Date(), hijriAdj);
    return {
      fullUr: `${h.d} ${getHijriMonthName(h.m, 'ur')} ${h.y} ہجری`,
      fullEn: `${h.d} ${getHijriMonthName(h.m, 'en')} ${h.y} AH`,
    };
  }, [hijriAdj]);
  const selectedDua = RAMADAN_DUAS.find((d) => d.id === activeDuaTab) || RAMADAN_DUAS[0];

  const speakDua = (text: string) => {
    triggerHaptic('tap');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onToast?.(lang === 'ur' ? 'آڈیو دستیاب نہیں' : 'Speech audio not supported');
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ar-SA';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  };

  const toggleDeed = (id: string) => {
    triggerHaptic('toggle');
    setDeedsDone((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      setStore('kids_ramadan_deeds', JSON.stringify(next));
      return next;
    });
  };

  const phaseHeadline = !sehriIftar
    ? lang === 'ur'
      ? 'سحری اور افطار کے اوقات لوڈ ہو رہے ہیں...'
      : 'Loading Sehri & Iftar times...'
    : sehriIftar.phase === 'before_sehri'
      ? kidsVariant
        ? lang === 'ur'
          ? 'سحری کا بابرکت وقت! فجر سے پہلے کھانا اور دعا کر لیں۔'
          : 'Blessed Suhoor time! Eat well and make Dua before Fajr.'
        : lang === 'ur'
          ? 'سحری کا وقت جاری ہے · اختتامِ سحری سے قبل نیت فرما لیں'
          : 'Suhoor window active · Complete Suhoor before Fajr'
      : sehriIftar.phase === 'fasting'
        ? kidsVariant
          ? lang === 'ur'
            ? 'ماشاءاللہ! روزے کا پیارا دن · صبر، نماز اور نیکی کے ساتھ'
            : 'MashaAllah! Fasting day in progress with patience and good deeds'
          : lang === 'ur'
            ? 'روزہ جاری ہے · افطار کے بابرکت لمحات قریب آ رہے ہیں'
            : 'Fast in progress · Approaching blessed Iftar'
        : kidsVariant
          ? lang === 'ur'
            ? 'الحمد للہ! افطار ہو گئی — کل کی سحری کی تیاری کریں'
            : 'Alhamdulillah! Iftar done — preparing for tomorrow’s Suhoor'
          : lang === 'ur'
            ? 'افطار مکمل · کل کی سحری تک الٹی گنتی جاری ہے'
            : 'Iftar completed · Counting down to tomorrow’s Suhoor';

  return (
    <section
      aria-label={lang === 'ur' ? 'رمضان الٹی گنتی اور دعائیں' : 'Ramadan Countdown & Duas'}
      className="relative overflow-hidden rounded-[26px] border border-[var(--acc)]/55 shadow-lg p-5 sm:p-6 space-y-4 text-[#fff9ec]"
      style={{
        background:
          'linear-gradient(135deg, var(--g1) 0%, var(--pri) 52%, color-mix(in srgb, var(--acc) 45%, var(--g2)) 100%)',
      }}
    >
      {/* Decorative Crescent Motif */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 end-6 opacity-15 text-[#ffe6a3]"
      >
        <MoonStar className="w-36 h-36" />
      </div>

      {/* Header Row */}
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#ffe6a3]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {kidsVariant
                ? lang === 'ur'
                  ? 'رمضان المبارک · بچوں کا خصوصی کونا'
                  : 'Ramadan Mubarak · Kids Corner'
                : lang === 'ur'
                  ? 'رمضان المبارک · سحری و افطار ٹائمر'
                  : 'Ramadan Mubarak · Sehri & Iftar Timer'}
            </span>
          </div>
          <p className="text-sm text-white/90 font-medium">{phaseHeadline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#ffe6a3] font-semibold">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>{locationLabel}</span>
          </span>
          <span className="text-white/75">·</span>
          <span>
            {lang === 'ur' ? hijriToday.fullUr : hijriToday.fullEn}
          </span>
        </div>
      </div>

      {/* Main Live Countdown + Sehri & Iftar Times */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <div
          className={`lg:col-span-6 rounded-2xl border p-4 flex flex-col justify-between gap-2 backdrop-blur-md ${
            sehriIftar?.isUrgent
              ? 'border-[#ffe6a3] bg-[#ffe6a3]/18'
              : 'border-white/20 bg-black/20'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#ffe6a3]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>
                {sehriIftar
                  ? lang === 'ur'
                    ? sehriIftar.targetLabelUr
                    : sehriIftar.targetLabelEn
                  : lang === 'ur'
                    ? 'سحری / افطار'
                    : 'Sehri / Iftar'}
              </span>
            </span>
            {sehriIftar && (
              <span className="tabular-nums text-white/90">
                {sehriIftar.targetTime12}
              </span>
            )}
          </div>

          <div
            className="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums text-[#fff6dc]"
            dir="ltr"
          >
            {sehriIftar ? sehriIftar.countdown : '--:--:--'}
          </div>

          {sehriIftar?.phase === 'fasting' && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-white/85 tabular-nums">
                <span>{lang === 'ur' ? 'روزے کا سفر' : 'Fast progress'}</span>
                <span>{Math.round(sehriIftar.fastProgressPct)}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#ffe6a3] transition-all duration-500"
                  style={{ width: `${sehriIftar.fastProgressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/20 bg-black/20 p-4 flex flex-col justify-between gap-2 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-bold text-[#ffe6a3]">
              <Sunrise className="w-4 h-4 shrink-0" />
              <span>{lang === 'ur' ? 'ختمِ سحری (فجر)' : 'Sehri Ends (Fajr)'}</span>
            </div>
            <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-white" dir="ltr">
              {sehriIftar ? sehriIftar.sehriTime12 : '--:--'}
            </div>
            <div className="text-[11px] text-white/75 tabular-nums">
              {sehriIftar
                ? lang === 'ur'
                  ? `کل سحری: ${sehriIftar.tomorrowSehriTime12}`
                  : `Tomorrow: ${sehriIftar.tomorrowSehriTime12}`
                : '—'}
            </div>
          </div>

          <div className="rounded-2xl border border-white/20 bg-black/20 p-4 flex flex-col justify-between gap-2 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-bold text-[#ffe6a3]">
              <Sunset className="w-4 h-4 shrink-0" />
              <span>{lang === 'ur' ? 'وقتِ افطار (مغرب)' : 'Iftar Time (Maghrib)'}</span>
            </div>
            <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-white" dir="ltr">
              {sehriIftar ? sehriIftar.iftarTime12 : '--:--'}
            </div>
            {onOpenPrayer ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  onOpenPrayer();
                }}
                className="text-start text-[11px] font-semibold text-[#ffe6a3] hover:underline"
              >
                {lang === 'ur' ? 'مکمل نماز و الارم دیکھیں' : 'View full prayer & alarms'}
              </button>
            ) : (
              <div className="text-[11px] text-white/75">
                {lang === 'ur' ? 'اذانِ مغرب کے ساتھ افطار' : 'Break fast at Maghrib'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Suhoor & Iftar Duas */}
      <div className="relative rounded-2xl border border-white/20 bg-black/20 p-4 space-y-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {RAMADAN_DUAS.map((d) => {
              const active = d.id === activeDuaTab;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setActiveDuaTab(d.id as 'suhoor' | 'iftar' | 'iftar2');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors min-h-[36px] ${
                    active
                      ? 'bg-[#ffe6a3] text-[#1f1606]'
                      : 'border border-white/25 text-white/90 hover:bg-white/10'
                  }`}
                >
                  {lang === 'ur' ? d.titleUr : d.titleEn}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => speakDua(selectedDua.ar)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/25 text-xs font-semibold text-[#ffe6a3] hover:bg-white/10 min-h-[36px]"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? 'سنیں' : 'Listen'}</span>
          </button>
        </div>

        <div className="font-arabic text-xl sm:text-2xl text-white text-center leading-loose" dir="rtl">
          {selectedDua.ar}
        </div>
        <p className={`text-xs sm:text-sm text-white/90 text-center ${lang === 'ur' ? 'font-urdu' : ''}`}>
          {lang === 'ur' ? selectedDua.ur : selectedDua.en}
        </p>
      </div>

      {/* Kids Mode Ramadan Good-Deeds Checklist */}
      {kidsVariant && (
        <div className="relative rounded-2xl border border-white/20 bg-black/20 p-4 space-y-3 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#ffe6a3]">
              <Sun className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ur'
                  ? 'بچوں کے رمضان کے نیک کام'
                  : 'Kids Ramadan Good-Deeds Checklist'}
              </span>
            </div>
            <span className="text-xs font-bold text-white tabular-nums">
              {deedsDone.length} / {KIDS_RAMADAN_DEEDS.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KIDS_RAMADAN_DEEDS.map((deed) => {
              const checked = deedsDone.includes(deed.id);
              return (
                <button
                  key={deed.id}
                  type="button"
                  onClick={() => toggleDeed(deed.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-start transition-all min-h-[44px] ${
                    checked
                      ? 'border-[#ffe6a3] bg-[#ffe6a3]/18 text-white'
                      : 'border-white/20 bg-white/5 text-white/85 hover:bg-white/10'
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="w-4 h-4 text-[#ffe6a3] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-white/60 shrink-0" />
                  )}
                  <span className="text-xs font-semibold leading-snug">
                    {lang === 'ur' ? deed.ur : deed.en}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
