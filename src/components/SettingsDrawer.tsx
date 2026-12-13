import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Bell,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  HardDriveDownload,
  Info,
  LogIn,
  LogOut,
  Moon,
  MoonStar,
  Palette,
  RotateCcw,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  Volume2,
  X,
  Youtube,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ARABIC_FONTS,
  HADITH_BOOKS,
  QARIS,
  SKINS,
  TRANSLATION_AUDIO,
  TRANSLATION_LANGS,
  YT_CHANNEL,
} from '../data/islamicData';
import type { AppExperienceMode, Lang, SkinId, ThemeMode } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import {
  HADITH_API_CACHE,
  notifyOfflineCacheUpdated,
  OFFLINE_CACHE_EVENT,
  putCacheJson,
  QURAN_API_CACHE,
  sendUrlsToServiceWorkerCache,
} from '../utils/offlineContent';
import { clearStore, getStore, IDB, setStore } from '../utils/storage';
import { MasjidBrandLogo } from './IconGlyph';
import { PWAInstallButton } from './PWAInstallBanner';
import { SkinPreviewCard } from './SkinPreviewCard';

const HU = 'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/';
const HINFO_URL = 'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/info.json';
const HDJU = 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@v1.2.0/db/by_book/';

interface OfflineRow {
  id: string;
  labelUr: string;
  labelEn: string;
  kind: 'quran' | 'prayer' | 'hb' | 'hj';
  hdjPath?: string;
}

const OFFLINE_ITEMS: OfflineRow[] = [
  { id: 'quran', labelUr: 'قرآن (عربی + اردو)', labelEn: 'Quran (Arabic + Urdu)', kind: 'quran' },
  {
    id: 'prayer',
    labelUr: 'نماز کے اوقات (۲ مہینے)',
    labelEn: 'Prayer times (2 months)',
    kind: 'prayer',
  },
  ...HADITH_BOOKS.map((b) => ({
    id: b.id,
    labelUr: b.ur,
    labelEn: b.en,
    kind: (b.source === 'hdj' ? 'hj' : 'hb') as 'hb' | 'hj',
    hdjPath: b.hdjPath,
  })),
];

const FONT_PREVIEW_CLASS_MAP: Record<string, string> = {
  'Scheherazade New': 'font-preview-scheherazade',
  IndoPak: 'font-preview-indopak',
  'Amiri Quran': 'font-preview-amiri-quran',
  Amiri: 'font-preview-amiri',
  'Noto Naskh Arabic': 'font-preview-naskh',
};

const SKIN_SWATCH_CLASS_MAP: Record<SkinId, string> = {
  emerald: 'skin-swatch-emerald',
  sapphire: 'skin-swatch-sapphire',
  midnight: 'skin-swatch-midnight',
  amethyst: 'skin-swatch-amethyst',
};

type SubPanelId = 'appearance' | 'quran' | 'audio' | 'prayer' | 'offline' | 'data' | null;

export interface SettingsDrawerProps {
  open: boolean;
  lang: Lang;
  themeMode: ThemeMode;
  skin: SkinId;
  fontSize: number;
  translationLang: string;
  arabicFont: string;
  qariId: string;
  transAudioId: string;
  hijriAdj: number;
  notificationsEnabled: boolean;
  isOwnerAdmin: boolean;
  onClose: () => void;
  onSetLang: (l: Lang) => void;
  onSetThemeMode: (m: ThemeMode) => void;
  onSetSkin: (s: SkinId) => void;
  onSetTranslationLang: (code: string) => void;
  onSetArabicFont: (font: string) => void;
  onSetFontSize: (delta: number) => void;
  onSetQari: (id: string) => void;
  onSetTransAudio: (id: string) => void;
  onChangeHijriAdj: (adj: number) => void;
  onToggleNotifications: () => void;
  onTestNotification: () => void;
  onOpenPrayer: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onOpenProfile?: () => void;
  onOpenBookmarks?: () => void;
  savedCount?: number;
  onDownloadPrayerMonths: () => Promise<void>;
  onToast: (msg: string) => void;
  userDisplayName?: string | null;
  isGuest?: boolean;
  appMode?: AppExperienceMode;
  ramadanMode: boolean;
  hideKids?: boolean;
  onToggleRamadanMode: () => void;
  onSwitchAppMode?: (mode: AppExperienceMode) => void;
  onOpenAuth?: () => void;
  onSignOut?: () => Promise<void>;
}

const MenuToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  lang: Lang;
}> = ({ checked, onChange, label, lang }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`relative inline-flex h-7 w-[54px] shrink-0 items-center rounded-full border px-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pri)] ${
      checked
        ? 'bg-[var(--pri)] border-[var(--pri)] justify-between'
        : 'bg-[var(--bg)] border-[var(--bd)] justify-start'
    }`}
  >
    {checked && (
      <span className="text-[10px] font-bold text-[var(--on)] ps-1 select-none leading-none">
        {lang === 'ur' ? 'آن' : 'On'}
      </span>
    )}
    <span
      className={`inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
        checked ? 'bg-[var(--on)]' : 'bg-[var(--mut)]'
      }`}
    />
  </button>
);

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  lang,
  themeMode,
  skin,
  fontSize,
  translationLang,
  arabicFont,
  qariId,
  transAudioId,
  hijriAdj,
  notificationsEnabled,
  isOwnerAdmin,
  onClose,
  onSetLang,
  onSetThemeMode,
  onSetSkin,
  onSetTranslationLang,
  onSetArabicFont,
  onSetFontSize,
  onSetQari,
  onSetTransAudio,
  onChangeHijriAdj,
  onToggleNotifications,
  onTestNotification,
  onOpenPrayer,
  onOpenAbout,
  onOpenAdmin,
  onOpenProfile,
  onOpenBookmarks,
  savedCount = 0,
  onDownloadPrayerMonths,
  onToast,
  userDisplayName,
  isGuest,
  appMode = 'standard',
  ramadanMode,
  hideKids = false,
  onToggleRamadanMode,
  onSwitchAppMode,
  onOpenAuth,
  onSignOut,
}) => {
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());
  const [progressMap, setProgressMap] = useState<Record<string, { pct: number; text: string }>>({});
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [storageMb, setStorageMb] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [previewSkin, setPreviewSkin] = useState<SkinId>(skin);
  const [activeSubPanel, setActiveSubPanel] = useState<SubPanelId>(null);
  const shouldReduceMotion = useReducedMotion();
  const isRtl = lang === 'ur';

  useEffect(() => {
    if (open) {
      setPreviewSkin(skin);
      setActiveSubPanel(null);
      setConfirmClear(false);
    }
  }, [open, skin]);

  const refreshOfflineStatus = useCallback(async () => {
    const keys = new Set((await IDB.keys()).map(String));
    const done = new Set<string>();
    OFFLINE_ITEMS.forEach((item) => {
      if (item.kind === 'quran' && keys.has('quran')) done.add(item.id);
      else if (item.kind === 'prayer' && getStore('offp')) done.add(item.id);
      else if (item.kind === 'hb' && keys.has(`hb:${item.id}`)) done.add(item.id);
      else if (item.kind === 'hj' && keys.has(`hj:${item.id}`)) done.add(item.id);
    });
    setDownloadedIds(done);

    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((e) => setStorageMb(`${((e.usage || 0) / 1048576).toFixed(1)} MB`))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (open) {
      refreshOfflineStatus();
    }
    const onUpdated = () => {
      if (open) void refreshOfflineStatus();
    };
    window.addEventListener(OFFLINE_CACHE_EVENT, onUpdated);
    return () => window.removeEventListener(OFFLINE_CACHE_EVENT, onUpdated);
  }, [open, refreshOfflineStatus]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeSubPanel) {
          setActiveSubPanel(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, activeSubPanel, onClose]);

  if (!open) return null;

  const downloadItem = async (item: OfflineRow): Promise<boolean> => {
    const updatePg = (i: number, n: number) => {
      setProgressMap((prev) => ({
        ...prev,
        [item.id]: { pct: Math.round((100 * i) / n), text: `${i} / ${n}` },
      }));
    };

    try {
      if (navigator.storage?.persist) {
        navigator.storage.persist().catch(() => {});
      }
      updatePg(0, 1);

      if (item.kind === 'quran') {
        const editions = ['quran-uthmani', 'ur.jalandhry'] as const;
        const out: Record<string, { ayahs: { n: number; t: string }[] }[]> = {};
        for (let i = 0; i < editions.length; i++) {
          const j = await fetch(`https://api.alquran.cloud/v1/quran/${editions[i]}`).then((r) =>
            r.json()
          );
          out[editions[i]] = j.data.surahs.map(
            (s: { ayahs: { number: number; text: string }[] }) => ({
              ayahs: s.ayahs.map((a) => ({ n: a.number, t: a.text })),
            })
          );
          updatePg(i + 1, editions.length + 1);
        }
        try {
          const metaUrl = 'https://api.alquran.cloud/v1/surah';
          const meta = await fetch(metaUrl).then((r) => r.json());
          await IDB.set('quran_surah_meta', meta).catch(() => {});
          await putCacheJson(QURAN_API_CACHE, metaUrl, meta);
          setStore(
            'sl',
            JSON.stringify(
              meta.data.map((x: { name: string; numberOfAyahs: number }) => [
                x.name.replace(/^سورة\s*/, ''),
                x.numberOfAyahs,
              ])
            )
          );
        } catch {
          // ignore
        }
        await IDB.set('quran', out);
        void sendUrlsToServiceWorkerCache('quran', ['https://api.alquran.cloud/v1/surah']);
        updatePg(editions.length + 1, editions.length + 1);
      } else if (item.kind === 'prayer') {
        await onDownloadPrayerMonths();
        setStore('offp', String(Date.now()));
        updatePg(1, 1);
      } else if (item.kind === 'hj' && item.hdjPath) {
        const url = `${HDJU}${item.hdjPath}.json`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed');
        const json = await res.json();
        await IDB.set(`hj:${item.id}`, json);
        await putCacheJson(HADITH_API_CACHE, url, json);
        updatePg(1, 1);
      } else if (item.kind === 'hb') {
        let names: Record<string, string> = {};
        let detail: Record<string, { hadithnumber_last?: number }> = {};

        try {
          const infoAll = await fetch(HINFO_URL).then((r) => r.json());
          await IDB.set('hinfo_v1', infoAll).catch(() => {});
          await putCacheJson(HADITH_API_CACHE, HINFO_URL, infoAll);
          if (infoAll?.[item.id]?.metadata?.sections) {
            names = infoAll[item.id].metadata.sections;
            detail = infoAll[item.id].metadata.section_details || {};
          }
        } catch {
          // fallback below
        }

        if (Object.keys(names).length === 0) {
          let meta;
          try {
            meta = await fetch(`${HU}eng-${item.id}/sections/1.json`).then((r) => r.json());
          } catch {
            meta = await fetch(`${HU}eng-${item.id}/sections/0.json`).then((r) => r.json());
          }
          names = meta.metadata.section as Record<string, string>;
          detail = meta.metadata.section_detail || {};
        }

        const ids = Object.keys(names).filter(
          (id) => String(names[id] || '').trim() !== '' || (detail[id]?.hadithnumber_last ?? 0) > 0
        );
        const rec = {
          names,
          detail,
          trLang: 'urd' as 'urd' | 'eng',
          sec: {} as Record<string, { ara: unknown[]; tr: unknown[] }>,
        };
        const safeGet = async (u: string) => {
          try {
            const r = await fetch(HU + u);
            if (!r.ok) return [];
            const json = await r.json();
            await putCacheJson(HADITH_API_CACHE, HU + u, json);
            return json.hadiths || [];
          } catch {
            return [];
          }
        };
        let usedEngFallback = false;
        for (let i = 0; i < ids.length; i++) {
          const ara = await safeGet(`ara-${item.id}/sections/${ids[i]}.json`);
          let tr = await safeGet(`urd-${item.id}/sections/${ids[i]}.json`);
          if (tr.length === 0) {
            tr = await safeGet(`eng-${item.id}/sections/${ids[i]}.json`);
            if (tr.length > 0) usedEngFallback = true;
          }
          rec.sec[ids[i]] = { ara, tr };
          updatePg(i + 1, ids.length);
        }
        if (usedEngFallback) rec.trLang = 'eng';
        if (!Object.values(rec.sec).some((x) => x.ara.length > 0)) {
          throw new Error('Empty');
        }
        await IDB.set(`hb:${item.id}`, rec);
      }

      notifyOfflineCacheUpdated();
      await refreshOfflineStatus();
      setProgressMap((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      return true;
    } catch {
      setProgressMap((prev) => ({
        ...prev,
        [item.id]: {
          pct: 0,
          text: lang === 'ur' ? 'ڈاؤن لوڈ نہیں ہو سکی' : 'Download failed',
        },
      }));
      return false;
    }
  };

  const removeOfflineItem = async (item: OfflineRow) => {
    if (item.kind === 'quran') await IDB.del('quran');
    else if (item.kind === 'prayer') setStore('offp', '');
    else if (item.kind === 'hj') await IDB.del(`hj:${item.id}`);
    else await IDB.del(`hb:${item.id}`);
    notifyOfflineCacheUpdated();
    await refreshOfflineStatus();
  };

  const downloadAll = async () => {
    setDownloadingAll(true);
    for (const item of OFFLINE_ITEMS) {
      if (!downloadedIds.has(item.id)) {
        const ok = await downloadItem(item);
        if (!ok) break;
      }
    }
    setDownloadingAll(false);
  };

  const handleShareApp = async () => {
    triggerHaptic('tap');
    const url = window.location.origin;
    const shareTitle = 'Islam01 — Quran, Hadith, Prayer & Qibla';
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url });
      } else {
        await navigator.clipboard.writeText(url);
        onToast(lang === 'ur' ? 'ایپ کا لنک کاپی ہو گیا' : 'App link copied');
      }
    } catch {
      // user cancelled or clipboard unavailable
    }
  };

  const activeSkinMeta = SKINS.find((s) => s.id === skin) || SKINS[0];
  const activeFontMeta = ARABIC_FONTS.find(([id]) => id === arabicFont) || ARABIC_FONTS[0];
  const activeTranslationMeta =
    TRANSLATION_LANGS.find((l) => l.code === translationLang)?.label || translationLang;
  const activeQariMeta =
    QARIS.find((q) => q.id === qariId)?.[lang === 'ur' ? 'ur' : 'en'] || qariId;
  const activeTransAudioMeta =
    TRANSLATION_AUDIO.find((t) => t.id === transAudioId)?.[lang === 'ur' ? 'ur' : 'en'] ||
    transAudioId;

  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const SUB_PANEL_TITLES: Record<Exclude<SubPanelId, null>, { ur: string; en: string }> = {
    appearance: { ur: 'تھیم کے رنگ', en: 'Theme Skins' },
    quran: { ur: 'قرآن خوانی اور خط', en: 'Quran Reading & Font' },
    audio: { ur: 'آڈیو اور تلاوت', en: 'Audio & Recitation' },
    prayer: { ur: 'نماز الرٹس اور ہجری تاریخ', en: 'Prayer Alerts & Hijri' },
    offline: { ur: 'آف لائن اسٹوریج', en: 'Offline Storage' },
    data: { ur: 'ایپ انسٹال اور ڈیٹا', en: 'Install App & Data' },
  };

  const renderMenuRowButton = (
    icon: React.ReactNode,
    title: string,
    subtitle: string | null,
    onClick: () => void,
    trailing?: React.ReactNode
  ) => (
    <button
      type="button"
      onClick={() => {
        triggerHaptic('tap');
        onClick();
      }}
      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-start hover:bg-[var(--bg)]/70 active:bg-[var(--bg)] transition-colors min-h-[52px]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-[var(--pri)] shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-[var(--tx)] truncate">{title}</div>
          {subtitle && (
            <div className="text-[11px] text-[var(--mut)] truncate">{subtitle}</div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {trailing}
        <ChevronIcon className="w-4 h-4 text-[var(--mut)]" />
      </div>
    </button>
  );

  const renderSubPanelContent = () => {
    switch (activeSubPanel) {
      case 'appearance':
        return (
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'پریمیم رنگ و تھیمز' : 'Color skins'}
              </span>
              <span className="text-[11px] font-medium text-[var(--mut)]">
                {lang === 'ur' ? 'منتخب کر کے پیش نظارہ دیکھیں' : 'Select a skin to preview'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {SKINS.map((s) => {
                const isPreviewing = previewSkin === s.id;
                const isApplied = skin === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={isPreviewing}
                    onClick={() => {
                      triggerHaptic('tap');
                      setPreviewSkin(s.id);
                    }}
                    className={`relative flex flex-col justify-between gap-2 p-2.5 rounded-xl border text-start transition-all min-h-[72px] ${
                      isPreviewing
                        ? 'border-[var(--pri)] ring-2 ring-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_8%,var(--card))]'
                        : 'border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span
                        className={`w-7 h-7 rounded-lg shrink-0 ${SKIN_SWATCH_CLASS_MAP[s.id]}`}
                      />
                      {isApplied && (
                        <span
                          title={lang === 'ur' ? 'فی الحال لاگو' : 'Currently active'}
                          className="w-4 h-4 rounded-full bg-[var(--pri)] text-[var(--on)] flex items-center justify-center shrink-0"
                        >
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[var(--tx)] truncate w-full">
                      {lang === 'ur' ? s.nameUr : s.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <SkinPreviewCard
              lang={lang}
              themeMode={themeMode}
              appliedSkin={skin}
              previewSkin={previewSkin}
              ramadanMode={ramadanMode}
              onResetPreview={() => setPreviewSkin(skin)}
              onApplySkin={(nextSkin) => {
                triggerHaptic('milestone');
                onSetSkin(nextSkin);
                const chosen = SKINS.find((item) => item.id === nextSkin);
                if (chosen) {
                  onToast(
                    lang === 'ur'
                      ? `تھیم لاگو ہو گئی: ${chosen.nameUr}`
                      : `Theme applied: ${chosen.name}`
                  );
                }
              }}
            />
          </div>
        );

      case 'quran':
        return (
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'عربی خط (فونٹ)' : 'Arabic script font'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ARABIC_FONTS.map(([id, en, ur]) => {
                  const active = arabicFont === id;
                  const sampleClass = FONT_PREVIEW_CLASS_MAP[id] || 'font-preview-scheherazade';
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        triggerHaptic('tap');
                        onSetArabicFont(id);
                      }}
                      className={`flex flex-col justify-between gap-1.5 p-2.5 rounded-xl border text-start transition-all min-h-[76px] ${
                        active
                          ? 'border-[var(--pri)] ring-2 ring-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_10%,transparent)]'
                          : 'border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span
                          className={`text-lg leading-none text-[var(--tx)] ${sampleClass}`}
                          dir="rtl"
                        >
                          بِسْمِ اللّٰهِ
                        </span>
                        {active && (
                          <span className="w-4 h-4 rounded-full bg-[var(--pri)] text-[var(--on)] flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-[var(--tx)] truncate w-full">
                        {lang === 'ur' ? ur : en}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--bd)]">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'قرآنی متن کا سائز' : 'Quran text size'}
              </span>
              <div className="pill-bar-track flex items-center justify-between gap-2 p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    onSetFontSize(-2);
                  }}
                  className="px-4 py-2 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px]"
                >
                  A−
                </button>
                <span className="text-sm font-extrabold text-[var(--pri)] tabular-nums" dir="ltr">
                  {fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    onSetFontSize(2);
                  }}
                  className="px-4 py-2 rounded-full border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold text-[var(--tx)] hover:border-[var(--pri)] min-h-[40px]"
                >
                  A+
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--bd)]">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'ترجمہ کی زبان (قرآن و حدیث)' : 'Translation language'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {TRANSLATION_LANGS.map((l) => {
                  const active = translationLang === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        triggerHaptic('tap');
                        onSetTranslationLang(l.code);
                      }}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-semibold min-h-[40px] truncate transition-colors ${
                        active
                          ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                          : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                      }`}
                    >
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'audio':
        return (
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'قاری منتخب کریں' : 'Quran reciter'}
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {QARIS.map((q) => {
                  const active = qariId === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        triggerHaptic('tap');
                        onSetQari(q.id);
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold min-h-[44px] text-start transition-colors ${
                        active
                          ? 'border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] font-bold'
                          : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                      }`}
                    >
                      <span className="truncate">{lang === 'ur' ? q.ur : q.en}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--bd)] space-y-2">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'ترجمہ آڈیو' : 'Translation audio'}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {TRANSLATION_AUDIO.map((t) => {
                  const active = transAudioId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        triggerHaptic('tap');
                        onSetTransAudio(t.id);
                      }}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-semibold min-h-[40px] truncate transition-colors ${
                        active
                          ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                          : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                      }`}
                    >
                      {lang === 'ur' ? t.ur : t.en}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'prayer':
        return (
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-[var(--tx)]">
                  {lang === 'ur' ? 'نماز نوٹیفکیشن و یاددہانی' : 'Prayer notifications'}
                </span>
                <span className="block text-xs text-[var(--mut)]">
                  {lang === 'ur'
                    ? 'اوقات اور قبل از وقت الرٹس'
                    : 'Scheduled alerts & reminders'}
                </span>
              </div>
              <MenuToggleSwitch
                checked={notificationsEnabled}
                onChange={() => {
                  triggerHaptic('toggle');
                  onToggleNotifications();
                }}
                label={lang === 'ur' ? 'نماز نوٹیفکیشن' : 'Prayer notifications'}
                lang={lang}
              />
            </div>

            <div className="flex gap-2">
              {notificationsEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    onTestNotification();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[42px]"
                >
                  {lang === 'ur' ? 'ٹیسٹ اطلاع' : 'Test alert'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  onOpenPrayer();
                  onClose();
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[42px]"
              >
                {lang === 'ur' ? 'ہر نماز کی یاددہانی سیٹ کریں' : 'Per-prayer reminders'}
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--bd)] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)]">
                <Moon className="w-3.5 h-3.5 text-[var(--acc)]" />
                <span>
                  {lang === 'ur' ? 'ہجری تاریخ (رویتِ ہلال)' : 'Moon sighting offset'}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5" dir="ltr">
                {[-2, -1, 0, 1, 2].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      onChangeHijriAdj(val);
                    }}
                    className={`py-2 rounded-xl border text-xs font-semibold min-h-[40px] tabular-nums transition-colors ${
                      hijriAdj === val
                        ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                        : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                    }`}
                  >
                    {lang === 'ur'
                      ? `${val > 0 ? `+${val}` : val} دن`
                      : val > 0
                        ? `+${val}d`
                        : `${val}d`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 'offline':
        return (
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-3">
            <div className="divide-y divide-[var(--bd)] max-h-[55vh] overflow-y-auto pe-1">
              {OFFLINE_ITEMS.map((item) => {
                const isDone = downloadedIds.has(item.id);
                const pg = progressMap[item.id];
                const pct = pg ? pg.pct : isDone ? 100 : 0;
                return (
                  <div key={item.id} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-[var(--tx)] truncate">
                          {lang === 'ur' ? item.labelUr : item.labelEn}
                        </div>
                        <div className="text-[11px] text-[var(--mut)] tabular-nums">
                          {pg
                            ? pg.text
                            : isDone
                              ? lang === 'ur'
                                ? 'ڈاؤن لوڈ ہو چکا'
                                : 'Downloaded'
                              : lang === 'ur'
                                ? 'ڈاؤن لوڈ نہیں ہوا'
                                : 'Not downloaded'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!!pg && pg.pct > 0 && pg.pct < 100}
                        onClick={() =>
                          isDone ? removeOfflineItem(item) : downloadItem(item)
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border min-h-[36px] shrink-0 ${
                          isDone
                            ? 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)]'
                            : 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                        }`}
                      >
                        {isDone
                          ? lang === 'ur'
                            ? 'ہٹا دیں'
                            : 'Remove'
                          : lang === 'ur'
                            ? 'ڈاؤن لوڈ'
                            : 'Download'}
                      </button>
                    </div>
                    <div className="h-1 rounded-full bg-[var(--bd)] overflow-hidden">
                      <motion.div
                        className="h-full bg-[var(--pri)]"
                        initial={false}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.25 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={downloadingAll}
              onClick={downloadAll}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--pri)] text-[var(--on)] py-2.5 text-xs font-bold disabled:opacity-50 min-h-[42px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'سب ڈاؤن لوڈ کریں' : 'Download all'}</span>
            </button>
          </div>
        );

      case 'data':
        return (
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tx)]">
                <Smartphone className="w-3.5 h-3.5 text-[var(--pri)]" />
                <span>{lang === 'ur' ? 'ہوم اسکرین پر انسٹال کریں' : 'Install as App'}</span>
              </div>
              <PWAInstallButton lang={lang} variant="button" />
            </div>

            <div className="pt-3 border-t border-[var(--bd)] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tx)]">
                <FileCode2 className="w-3.5 h-3.5 text-[var(--pri)]" />
                <span>
                  {lang === 'ur'
                    ? 'مکمل ایپ HTML فائل (آف لائن چلائیں)'
                    : 'Portable Single-File HTML'}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--mut)]">
                {lang === 'ur'
                  ? 'پوری ایپ، ڈیزائن اور اردو فانٹ ایک ہی HTML فائل میں محفوظ کریں — براہِ راست اپنے کمپیوٹر یا فون پر چلائیں۔'
                  : 'Save the entire app, offline Urdu fonts, and UI in a single standalone HTML file you can open directly in any browser.'}
              </p>
              <button
                type="button"
                disabled={downloadingHtml}
                onClick={async () => {
                  triggerHaptic('tap');
                  setDownloadingHtml(true);
                  try {
                    let blob: Blob;
                    if (
                      window.location.protocol !== 'http:' &&
                      window.location.protocol !== 'https:'
                    ) {
                      const htmlText = `<!doctype html>\n${document.documentElement.outerHTML}`;
                      blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
                    } else {
                      const res = await fetch(`/islam01.html?t=${Date.now()}`, {
                        cache: 'no-store',
                      });
                      if (!res.ok) {
                        throw new Error(`HTTP ${res.status}`);
                      }
                      blob = await res.blob();
                    }
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'islam01.html';
                    a.rel = 'noopener';
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 4000);
                    onToast(
                      lang === 'ur'
                        ? 'islam01.html ڈاؤن لوڈ ہو گئی!'
                        : 'islam01.html downloaded!'
                    );
                  } catch {
                    onToast(
                      lang === 'ur'
                        ? 'HTML فائل ڈاؤن لوڈ نہیں ہو سکی'
                        : 'Could not download standalone HTML'
                    );
                  } finally {
                    setDownloadingHtml(false);
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--pri)]/30 bg-[var(--pri-soft)] text-[var(--pri)] py-2.5 text-xs font-bold hover:bg-[var(--pri)] hover:text-[var(--on)] transition-colors disabled:opacity-50 min-h-[42px]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {downloadingHtml
                    ? lang === 'ur'
                      ? 'فائل تیار ہو رہی ہے...'
                      : 'Preparing HTML...'
                    : lang === 'ur'
                      ? 'islam01.html ڈاؤن لوڈ کریں'
                      : 'Download islam01.html'}
                </span>
              </button>

              <a
                href="/ISLAM01_TECH_STACK.md"
                download="ISLAM01_TECH_STACK.md"
                onClick={() => {
                  triggerHaptic('tap');
                  onToast(
                    lang === 'ur'
                      ? 'ISLAM01_TECH_STACK.md ڈاؤن لوڈ ہو رہی ہے'
                      : 'Downloading ISLAM01_TECH_STACK.md'
                  );
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] py-2.5 text-xs font-semibold hover:border-[var(--pri)]/50 transition-colors min-h-[42px]"
              >
                <FileCode2 className="w-3.5 h-3.5 text-[var(--pri)]" />
                <span>
                  {lang === 'ur'
                    ? 'ایپ کی ٹیکنالوجی تفصیل (Tech Stack .md) ڈاؤن لوڈ کریں'
                    : 'Download Tech Stack File (.md)'}
                </span>
              </a>
            </div>

            <div className="pt-3 border-t border-[var(--bd)] space-y-2.5">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] py-2.5 text-xs font-semibold text-[var(--tx)] hover:border-red-400 min-h-[42px]"
                >
                  <Trash2 className="w-3.5 h-3.5 text-[var(--mut)]" />
                  <span>{lang === 'ur' ? 'محفوظ ڈیٹا صاف کریں' : 'Clear saved data'}</span>
                </button>
              ) : (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 space-y-2">
                  <p className="text-xs font-medium text-[var(--tx)]">
                    {lang === 'ur'
                      ? 'کیا آپ محفوظ شدہ ڈیٹا (پسندیدہ، سیٹنگز) صاف کرنا چاہتے ہیں؟'
                      : 'Clear all saved data (favourites, settings)?'}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearStore();
                        onToast(lang === 'ur' ? 'ڈیٹا صاف ہو گیا' : 'Data cleared');
                        window.location.reload();
                      }}
                      className="flex-1 py-2 rounded-lg bg-red-600 text-white text-xs font-bold min-h-[38px]"
                    >
                      {lang === 'ur' ? 'ہاں، صاف کریں' : 'Yes, clear'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg border border-[var(--bd)] bg-[var(--card)] text-xs font-semibold min-h-[38px]"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{lang === 'ur' ? 'منسوخ' : 'Cancel'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ur' ? 'ترتیبات اور مزید آپشنز' : 'More Options & Settings'}
      className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.aside
        onClick={(e) => e.stopPropagation()}
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: isRtl ? 28 : -28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        className="w-full max-w-md sm:max-w-lg h-full bg-[var(--bg)] border-e border-[var(--bd)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Native Android Menu Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--card-elevated)] border-b border-[var(--bd)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeSubPanel ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setActiveSubPanel(null);
                }}
                aria-label={lang === 'ur' ? 'واپس' : 'Back'}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--tx)] hover:bg-[var(--bg)] shrink-0"
              >
                <BackIcon className="w-5 h-5" />
              </button>
            ) : (
              <MasjidBrandLogo className="w-8 h-8 rounded-xl border border-[var(--bd)] shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--tx)] truncate">
                {activeSubPanel
                  ? lang === 'ur'
                    ? SUB_PANEL_TITLES[activeSubPanel].ur
                    : SUB_PANEL_TITLES[activeSubPanel].en
                  : lang === 'ur'
                    ? 'ترتیبات و مزید آپشنز'
                    : 'More Options'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              onClose();
            }}
            aria-label={lang === 'ur' ? 'بند کریں' : 'Close'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)] hover:bg-[var(--bg)] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu List / Sub-panel Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {activeSubPanel ? (
            <motion.div
              key={activeSubPanel}
              initial={shouldReduceMotion ? false : { opacity: 0.01, x: isRtl ? -14 : 14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            >
              {renderSubPanelContent()}
            </motion.div>
          ) : (
            <>
              {/* Group 1: App Settings */}
              <div className="space-y-1.5">
                <h3 className="px-1 text-xs font-semibold text-[var(--mut)]">
                  {lang === 'ur' ? 'ایپ سیٹنگز' : 'App Settings'}
                </h3>
                <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] divide-y divide-[var(--bd)] overflow-hidden">
                  {/* Dark Mode Row with Inline Switch */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-[52px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <Moon className="w-5 h-5 text-[var(--pri)] shrink-0" />
                      <span className="text-sm font-medium text-[var(--tx)] truncate">
                        {lang === 'ur' ? 'ڈارک موڈ' : 'Dark Mode'}
                      </span>
                    </div>
                    <MenuToggleSwitch
                      checked={themeMode === 'dark'}
                      onChange={() => {
                        triggerHaptic('toggle');
                        onSetThemeMode(themeMode === 'dark' ? 'light' : 'dark');
                      }}
                      label={lang === 'ur' ? 'ڈارک موڈ' : 'Dark Mode'}
                      lang={lang}
                    />
                  </div>

                  {/* Language Row with Inline Pill Toggle */}
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5 min-h-[52px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <Globe className="w-5 h-5 text-[var(--pri)] shrink-0" />
                      <span className="text-sm font-medium text-[var(--tx)] truncate">
                        {lang === 'ur' ? 'زبان' : 'Language'}
                      </span>
                    </div>
                    <div
                      className="pill-bar-track inline-flex items-center p-1 gap-0.5 shrink-0"
                      dir="ltr"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap');
                          onSetLang('en');
                        }}
                        className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors duration-200 min-h-[30px] ${
                          lang === 'en'
                            ? 'pill-bar-thumb'
                            : 'text-[var(--mut)] hover:text-[var(--tx)]'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap');
                          onSetLang('ur');
                        }}
                        className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors duration-200 min-h-[30px] ${
                          lang === 'ur'
                            ? 'pill-bar-thumb'
                            : 'text-[var(--mut)] hover:text-[var(--tx)]'
                        }`}
                      >
                        اردو
                      </button>
                    </div>
                  </div>

                  {/* App / Prayer Reminders */}
                  {renderMenuRowButton(
                    <Bell className="w-5 h-5" />,
                    lang === 'ur' ? 'نماز الرٹس اور ہجری' : 'App Reminders & Prayer',
                    `${
                      notificationsEnabled
                        ? lang === 'ur'
                          ? 'فعال'
                          : 'On'
                        : lang === 'ur'
                          ? 'بند'
                          : 'Off'
                    } · ${hijriAdj > 0 ? `+${hijriAdj}` : hijriAdj}${lang === 'ur' ? ' دن' : 'd'}`,
                    () => setActiveSubPanel('prayer')
                  )}

                  {/* Theme Skins */}
                  {renderMenuRowButton(
                    <Palette className="w-5 h-5" />,
                    lang === 'ur' ? 'تھیم کے رنگ' : 'Theme Skins',
                    lang === 'ur' ? activeSkinMeta.nameUr : activeSkinMeta.name,
                    () => setActiveSubPanel('appearance')
                  )}

                  {/* Ramadan Mode Switch */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-[52px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <MoonStar className="w-5 h-5 text-[var(--acc)] shrink-0" />
                      <span className="text-sm font-medium text-[var(--tx)] truncate">
                        {lang === 'ur' ? 'رمضان موڈ' : 'Ramadan Mode'}
                      </span>
                    </div>
                    <MenuToggleSwitch
                      checked={ramadanMode}
                      onChange={() => {
                        triggerHaptic('toggle');
                        onToggleRamadanMode();
                      }}
                      label={lang === 'ur' ? 'رمضان موڈ' : 'Ramadan Mode'}
                      lang={lang}
                    />
                  </div>
                </div>
              </div>

              {/* Group 2: Account & Personalization */}
              <div className="space-y-1.5">
                <h3 className="px-1 text-xs font-semibold text-[var(--mut)]">
                  {lang === 'ur' ? 'اکاؤنٹ اور ذاتی ترتیبات' : 'Account & Personalization'}
                </h3>
                <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] divide-y divide-[var(--bd)] overflow-hidden">
                  {renderMenuRowButton(
                    <User className="w-5 h-5" />,
                    lang === 'ur' ? 'میرا پروفائل' : 'My Profile',
                    userDisplayName || (isGuest ? (lang === 'ur' ? 'مہمان موڈ' : 'Guest') : null),
                    () => {
                      if (onOpenProfile) {
                        onOpenProfile();
                      } else if (onOpenAuth) {
                        onOpenAuth();
                      }
                      onClose();
                    }
                  )}

                  {renderMenuRowButton(
                    <Bookmark className="w-5 h-5" />,
                    lang === 'ur'
                      ? `محفوظ بک مارکس و دعائیں (${savedCount})`
                      : `Saved Bookmarks & Duas (${savedCount})`,
                    null,
                    () => {
                      if (onOpenBookmarks) {
                        onOpenBookmarks();
                      } else if (onOpenProfile) {
                        onOpenProfile();
                      }
                      onClose();
                    }
                  )}

                  {renderMenuRowButton(
                    <BookOpen className="w-5 h-5" />,
                    lang === 'ur' ? 'قرآن خوانی اور خط' : 'Quran Reading & Font',
                    `${lang === 'ur' ? activeFontMeta[2] : activeFontMeta[1]} · ${fontSize}px · ${activeTranslationMeta}`,
                    () => setActiveSubPanel('quran')
                  )}

                  {renderMenuRowButton(
                    <Volume2 className="w-5 h-5" />,
                    lang === 'ur' ? 'آڈیو اور تلاوت' : 'Audio & Recitation',
                    `${activeQariMeta} · ${activeTransAudioMeta}`,
                    () => setActiveSubPanel('audio')
                  )}

                  {!hideKids &&
                    onSwitchAppMode &&
                    renderMenuRowButton(
                      <Baby className="w-5 h-5 text-[var(--acc)]" />,
                      appMode === 'kids'
                        ? lang === 'ur'
                          ? 'اسٹینڈرڈ موڈ پر واپس'
                          : 'Switch to Standard Mode'
                        : lang === 'ur'
                          ? 'بچوں کا موڈ (Kids Mode)'
                          : 'Kids Mode',
                      null,
                      () => {
                        onSwitchAppMode(appMode === 'kids' ? 'standard' : 'kids');
                        onClose();
                      }
                    )}

                  {isOwnerAdmin &&
                    renderMenuRowButton(
                      <ShieldCheck className="w-5 h-5" />,
                      lang === 'ur' ? 'ایڈمن کنٹرول سینٹر' : 'Owner Admin Control Center',
                      lang === 'ur'
                        ? 'اعلانات، تھیم اور سیکشنز لائیو کنٹرول کریں'
                        : 'Live announcements, features & offsets',
                      () => {
                        onOpenAdmin();
                        onClose();
                      }
                    )}
                </div>
              </div>

              {/* Group 3: Support, Offline & About */}
              <div className="space-y-1.5">
                <h3 className="px-1 text-xs font-semibold text-[var(--mut)]">
                  {lang === 'ur' ? 'آف لائن، معاونت اور معلومات' : 'Offline, Support & About'}
                </h3>
                <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] divide-y divide-[var(--bd)] overflow-hidden">
                  {renderMenuRowButton(
                    <HardDriveDownload className="w-5 h-5" />,
                    lang === 'ur' ? 'آف لائن اسٹوریج' : 'Offline Storage',
                    storageMb
                      ? `${downloadedIds.size} / ${OFFLINE_ITEMS.length} · ${storageMb}`
                      : `${downloadedIds.size} / ${OFFLINE_ITEMS.length}`,
                    () => setActiveSubPanel('offline')
                  )}

                  {renderMenuRowButton(
                    <Database className="w-5 h-5" />,
                    lang === 'ur' ? 'ایپ انسٹال اور ڈیٹا' : 'Install App & Data Export',
                    'PWA · HTML · Storage',
                    () => setActiveSubPanel('data')
                  )}

                  {renderMenuRowButton(
                    <Share2 className="w-5 h-5" />,
                    lang === 'ur' ? 'ایپ شیئر کریں' : 'Share Islam01',
                    null,
                    () => {
                      void handleShareApp();
                    }
                  )}

                  {renderMenuRowButton(
                    <Info className="w-5 h-5" />,
                    lang === 'ur' ? "'Islam01' کے بارے میں" : "About 'Islam01'",
                    'Islam01 · v2.0',
                    () => {
                      onOpenAbout();
                      onClose();
                    }
                  )}
                </div>
              </div>

              {/* Group 4: Social */}
              <div className="space-y-1.5">
                <h3 className="px-1 text-xs font-semibold text-[var(--mut)]">
                  {lang === 'ur' ? 'سوشل لنکس' : 'Social'}
                </h3>
                <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] divide-y divide-[var(--bd)] overflow-hidden">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-[54px]">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--tx)]">
                        {lang === 'ur' ? 'ہمیں فالو کریں' : 'Follow Us'}
                      </div>
                      <div className="text-[11px] text-[var(--mut)]">
                        {lang === 'ur' ? 'ہمارے چینل اور لنکس' : 'Connect with us'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={YT_CHANNEL.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="YouTube"
                        className="w-9 h-9 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--pri)] hover:border-[var(--pri)] transition-colors"
                      >
                        <Youtube className="w-4 h-4" />
                      </a>
                      <a
                        href={YT_CHANNEL.linktree}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Links"
                        className="w-9 h-9 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--pri)] hover:border-[var(--pri)] transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Bottom Primary Pill Action Button */}
        {!activeSubPanel && (
          <div className="p-4 pt-2 bg-[var(--bg)] border-t border-[var(--bd)]/70 shrink-0">
            {userDisplayName && onSignOut ? (
              <button
                type="button"
                onClick={async () => {
                  triggerHaptic('tap');
                  await onSignOut();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--pri)] text-[var(--on)] py-3 px-4 text-sm font-bold hover:opacity-95 active:scale-[0.99] transition-all min-h-[46px]"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{lang === 'ur' ? 'لاگ آؤٹ' : 'Log Out'}</span>
              </button>
            ) : onOpenAuth ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  onOpenAuth();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--pri)] text-[var(--on)] py-3 px-4 text-sm font-bold hover:opacity-95 active:scale-[0.99] transition-all min-h-[46px]"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>{lang === 'ur' ? 'لاگ ان / سائن اپ' : 'Sign In / Create Account'}</span>
              </button>
            ) : null}
          </div>
        )}
      </motion.aside>
    </div>
  );
};
