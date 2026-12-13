import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Calendar, Moon, RotateCcw, Sparkles } from 'lucide-react';
import type { Lang } from '../types/islam01';
import {
  getHijriMonthName,
  getIslamicEvent,
  HIJRI_MONTHS_EN,
  HIJRI_MONTHS_UR,
  hijriToGregorian,
  toHijri,
} from '../utils/hijri';

interface HijriConverterProps {
  lang: Lang;
  hijriAdj: number;
  onChangeHijriAdj: (adj: number) => void;
  onOpenCalendar?: () => void;
}

function toInputDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const HijriConverter: React.FC<HijriConverterProps> = ({
  lang,
  hijriAdj,
  onChangeHijriAdj,
  onOpenCalendar,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayHijri = useMemo(() => toHijri(today, hijriAdj), [today, hijriAdj]);

  const [mode, setMode] = useState<'g2h' | 'h2g'>('g2h');
  const [gregInput, setGregInput] = useState<string>(() => toInputDateStr(today));

  const [hDay, setHDay] = useState<number>(() => todayHijri.d);
  const [hMonth, setHMonth] = useState<number>(() => todayHijri.m);
  const [hYear, setHYear] = useState<number>(() => todayHijri.y);

  const locale = lang === 'ur' ? 'ur-PK' : 'en-GB';

  // Gregorian -> Hijri conversion result
  const g2hDate = useMemo(() => {
    const [y, m, d] = gregInput.split('-').map(Number);
    if (!y || !m || !d) return today;
    return new Date(y, m - 1, d, 12, 0, 0);
  }, [gregInput, today]);

  const g2hResult = useMemo(() => toHijri(g2hDate, hijriAdj), [g2hDate, hijriAdj]);
  const g2hEvent = useMemo(() => getIslamicEvent(g2hResult, lang), [g2hResult, lang]);

  // Hijri -> Gregorian conversion result
  const h2gResult = useMemo(
    () => hijriToGregorian(hYear, hMonth, hDay, hijriAdj),
    [hYear, hMonth, hDay, hijriAdj]
  );
  const h2gEvent = useMemo(
    () => getIslamicEvent({ d: hDay, m: hMonth, y: hYear }, lang),
    [hDay, hMonth, hYear, lang]
  );

  const handleResetToday = () => {
    const now = new Date();
    const curHijri = toHijri(now, hijriAdj);
    setGregInput(toInputDateStr(now));
    setHDay(curHijri.d);
    setHMonth(curHijri.m);
    setHYear(curHijri.y);
  };

  const monthNames = lang === 'ur' ? HIJRI_MONTHS_UR : HIJRI_MONTHS_EN;

  const adjOptions: { val: number; labelUr: string; labelEn: string }[] = [
    { val: -2, labelUr: '−۲ دن', labelEn: '−2d' },
    { val: -1, labelUr: '−۱ دن', labelEn: '−1d' },
    { val: 0, labelUr: 'اصل (۰)', labelEn: '0d' },
    { val: 1, labelUr: '+۱ دن', labelEn: '+1d' },
    { val: 2, labelUr: '+۲ دن', labelEn: '+2d' },
  ];

  return (
    <section
      aria-label={lang === 'ur' ? 'ہجری تاریخ کنورٹر' : 'Hijri Date Converter'}
      className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-4 shadow-sm"
    >
      {/* Header row with current Islamic date & mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--bd)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[var(--tx)]">
              {lang === 'ur' ? 'ہجری تاریخ کنورٹر' : 'Hijri Date Converter'}
            </h3>
            <p className="text-xs text-[var(--mut)] tabular-nums truncate">
              {lang === 'ur' ? 'آج:' : 'Today:'} {todayHijri.d}{' '}
              {getHijriMonthName(todayHijri.m, lang)} {todayHijri.y}{' '}
              {lang === 'ur' ? 'ہجری' : 'AH'}
              {hijriAdj !== 0 && ` (${hijriAdj > 0 ? `+${hijriAdj}` : hijriAdj}d)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'g2h' ? 'h2g' : 'g2h'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px]"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--pri)]" />
            <span>
              {mode === 'g2h'
                ? lang === 'ur'
                  ? 'عیسوی ← ہجری'
                  : 'Gregorian → Hijri'
                : lang === 'ur'
                  ? 'ہجری ← عیسوی'
                  : 'Hijri → Gregorian'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleResetToday}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:text-[var(--tx)] hover:border-[var(--pri)]"
            aria-label={lang === 'ur' ? 'آج کی تاریخ' : 'Reset to today'}
            title={lang === 'ur' ? 'آج کی تاریخ' : 'Reset to today'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Converter Inputs + Live Result */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
        <div className="md:col-span-6 space-y-2">
          {mode === 'g2h' ? (
            <div>
              <label
                htmlFor="hijri-conv-greg"
                className="block text-xs font-semibold text-[var(--mut)] mb-1.5"
              >
                {lang === 'ur' ? 'عیسوی تاریخ منتخب کریں' : 'Select Gregorian date'}
              </label>
              <input
                id="hijri-conv-greg"
                type="date"
                value={gregInput}
                onChange={(e) => setGregInput(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold text-[var(--tx)] min-h-[44px]"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'ہجری تاریخ منتخب کریں' : 'Select Hijri date'}
              </span>
              <div className="grid grid-cols-3 gap-2">
                <select
                  aria-label={lang === 'ur' ? 'ہجری دن' : 'Hijri day'}
                  value={hDay}
                  onChange={(e) => setHDay(Number(e.target.value))}
                  className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-2 text-sm font-semibold text-[var(--tx)] min-h-[44px] tabular-nums"
                >
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={lang === 'ur' ? 'ہجری مہینہ' : 'Hijri month'}
                  value={hMonth}
                  onChange={(e) => setHMonth(Number(e.target.value))}
                  className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-2 text-xs font-semibold text-[var(--tx)] min-h-[44px]"
                >
                  {monthNames.map((name, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {name}
                    </option>
                  ))}
                </select>

                <input
                  aria-label={lang === 'ur' ? 'ہجری سال' : 'Hijri year'}
                  type="number"
                  min={1300}
                  max={1600}
                  value={hYear}
                  onChange={(e) => setHYear(Math.max(1300, Math.min(1600, Number(e.target.value) || 1448)))}
                  dir="ltr"
                  className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-2 text-sm font-semibold text-[var(--tx)] min-h-[44px] tabular-nums"
                />
              </div>
            </div>
          )}
        </div>

        {/* Converted Result Display */}
        <div className="md:col-span-6 rounded-2xl border border-[var(--bd)] bg-[color-mix(in_srgb,var(--pri)_10%,transparent)] p-3.5 flex flex-col justify-center">
          {mode === 'g2h' ? (
            <>
              <span className="text-[11px] font-semibold text-[var(--mut)]">
                {g2hDate.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <div className="font-display text-2xl font-bold text-[var(--pri)] mt-0.5 leading-snug">
                {g2hResult.d} {getHijriMonthName(g2hResult.m, lang)} {g2hResult.y}{' '}
                {lang === 'ur' ? 'ہجری' : 'AH'}
              </div>
              {g2hEvent && (
                <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--acc)]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{g2hEvent}</span>
                </div>
              )}
            </>
          ) : h2gResult ? (
            <>
              <span className="text-[11px] font-semibold text-[var(--mut)]">
                {hDay} {getHijriMonthName(hMonth, lang)} {hYear} {lang === 'ur' ? 'ہجری' : 'AH'}
              </span>
              <div className="text-lg sm:text-xl font-bold text-[var(--pri)] mt-0.5 leading-snug">
                {h2gResult.toLocaleDateString(locale, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </div>
              {h2gEvent && (
                <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--acc)]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{h2gEvent}</span>
                </div>
              )}
            </>
          ) : (
            <div className="text-xs font-medium text-[var(--mut)]">
              {lang === 'ur'
                ? 'اس ہجری مہینے میں ۲۹ دن ہیں — ۲۹ یا اس سے کم دن منتخب کریں۔'
                : 'This Hijri month has 29 days — select day 29 or earlier.'}
            </div>
          )}
        </div>
      </div>

      {/* Moon Sighting Manual Adjustment Controls */}
      <div className="pt-3 border-t border-[var(--bd)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Moon className="w-4 h-4 text-[var(--acc)] shrink-0" />
            <span className="text-xs font-semibold text-[var(--tx)] truncate">
              {lang === 'ur'
                ? 'رویتِ ہلال ایڈجسٹمنٹ (چاند کے مطابق)'
                : 'Moon sighting correction'}
            </span>
          </div>
          {onOpenCalendar && (
            <button
              type="button"
              onClick={onOpenCalendar}
              className="text-xs font-semibold text-[var(--pri)] hover:underline whitespace-nowrap shrink-0"
            >
              {lang === 'ur' ? 'مکمل کیلنڈر' : 'Full calendar'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-5 gap-1.5" dir="ltr">
          {adjOptions.map((opt) => {
            const active = hijriAdj === opt.val;
            return (
              <button
                key={opt.val}
                type="button"
                onClick={() => onChangeHijriAdj(opt.val)}
                className={`py-2 rounded-xl border text-xs font-semibold min-h-[40px] tabular-nums transition-colors ${
                  active
                    ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                    : 'border-[var(--bd)] text-[var(--tx)] hover:border-[var(--pri)]'
                }`}
              >
                {lang === 'ur' ? opt.labelUr : opt.labelEn}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
