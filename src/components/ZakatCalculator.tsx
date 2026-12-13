import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Coins,
  Copy,
  FileDown,
  FileText,
  Info,
  RotateCcw,
  Scale,
} from 'lucide-react';
import type { Lang } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import { getStore, setStore } from '../utils/storage';
import {
  exportZakatPdfFile,
  exportZakatTextFile,
  type ZakatExportPayload,
} from '../utils/zakatExport';

type CurrencyCode = 'PKR' | 'USD' | 'SAR' | 'AED' | 'GBP' | 'INR' | 'EUR';
type NisabBasis = 'silver' | 'gold' | 'custom';
type MetalUnit = 'value' | 'grams' | 'tola';

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS = 612.36;
const GRAMS_PER_TOLA = 11.6638;

interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  labelEn: string;
  labelUr: string;
  defaultGoldPerGram: number;
  defaultSilverPerGram: number;
}

const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  PKR: {
    code: 'PKR',
    symbol: 'Rs',
    labelEn: 'PKR (Pakistani Rupee)',
    labelUr: 'PKR (پاکستانی روپیہ)',
    defaultGoldPerGram: 24500,
    defaultSilverPerGram: 290,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    labelEn: 'USD (US Dollar)',
    labelUr: 'USD (امریکی ڈالر)',
    defaultGoldPerGram: 85,
    defaultSilverPerGram: 1.05,
  },
  SAR: {
    code: 'SAR',
    symbol: 'SAR',
    labelEn: 'SAR (Saudi Riyal)',
    labelUr: 'SAR (سعودی ریال)',
    defaultGoldPerGram: 320,
    defaultSilverPerGram: 3.9,
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    labelEn: 'AED (UAE Dirham)',
    labelUr: 'AED (اماراتی درہم)',
    defaultGoldPerGram: 312,
    defaultSilverPerGram: 3.85,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    labelEn: 'GBP (British Pound)',
    labelUr: 'GBP (برطانوی پاؤنڈ)',
    defaultGoldPerGram: 67,
    defaultSilverPerGram: 0.82,
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    labelEn: 'INR (Indian Rupee)',
    labelUr: 'INR (بھارتی روپیہ)',
    defaultGoldPerGram: 7600,
    defaultSilverPerGram: 92,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    labelEn: 'EUR (Euro)',
    labelUr: 'EUR (یورو)',
    defaultGoldPerGram: 78,
    defaultSilverPerGram: 0.96,
  },
};

interface StoredZakatPrefs {
  currency: CurrencyCode;
  nisabBasis: NisabBasis;
  goldRate: string;
  silverRate: string;
  customNisab: string;
  goldUnit: MetalUnit;
  goldInput: string;
  silverUnit: MetalUnit;
  silverInput: string;
  cash: string;
  investments: string;
  liabilities: string;
}

function loadSavedPrefs(): StoredZakatPrefs {
  const fallback: StoredZakatPrefs = {
    currency: 'PKR',
    nisabBasis: 'silver',
    goldRate: String(CURRENCIES.PKR.defaultGoldPerGram),
    silverRate: String(CURRENCIES.PKR.defaultSilverPerGram),
    customNisab: '',
    goldUnit: 'grams',
    goldInput: '',
    silverUnit: 'grams',
    silverInput: '',
    cash: '',
    investments: '',
    liabilities: '',
  };
  try {
    const raw = getStore('zakat_prefs_v1');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredZakatPrefs>;
    const currency: CurrencyCode =
      parsed.currency && parsed.currency in CURRENCIES ? parsed.currency : 'PKR';
    const nisabBasis: NisabBasis =
      parsed.nisabBasis === 'gold' || parsed.nisabBasis === 'custom'
        ? parsed.nisabBasis
        : 'silver';
    const validUnit = (u: unknown): MetalUnit =>
      u === 'value' || u === 'tola' ? u : 'grams';
    return {
      currency,
      nisabBasis,
      goldRate:
        typeof parsed.goldRate === 'string' && parsed.goldRate !== ''
          ? parsed.goldRate
          : String(CURRENCIES[currency].defaultGoldPerGram),
      silverRate:
        typeof parsed.silverRate === 'string' && parsed.silverRate !== ''
          ? parsed.silverRate
          : String(CURRENCIES[currency].defaultSilverPerGram),
      customNisab: typeof parsed.customNisab === 'string' ? parsed.customNisab : '',
      goldUnit: validUnit(parsed.goldUnit),
      goldInput: typeof parsed.goldInput === 'string' ? parsed.goldInput : '',
      silverUnit: validUnit(parsed.silverUnit),
      silverInput: typeof parsed.silverInput === 'string' ? parsed.silverInput : '',
      cash: typeof parsed.cash === 'string' ? parsed.cash : '',
      investments: typeof parsed.investments === 'string' ? parsed.investments : '',
      liabilities: typeof parsed.liabilities === 'string' ? parsed.liabilities : '',
    };
  } catch {
    return fallback;
  }
}

function toNonNegativeNum(raw: string): number {
  const n = parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

interface ZakatCalculatorProps {
  lang: Lang;
  onToast?: (msg: string) => void;
}

export const ZakatCalculator: React.FC<ZakatCalculatorProps> = ({ lang, onToast }) => {
  const [state, setState] = useState<StoredZakatPrefs>(() => loadSavedPrefs());
  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const patchState = (patch: Partial<StoredZakatPrefs>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      setStore('zakat_prefs_v1', JSON.stringify(next));
      return next;
    });
  };

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    triggerHaptic('tap');
    const meta = CURRENCIES[nextCurrency];
    patchState({
      currency: nextCurrency,
      goldRate: String(meta.defaultGoldPerGram),
      silverRate: String(meta.defaultSilverPerGram),
    });
  };

  const handleReset = () => {
    triggerHaptic('reset');
    const meta = CURRENCIES[state.currency];
    patchState({
      goldRate: String(meta.defaultGoldPerGram),
      silverRate: String(meta.defaultSilverPerGram),
      customNisab: '',
      goldInput: '',
      silverInput: '',
      cash: '',
      investments: '',
      liabilities: '',
    });
  };

  const currencyMeta = CURRENCIES[state.currency];

  const formatMoney = (amount: number) => {
    const rounded = amount >= 100 ? Math.round(amount) : Math.round(amount * 100) / 100;
    return `${currencyMeta.symbol} ${rounded.toLocaleString('en-US', {
      maximumFractionDigits: rounded >= 100 ? 0 : 2,
    })}`;
  };

  const calc = useMemo(() => {
    const goldRatePerGram = toNonNegativeNum(state.goldRate);
    const silverRatePerGram = toNonNegativeNum(state.silverRate);

    const goldNisabValue = GOLD_NISAB_GRAMS * goldRatePerGram;
    const silverNisabValue = SILVER_NISAB_GRAMS * silverRatePerGram;
    const customNisabValue = toNonNegativeNum(state.customNisab);

    const nisabThreshold =
      state.nisabBasis === 'gold'
        ? goldNisabValue
        : state.nisabBasis === 'custom'
          ? customNisabValue
          : silverNisabValue;

    const rawGold = toNonNegativeNum(state.goldInput);
    const goldValue =
      state.goldUnit === 'value'
        ? rawGold
        : state.goldUnit === 'tola'
          ? rawGold * GRAMS_PER_TOLA * goldRatePerGram
          : rawGold * goldRatePerGram;

    const rawSilver = toNonNegativeNum(state.silverInput);
    const silverValue =
      state.silverUnit === 'value'
        ? rawSilver
        : state.silverUnit === 'tola'
          ? rawSilver * GRAMS_PER_TOLA * silverRatePerGram
          : rawSilver * silverRatePerGram;

    const cashValue = toNonNegativeNum(state.cash);
    const investmentsValue = toNonNegativeNum(state.investments);
    const liabilitiesValue = toNonNegativeNum(state.liabilities);

    const totalAssets = goldValue + silverValue + cashValue + investmentsValue;
    const netWealth = Math.max(0, totalAssets - liabilitiesValue);
    const meetsNisab = nisabThreshold > 0 ? netWealth >= nisabThreshold : netWealth > 0;
    const zakatPayable = meetsNisab ? netWealth * 0.025 : 0;
    const progressPct =
      nisabThreshold > 0 ? Math.min(100, Math.round((netWealth / nisabThreshold) * 100)) : 0;

    return {
      goldRatePerGram,
      silverRatePerGram,
      goldNisabValue,
      silverNisabValue,
      nisabThreshold,
      goldValue,
      silverValue,
      cashValue,
      investmentsValue,
      liabilitiesValue,
      totalAssets,
      netWealth,
      meetsNisab,
      zakatPayable,
      progressPct,
    };
  }, [state]);

  const handleCopySummary = async () => {
    triggerHaptic('tap');
    const summaryText =
      lang === 'ur'
        ? [
            'زکوٰۃ کیلکولیٹر خلاصہ (Islam01)',
            `کل اثاثے: ${formatMoney(calc.totalAssets)}`,
            `واجب الادا قرض منہا: ${formatMoney(calc.liabilitiesValue)}`,
            `خالص قابلِ زکوٰۃ مال: ${formatMoney(calc.netWealth)}`,
            `نصاب کی حد: ${formatMoney(calc.nisabThreshold)}`,
            `واجب الادا زکوٰۃ (2.5%): ${formatMoney(calc.zakatPayable)}`,
          ].join('\n')
        : [
            'Zakat Summary (Islam01)',
            `Total Assets: ${formatMoney(calc.totalAssets)}`,
            `Deductible Liabilities: ${formatMoney(calc.liabilitiesValue)}`,
            `Net Zakatable Wealth: ${formatMoney(calc.netWealth)}`,
            `Nisab Threshold: ${formatMoney(calc.nisabThreshold)}`,
            `Zakat Due (2.5%): ${formatMoney(calc.zakatPayable)}`,
          ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      onToast?.(lang === 'ur' ? 'زکوٰۃ خلاصہ کاپی ہو گیا' : 'Zakat summary copied');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const buildExportPayload = (): ZakatExportPayload => ({
    lang,
    currencyCode: currencyMeta.code,
    currencySymbol: currencyMeta.symbol,
    nisabBasis: state.nisabBasis,
    goldRatePerGram: calc.goldRatePerGram,
    silverRatePerGram: calc.silverRatePerGram,
    goldInputQty: toNonNegativeNum(state.goldInput),
    goldUnit: state.goldUnit,
    goldValue: calc.goldValue,
    silverInputQty: toNonNegativeNum(state.silverInput),
    silverUnit: state.silverUnit,
    silverValue: calc.silverValue,
    cashValue: calc.cashValue,
    investmentsValue: calc.investmentsValue,
    liabilitiesValue: calc.liabilitiesValue,
    totalAssets: calc.totalAssets,
    netWealth: calc.netWealth,
    nisabThreshold: calc.nisabThreshold,
    meetsNisab: calc.meetsNisab,
    zakatPayable: calc.zakatPayable,
  });

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    triggerHaptic('tap');
    setExportingPdf(true);
    try {
      await exportZakatPdfFile(buildExportPayload());
      onToast?.(
        lang === 'ur'
          ? 'Islam01 زکوٰۃ PDF رپورٹ ڈاؤن لوڈ ہو گئی'
          : 'Islam01 Zakat PDF report downloaded'
      );
    } catch {
      onToast?.(
        lang === 'ur'
          ? 'PDF تیار کرنے میں مسئلہ پیش آیا'
          : 'Could not generate PDF report'
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportText = () => {
    triggerHaptic('tap');
    exportZakatTextFile(buildExportPayload());
    onToast?.(
      lang === 'ur'
        ? 'زکوٰۃ ٹیکسٹ فائل ڈاؤن لوڈ ہو گئی'
        : 'Zakat text record downloaded'
    );
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* Header & Result Summary Card */}
      <section className="rounded-2xl border border-[var(--pri)]/25 bg-[var(--card)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[color-mix(in_srgb,var(--pri)_13%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              <Calculator className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--tx)]">
                {lang === 'ur' ? 'زکوٰۃ کیلکولیٹر' : 'Zakat Calculator'}
              </h2>
              <p className="text-xs text-[var(--mut)] mt-0.5">
                {lang === 'ur'
                  ? 'نصاب کی موجودہ قیمت کے مطابق سونے، نقد رقم اور سرمایہ کاری پر ۲.۵٪ زکوٰۃ حساب کریں'
                  : 'Calculate 2.5% annual Zakat on gold, cash & investments against Nisab'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px] shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? 'ری سیٹ' : 'Reset'}</span>
          </button>
        </div>

        {/* Live Zakat Output Display */}
        <div
          className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-4 sm:p-5 space-y-3"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--mut)]">
              {lang === 'ur' ? 'واجب الادا زکوٰۃ (2.5%)' : 'Annual Zakat Payable (2.5%)'}
            </span>
            <span
              className={`text-xs font-bold ${
                calc.netWealth === 0
                  ? 'text-[var(--mut)]'
                  : calc.meetsNisab
                    ? 'text-[var(--pri)]'
                    : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {calc.netWealth === 0
                ? lang === 'ur'
                  ? 'اثاثوں کی تفصیل درج کریں'
                  : 'Enter assets below'
                : calc.meetsNisab
                  ? lang === 'ur'
                    ? 'صاحبِ نصاب · زکوٰۃ فرض ہے'
                    : 'Meets Nisab · Zakat due'
                  : lang === 'ur'
                    ? 'نصاب سے کم · زکوٰۃ فرض نہیں'
                    : 'Below Nisab · No Zakat due'}
            </span>
          </div>

          <div
            dir="ltr"
            className={`font-display text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight ${
              calc.meetsNisab && calc.zakatPayable > 0
                ? 'text-[var(--pri)]'
                : 'text-[var(--tx)]'
            }`}
          >
            {formatMoney(calc.zakatPayable)}
          </div>

          {/* Nisab Progress Meter */}
          <div className="space-y-1.5">
            <div className="h-2 rounded-full bg-[var(--card)] border border-[var(--bd)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${calc.progressPct}%`,
                  background: calc.meetsNisab
                    ? 'linear-gradient(90deg, var(--pri), var(--acc))'
                    : 'var(--mut)',
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--mut)] tabular-nums">
              <span>
                {lang === 'ur' ? 'خالص مال:' : 'Net Wealth:'}{' '}
                <strong className="text-[var(--tx)]">{formatMoney(calc.netWealth)}</strong>
              </span>
              <span>
                {lang === 'ur' ? 'نصاب حد:' : 'Nisab:'}{' '}
                <strong className="text-[var(--tx)]">{formatMoney(calc.nisabThreshold)}</strong>
              </span>
            </div>
          </div>

          {calc.totalAssets > 0 && (
            <div className="pt-2 border-t border-[var(--bd)] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--mut)] tabular-nums">
              <span>
                {lang === 'ur' ? 'کل اثاثے:' : 'Assets:'} {formatMoney(calc.totalAssets)}
              </span>
              {calc.liabilitiesValue > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lang === 'ur' ? 'قرض منہا:' : 'Debts:'} −{formatMoney(calc.liabilitiesValue)}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Export Financial Record & Copy Actions */}
          <div className="pt-2.5 border-t border-[var(--bd)] flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleExportPdf}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold hover:opacity-95 active:scale-[0.98] transition-all min-h-[40px] disabled:opacity-60"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span>
                {exportingPdf
                  ? lang === 'ur'
                    ? 'PDF تیار ہو رہی ہے...'
                    : 'Generating PDF...'
                  : lang === 'ur'
                    ? 'PDF خلاصہ ڈاؤن لوڈ'
                    : 'Export PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportText}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] active:scale-[0.98] transition-all min-h-[40px]"
            >
              <FileText className="w-4 h-4 text-[var(--pri)] shrink-0" />
              <span>{lang === 'ur' ? 'ٹیکسٹ فائل (.txt)' : 'Export Text'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] active:scale-[0.98] transition-all min-h-[40px]"
            >
              {copied ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--pri)] shrink-0" />
              ) : (
                <Copy className="w-4 h-4 text-[var(--pri)] shrink-0" />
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
          </div>
        </div>
      </section>

      {/* Step 1: Currency & Nisab Standard */}
      <section className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[var(--tx)]">
              {lang === 'ur' ? '۱۔ کرنسی اور نصاب کی قیمت' : '1. Currency & Nisab Threshold'}
            </h3>
            <p className="text-[11px] text-[var(--mut)]">
              {lang === 'ur'
                ? 'چاندی (612.36g) یا سونے (87.48g) کے موجودہ نرخ درج یا تبدیل کریں'
                : 'Select your currency and adjust today’s local Gold / Silver rate per gram'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="zakat-currency"
              className="block text-xs font-semibold text-[var(--mut)] mb-1"
            >
              {lang === 'ur' ? 'کرنسی منتخب کریں' : 'Currency'}
            </label>
            <select
              id="zakat-currency"
              value={state.currency}
              onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm font-semibold text-[var(--tx)] min-h-[44px]"
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {lang === 'ur' ? CURRENCIES[code].labelUr : CURRENCIES[code].labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[var(--mut)] mb-1">
              {lang === 'ur' ? 'معیارِ نصاب' : 'Nisab Standard'}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-[var(--bd)] bg-[var(--bg)] min-h-[44px]">
              {(
                [
                  { id: 'silver', ur: 'چاندی', en: 'Silver' },
                  { id: 'gold', ur: 'سونا', en: 'Gold' },
                  { id: 'custom', ur: 'کسٹم', en: 'Custom' },
                ] as const
              ).map((opt) => {
                const active = state.nisabBasis === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      patchState({ nisabBasis: opt.id });
                    }}
                    className={`rounded-lg text-xs font-bold transition-colors min-h-[34px] ${
                      active
                        ? 'bg-[var(--pri)] text-[var(--on)] shadow-sm'
                        : 'text-[var(--mut)] hover:text-[var(--tx)]'
                    }`}
                  >
                    {lang === 'ur' ? opt.ur : opt.en}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {state.nisabBasis === 'custom' ? (
          <div>
            <label
              htmlFor="zakat-custom-nisab"
              className="block text-xs font-semibold text-[var(--mut)] mb-1"
            >
              {lang === 'ur'
                ? `کسٹم نصاب رقم (${currencyMeta.symbol})`
                : `Custom Nisab Amount (${currencyMeta.symbol})`}
            </label>
            <input
              id="zakat-custom-nisab"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              placeholder="0"
              value={state.customNisab}
              onChange={(e) => patchState({ customNisab: e.target.value })}
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="zakat-gold-rate"
                className="block text-xs font-semibold text-[var(--mut)] mb-1"
              >
                {lang === 'ur'
                  ? `سونے کی قیمت فی گرام (${currencyMeta.symbol})`
                  : `Gold Rate / gram (${currencyMeta.symbol})`}
              </label>
              <input
                id="zakat-gold-rate"
                type="number"
                min="0"
                step="any"
                dir="ltr"
                value={state.goldRate}
                onChange={(e) => patchState({ goldRate: e.target.value })}
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
              />
              <div className="text-[11px] text-[var(--mut)] mt-1 tabular-nums">
                {lang === 'ur'
                  ? `سونے کا نصاب (87.48g): ${formatMoney(calc.goldNisabValue)}`
                  : `Gold Nisab (87.48g): ${formatMoney(calc.goldNisabValue)}`}
              </div>
            </div>

            <div>
              <label
                htmlFor="zakat-silver-rate"
                className="block text-xs font-semibold text-[var(--mut)] mb-1"
              >
                {lang === 'ur'
                  ? `چاندی کی قیمت فی گرام (${currencyMeta.symbol})`
                  : `Silver Rate / gram (${currencyMeta.symbol})`}
              </label>
              <input
                id="zakat-silver-rate"
                type="number"
                min="0"
                step="any"
                dir="ltr"
                value={state.silverRate}
                onChange={(e) => patchState({ silverRate: e.target.value })}
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
              />
              <div className="text-[11px] text-[var(--mut)] mt-1 tabular-nums">
                {lang === 'ur'
                  ? `چاندی کا نصاب (612.36g): ${formatMoney(calc.silverNisabValue)}`
                  : `Silver Nisab (612.36g): ${formatMoney(calc.silverNisabValue)}`}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Step 2: Zakatable Assets Form */}
      <section className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
            <Coins className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[var(--tx)]">
              {lang === 'ur' ? '۲۔ اپنے اثاثے درج کریں' : '2. Enter Your Assets'}
            </h3>
            <p className="text-[11px] text-[var(--mut)]">
              {lang === 'ur'
                ? 'سونا، چاندی، نقد رقم اور کاروباری / سرمایہ کاری اثاثے شامل کریں'
                : 'Include gold, silver, cash balances, and eligible investments'}
            </p>
          </div>
        </div>

        {/* Gold Input with Unit Selector */}
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="zakat-gold-input" className="text-xs sm:text-sm font-bold text-[var(--tx)]">
              {lang === 'ur' ? 'سونا (Gold)' : 'Gold Holdings'}
            </label>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--bd)] bg-[var(--card)]">
              {(
                [
                  { id: 'grams', ur: 'گرام', en: 'Grams' },
                  { id: 'tola', ur: 'تولہ', en: 'Tola' },
                  { id: 'value', ur: 'قیمت', en: 'Value' },
                ] as const
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    patchState({ goldUnit: u.id });
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors min-h-[28px] ${
                    state.goldUnit === u.id
                      ? 'bg-[var(--pri)] text-[var(--on)]'
                      : 'text-[var(--mut)] hover:text-[var(--tx)]'
                  }`}
                >
                  {lang === 'ur' ? u.ur : u.en}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="zakat-gold-input"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              placeholder="0"
              value={state.goldInput}
              onChange={(e) => patchState({ goldInput: e.target.value })}
              className="flex-1 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
            />
            <span className="text-xs font-bold text-[var(--mut)] shrink-0 min-w-[76px] text-end tabular-nums" dir="ltr">
              {formatMoney(calc.goldValue)}
            </span>
          </div>
        </div>

        {/* Silver Input with Unit Selector */}
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="zakat-silver-input" className="text-xs sm:text-sm font-bold text-[var(--tx)]">
              {lang === 'ur' ? 'چاندی (Silver)' : 'Silver Holdings'}
            </label>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--bd)] bg-[var(--card)]">
              {(
                [
                  { id: 'grams', ur: 'گرام', en: 'Grams' },
                  { id: 'tola', ur: 'تولہ', en: 'Tola' },
                  { id: 'value', ur: 'قیمت', en: 'Value' },
                ] as const
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    patchState({ silverUnit: u.id });
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors min-h-[28px] ${
                    state.silverUnit === u.id
                      ? 'bg-[var(--pri)] text-[var(--on)]'
                      : 'text-[var(--mut)] hover:text-[var(--tx)]'
                  }`}
                >
                  {lang === 'ur' ? u.ur : u.en}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="zakat-silver-input"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              placeholder="0"
              value={state.silverInput}
              onChange={(e) => patchState({ silverInput: e.target.value })}
              className="flex-1 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
            />
            <span className="text-xs font-bold text-[var(--mut)] shrink-0 min-w-[76px] text-end tabular-nums" dir="ltr">
              {formatMoney(calc.silverValue)}
            </span>
          </div>
        </div>

        {/* Cash, Investments, Liabilities */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="zakat-cash"
              className="block text-xs font-bold text-[var(--tx)] mb-1"
            >
              {lang === 'ur'
                ? `نقد رقم اور بینک بیلنس (${currencyMeta.symbol})`
                : `Cash & Bank Balances (${currencyMeta.symbol})`}
            </label>
            <input
              id="zakat-cash"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              placeholder="0"
              value={state.cash}
              onChange={(e) => patchState({ cash: e.target.value })}
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
            />
            <p className="text-[11px] text-[var(--mut)] mt-1">
              {lang === 'ur'
                ? 'گھر میں نقدی، سیونگ / کرنٹ اکاؤنٹس، اور ڈیجیٹل والٹس'
                : 'Cash at home, bank accounts, and digital wallets'}
            </p>
          </div>

          <div>
            <label
              htmlFor="zakat-investments"
              className="block text-xs font-bold text-[var(--tx)] mb-1"
            >
              {lang === 'ur'
                ? `سرمایہ کاری اور تجارتی مال (${currencyMeta.symbol})`
                : `Investments & Business Stock (${currencyMeta.symbol})`}
            </label>
            <input
              id="zakat-investments"
              type="number"
              min="0"
              step="any"
              dir="ltr"
              placeholder="0"
              value={state.investments}
              onChange={(e) => patchState({ investments: e.target.value })}
              className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
            />
            <p className="text-[11px] text-[var(--mut)] mt-1">
              {lang === 'ur'
                ? 'شیئرز، میوچل فنڈز، تجارتی سامان، اور وصول ہونے والی رقم'
                : 'Shares, funds, trade inventory, and recoverable receivables'}
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="zakat-liabilities"
            className="block text-xs font-bold text-[var(--tx)] mb-1"
          >
            {lang === 'ur'
              ? `واجب الادا قرض / اخراجات منہا کریں (${currencyMeta.symbol})`
              : `Short-Term Debts / Liabilities to Deduct (${currencyMeta.symbol})`}
          </label>
          <input
            id="zakat-liabilities"
            type="number"
            min="0"
            step="any"
            dir="ltr"
            placeholder="0"
            value={state.liabilities}
            onChange={(e) => patchState({ liabilities: e.target.value })}
            className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm font-semibold tabular-nums text-[var(--tx)] min-h-[44px]"
          />
          <p className="text-[11px] text-[var(--mut)] mt-1">
            {lang === 'ur'
              ? 'فوری واجب الادا قرض، بل یا ٹیکس جو کل اثاثوں سے منہا کیے جاتے ہیں'
              : 'Immediate loans, due bills, or taxes deductible before calculating Zakat'}
          </p>
        </div>
      </section>

      {/* Brief Fiqh Reminder */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3 text-xs text-[var(--mut)] leading-relaxed">
        <Info className="w-4 h-4 text-[var(--pri)] shrink-0 mt-0.5" />
        <p>
          {lang === 'ur'
            ? 'زکوٰۃ تب فرض ہوتی ہے جب خالص قابلِ زکوٰۃ مال نصاب (87.48 گرام سونا یا 612.36 گرام چاندی) کے برابر یا زیادہ ہو اور اس پر پورا ایک قمری سال گزر چکا ہو۔ ضرورت پڑنے پر مقامی عالمِ دین سے رہنمائی لیں۔'
            : 'Zakat becomes obligatory when net zakatable wealth remains at or above Nisab (87.48g gold or 612.36g silver) for one full lunar year (Hawl). For complex business or property cases, consult a qualified scholar.'}
        </p>
      </div>
    </div>
  );
};
