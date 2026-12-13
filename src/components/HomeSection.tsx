import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  MoreVertical,
  Share2,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { DAILY_QUOTES, YT_CHANNEL } from '../data/islamicData';
import type { BookmarkDraft } from '../hooks/useBookmarks';
import type { NextPrayerState, SehriIftarState } from '../hooks/usePrayerTimes';
import type { DailyHadith, HadithItem, Lang, LiveConfig, TabId } from '../types/islam01';
import { makeHadithBookmarkId } from '../utils/bookmarkQueue';
import { getHijriMonthName, getIslamicEvent, toHijri } from '../utils/hijri';
import { localizeRef } from '../utils/localize';
import { sanitizeHttpUrl } from '../utils/security';
import { shareArabicAndTranslation } from '../utils/share';
import { DailyDuaWidget } from './DailyDuaWidget';
import { DailyInspirationCard } from './DailyInspirationCard';
import {
  DashboardCustomizeModal,
  DEFAULT_HOME_ORDER,
  loadHomeDashboardPrefs,
  saveHomeDashboardPrefs,
  type HomeDashboardPrefs,
  type HomeSectionId,
} from './DashboardCustomizeModal';
import { IconGlyph, MasjidBrandLogo } from './IconGlyph';
import { PWAInstallButton } from './PWAInstallBanner';
import { RamadanCountdownCard } from './RamadanCountdownCard';

export interface HomeTile {
  id: string;
  icon: string;
  labelUr: string;
  labelEn: string;
  target: string;
}

interface HomeSectionProps {
  lang: Lang;
  hijriAdj: number;
  ramadanMode: boolean;
  clockStr: string;
  locationLabel: string;
  nextPrayer: NextPrayerState | null;
  sehriIftar: SehriIftarState | null;
  liveConfig: LiveConfig;
  dailyHadiths: DailyHadith[];
  onChangeHijriAdj?: (adj: number) => void;
  onNavigate: (tab: TabId) => void;
  onOpenGuide: (guideId: string) => void;
  onOpenCustomPage: (pageId: string) => void;
  onOpenHadithMenu: (item: HadithItem) => void;
  onOpenSurahVerse?: (surahIdx: number, verseIdx: number) => void;
  qariId: string;
  favoriteDuaIds: string[];
  learnedDuaIds: string[];
  onToggleFavoriteDua: (id: string) => void;
  onToggleLearnedDua: (id: string) => void;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (draft: BookmarkDraft) => void;
  onToast: (msg: string) => void;
}

export const HomeSection: React.FC<HomeSectionProps> = ({
  lang,
  hijriAdj,
  ramadanMode,
  clockStr,
  locationLabel,
  nextPrayer,
  sehriIftar,
  liveConfig,
  dailyHadiths,
  onNavigate,
  onOpenGuide,
  onOpenCustomPage,
  onOpenHadithMenu,
  onOpenSurahVerse,
  qariId,
  favoriteDuaIds,
  learnedDuaIds,
  onToggleFavoriteDua,
  onToggleLearnedDua,
  isBookmarked,
  onToggleBookmark,
  onToast,
}) => {
  const [dashPrefs, setDashPrefs] = useState<HomeDashboardPrefs>(() =>
    loadHomeDashboardPrefs()
  );
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const handleUpdateDashPrefs = (next: HomeDashboardPrefs) => {
    setDashPrefs(next);
    saveHomeDashboardPrefs(next);
  };

  const handleResetDashPrefs = () => {
    const reset: HomeDashboardPrefs = { order: [...DEFAULT_HOME_ORDER], hidden: [] };
    handleUpdateDashPrefs(reset);
    onToast(lang === 'ur' ? 'ڈیش بورڈ ڈیفالٹ پر بحال ہو گیا' : 'Dashboard reset to default');
  };

  const now = new Date();
  const hijri = toHijri(now, hijriAdj);
  const locale = lang === 'ur' ? 'ur-PK' : 'en-GB';
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000
  );

  const todayHadith = dailyHadiths[dayOfYear % dailyHadiths.length] || dailyHadiths[0];
  const todayQuote = DAILY_QUOTES[dayOfYear % DAILY_QUOTES.length];
  const todayEvent = getIslamicEvent(hijri, lang);

  const announce = liveConfig.announce;
  const announceText = announce?.on
    ? lang === 'ur'
      ? announce.ur || announce.en
      : announce.en || announce.ur
    : '';

  // Custom admin pages only (respecting liveConfig.tiles hide flags)
  const hiddenTileSet = new Set(
    (liveConfig.tiles || []).filter((t) => t.hide).map((t) => t.id)
  );
  const customTiles: HomeTile[] = (liveConfig.pages || [])
    .filter((p) => !hiddenTileSet.has(p.id) && !hiddenTileSet.has(`cp:${p.id}`))
    .map((p) => ({
      id: `cp:${p.id}`,
      icon: p.icon || 'hadith',
      labelUr: p.ur || p.en || 'Page',
      labelEn: p.en || p.ur || 'Page',
      target: `cp:${p.id}`,
    }));

  const handleTileClick = (target: string) => {
    const [kind, val] = target.split(':');
    if (kind === 'g') {
      onOpenGuide(val);
    } else if (kind === 'cp') {
      onOpenCustomPage(val);
    } else {
      onNavigate(val as TabId);
    }
  };

  const hideMens = !!liveConfig.controls?.hideIbadaat;
  const hideRamadanBanner = !!liveConfig.controls?.hideRamadanBanner;
  const hidePrayer = !!liveConfig.controls?.hidePrayer;
  const hideDuas = !!liveConfig.controls?.hideDuas;
  const hideHadith = !!liveConfig.controls?.hideHadith;
  const hideQuran = !!liveConfig.controls?.hideQuran;
  const hideQibla = !!liveConfig.controls?.hideQibla;
  const hideTools = !!liveConfig.controls?.hideTools;

  const quickShortcuts: {
    id: TabId;
    icon: string;
    ur: string;
    en: string;
    hidden: boolean;
  }[] = [
    { id: 'quran', icon: 'quran', ur: 'قرآنِ مجید', en: 'Quran', hidden: hideQuran },
    { id: 'qibla', icon: 'compass', ur: 'قبلہ رخ', en: 'Qibla', hidden: hideQibla },
    { id: 'tasbeeh', icon: 'beads', ur: 'تسبیح', en: 'Tasbeeh', hidden: hideTools },
    { id: 'zakat', icon: 'zakat', ur: 'زکوٰۃ', en: 'Zakat', hidden: hideTools },
  ];
  const visibleShortcuts = quickShortcuts.filter((s) => !s.hidden);

  const userHiddenSet = useMemo(() => new Set(dashPrefs.hidden), [dashPrefs.hidden]);

  const adminHiddenSections: Partial<Record<HomeSectionId, boolean>> = {
    prayer: hidePrayer,
    inspiration: hideQuran && hideHadith,
    dailyDua: hideDuas,
    hadith: hideHadith,
    quickAccess: visibleShortcuts.length === 0 && hideMens,
  };

  const isSectionVisible = (id: HomeSectionId): boolean => {
    if (userHiddenSet.has(id) || adminHiddenSections[id]) return false;
    if (id === 'customPages' && customTiles.length === 0) return false;
    return true;
  };

  const renderPrayerWidget = () => {
    const urgent = Boolean(nextPrayer?.isWithinTenMin);
    const pct = Math.min(100, Math.max(0, Math.round(nextPrayer?.progressPct ?? 0)));

    return (
      <button
        key="prayer"
        type="button"
        onClick={() => onNavigate('namaz')}
        className={`w-full relative overflow-hidden rounded-2xl border bg-[var(--card)] p-4 sm:p-5 text-start transition-all active:scale-[0.99] space-y-3.5 ${
          urgent
            ? 'border-amber-500/60 bg-[color-mix(in_srgb,#f59e0b_7%,var(--card))]'
            : 'border-[var(--bd)] hover:border-[var(--pri)]/60'
        }`}
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                urgent
                  ? 'bg-amber-600 text-white'
                  : 'bg-[var(--pri)] text-[var(--on)]'
              }`}
            >
              <IconGlyph name="mosque" className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--mut)]">
                <span>{lang === 'ur' ? 'اگلی نماز' : 'Next Prayer'}</span>
                {locationLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate max-w-[170px]">{locationLabel}</span>
                  </>
                )}
              </div>
              <div className="flex items-baseline gap-2.5 flex-wrap mt-0.5">
                <span className="text-xl sm:text-2xl font-bold text-[var(--tx)] leading-tight">
                  {nextPrayer ? nextPrayer.label : '—'}
                </span>
                <span
                  className="text-sm font-semibold text-[var(--pri)] tabular-nums"
                  dir="ltr"
                >
                  {nextPrayer ? nextPrayer.time12 : '--:--'}
                </span>
              </div>
            </div>
          </div>

          {/* Live Countdown Timer */}
          <div className="text-end shrink-0 ms-auto">
            <div className="flex items-center justify-end gap-1 text-[11px] font-semibold text-[var(--mut)]">
              <Clock className="w-3.5 h-3.5 text-[var(--pri)]" />
              <span>
                {urgent
                  ? lang === 'ur'
                    ? 'قریب ہے'
                    : 'Starting soon'
                  : lang === 'ur'
                    ? 'باقی وقت'
                    : 'Countdown'}
              </span>
            </div>
            <div
              className={`text-2xl sm:text-[26px] font-bold tabular-nums tracking-tight leading-tight mt-0.5 ${
                urgent ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--tx)]'
              }`}
              dir="ltr"
            >
              {nextPrayer ? nextPrayer.countdown : '--:--:--'}
            </div>
          </div>
        </div>

        {/* Prayer Window Progress Bar */}
        <div className="space-y-1.5">
          <div
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={lang === 'ur' ? 'نماز کے وقت کی پیش رفت' : 'Prayer window progress'}
            className="h-2 w-full rounded-full bg-[var(--bd)] overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                urgent ? 'bg-amber-500' : 'bg-[var(--pri)]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--mut)]">
            <span className="tabular-nums">
              {lang === 'ur' ? `موجودہ وقت کا ${pct}% گزر چکا` : `${pct}% elapsed`}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--pri)]">
              <span>{lang === 'ur' ? 'مکمل اوقاتِ نماز' : 'All prayer times'}</span>
              {lang === 'ur' ? (
                <ChevronLeft className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </span>
          </div>
        </div>
      </button>
    );
  };

  const renderQuickAccessSection = () => (
    <section
      key="quickAccess"
      aria-label={lang === 'ur' ? 'فوری رسائی' : 'Quick Access'}
      className="space-y-2.5"
    >
      <h3 className="px-1 text-xs font-semibold text-[var(--mut)]">
        {lang === 'ur' ? 'فوری رسائی' : 'Quick Access'}
      </h3>

      {visibleShortcuts.length > 0 && (
        <div
          className={`grid gap-2.5 ${
            visibleShortcuts.length === 1
              ? 'grid-cols-1'
              : visibleShortcuts.length === 2
                ? 'grid-cols-2'
                : visibleShortcuts.length === 3
                  ? 'grid-cols-2 sm:grid-cols-3'
                  : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {visibleShortcuts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-3.5 py-3 text-start hover:border-[var(--pri)]/55 active:scale-[0.98] transition-all min-h-[54px]"
            >
              <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                <IconGlyph name={item.icon} className="w-[18px] h-[18px]" />
              </span>
              <span className="text-sm font-bold text-[var(--tx)] truncate whitespace-nowrap">
                {lang === 'ur' ? item.ur : item.en}
              </span>
            </button>
          ))}
        </div>
      )}

      {!hideMens && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('mens')}
            className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3 text-start hover:border-[var(--pri)]/55 active:scale-[0.985] transition-all min-h-[60px]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                <IconGlyph name="shield" className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <span className="block text-sm font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'مردوں کی رہنمائی' : "Men's Guide"}
                </span>
                <span className="block text-xs text-[var(--mut)] truncate">
                  {lang === 'ur'
                    ? 'فرائض، معاملات اور خاندانی ذمہ داریاں'
                    : 'Daily obligations, ethics & family duties'}
                </span>
              </div>
            </div>
            {lang === 'ur' ? (
              <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('womans')}
            className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3 text-start hover:border-[var(--pri)]/55 active:scale-[0.985] transition-all min-h-[60px]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--acc)_14%,transparent)] text-[var(--acc)] flex items-center justify-center shrink-0">
                <IconGlyph name="heart" className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <span className="block text-sm font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'خواتین کی رہنمائی' : "Women's Guide"}
                </span>
                <span className="block text-xs text-[var(--mut)] truncate">
                  {lang === 'ur'
                    ? 'عبادات، حقوق اور گھریلو رہنمائی'
                    : 'Worship, rights & family guidance'}
                </span>
              </div>
            </div>
            {lang === 'ur' ? (
              <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
            )}
          </button>
        </div>
      )}
    </section>
  );

  const renderCustomPagesSection = () => (
    <section
      key="customPages"
      aria-label={lang === 'ur' ? 'کسٹم صفحات' : 'Custom Pages'}
      className="space-y-2.5"
    >
      <h3 className="px-1 text-xs font-semibold text-[var(--mut)]">
        {lang === 'ur' ? 'خصوصی صفحات' : 'Featured Pages'}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {customTiles.map((tile) => (
          <button
            key={tile.id}
            type="button"
            onClick={() => handleTileClick(tile.target)}
            className="flex items-center gap-2.5 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-3.5 py-3 text-start hover:border-[var(--pri)]/55 active:scale-[0.98] transition-all min-h-[54px]"
          >
            <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              <IconGlyph name={tile.icon} className="w-[18px] h-[18px]" />
            </span>
            <span className="text-xs font-bold text-[var(--tx)] truncate">
              {lang === 'ur' ? tile.labelUr : tile.labelEn}
            </span>
          </button>
        ))}
      </div>
    </section>
  );

  const renderHadithCard = () => (
    <article
      key="hadith"
      className="relative rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 flex flex-col justify-between gap-3"
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-[var(--pri)]">
            {lang === 'ur' ? 'آج کی حدیث' : "Today's Hadith"}
          </h3>
          <div className="flex items-center gap-0.5 -m-2">
            {(() => {
              const bmId = makeHadithBookmarkId('daily', '', todayHadith.ar);
              const bookmarked = isBookmarked(bmId);
              const locSource = localizeRef(todayHadith.s, lang);
              return (
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      id: bmId,
                      type: 'hadith',
                      title: locSource,
                      arabic: todayHadith.ar,
                      translation: todayHadith.ur,
                      reference: locSource,
                      surahNumber: 0,
                      ayahNumber: 0,
                      bookId: '',
                      hadithNumber: '',
                    })
                  }
                  aria-pressed={bookmarked}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                    bookmarked
                      ? 'text-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)]'
                      : 'text-[var(--pri)] hover:bg-[var(--pri)]/10'
                  }`}
                  aria-label={
                    bookmarked
                      ? lang === 'ur'
                        ? 'بک مارک ہٹائیں'
                        : 'Remove bookmark'
                      : lang === 'ur'
                        ? 'حدیث بک مارک کریں'
                        : 'Bookmark hadith'
                  }
                >
                  <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
                </button>
              );
            })()}
            <button
              type="button"
              onClick={() =>
                shareArabicAndTranslation({
                  title: localizeRef(todayHadith.s, lang),
                  arabic: todayHadith.ar,
                  translation: todayHadith.ur,
                  reference: localizeRef(todayHadith.s, lang),
                  lang,
                  onToast,
                })
              }
              className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--pri)] hover:bg-[var(--pri)]/10 transition-colors"
              aria-label={lang === 'ur' ? 'حدیث شیئر کریں' : 'Share hadith'}
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenHadithMenu({
                  n: '',
                  ar: todayHadith.ar,
                  ur: todayHadith.ur,
                  g: '',
                  bk: '',
                  sec: '',
                  ref: localizeRef(todayHadith.s, lang),
                  url: '',
                })
              }
              className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--pri)] hover:bg-[var(--pri)]/10 transition-colors"
              aria-label="More options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>
        <p className="font-arabic text-[var(--tx)] mb-2">{todayHadith.ar}</p>
        <p className="font-urdu text-[var(--mut)]">{todayHadith.ur}</p>
      </div>
      <p className="text-xs font-medium text-[var(--acc)] pt-1">
        {localizeRef(todayHadith.s, lang)}
      </p>
    </article>
  );

  const renderWisdomCard = () => (
    <article
      key="wisdom"
      className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 flex flex-col justify-between gap-3"
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-[var(--pri)]">
            {lang === 'ur' ? 'آج کی نصیحت' : 'Daily Wisdom'}
          </h3>
          <button
            type="button"
            onClick={() =>
              shareArabicAndTranslation({
                title: lang === 'ur' ? 'آج کی نصیحت' : 'Daily Wisdom',
                arabic: '',
                translation: todayQuote[0],
                reference: localizeRef(todayQuote[1], lang),
                lang,
                onToast,
              })
            }
            className="w-10 h-10 -m-2 rounded-full flex items-center justify-center text-[var(--pri)] hover:bg-[var(--pri)]/10 transition-colors"
            aria-label={lang === 'ur' ? 'شیئر کریں' : 'Share quote'}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
        <p className="font-urdu text-[var(--tx)] leading-loose">{todayQuote[0]}</p>
      </div>
      <p className="text-xs font-medium text-[var(--acc)] pt-1">
        {localizeRef(todayQuote[1], lang)}
      </p>
    </article>
  );

  // Render configured visible sections in user-defined order (pairing adjacent Hadith + Wisdom)
  const orderedNodes: React.ReactNode[] = [];
  const visibleOrder = dashPrefs.order.filter(isSectionVisible);

  for (let i = 0; i < visibleOrder.length; i++) {
    const id = visibleOrder[i];
    const nextId = visibleOrder[i + 1];

    if (
      (id === 'hadith' && nextId === 'wisdom') ||
      (id === 'wisdom' && nextId === 'hadith')
    ) {
      orderedNodes.push(
        <div
          key="hadith-wisdom-pair"
          className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch"
        >
          {id === 'hadith' ? renderHadithCard() : renderWisdomCard()}
          {id === 'hadith' ? renderWisdomCard() : renderHadithCard()}
        </div>
      );
      i++;
      continue;
    }

    if (id === 'prayer') orderedNodes.push(renderPrayerWidget());
    else if (id === 'inspiration') {
      orderedNodes.push(
        <DailyInspirationCard
          key="inspiration"
          lang={lang}
          dayOfYear={dayOfYear}
          dailyHadiths={dailyHadiths}
          allowQuran={!hideQuran}
          allowHadith={!hideHadith}
          onOpenSurahVerse={onOpenSurahVerse}
          onOpenHadithMenu={onOpenHadithMenu}
          isBookmarked={isBookmarked}
          onToggleBookmark={onToggleBookmark}
          onToast={onToast}
        />
      );
    }
    else if (id === 'quickAccess') orderedNodes.push(renderQuickAccessSection());
    else if (id === 'customPages') orderedNodes.push(renderCustomPagesSection());
    else if (id === 'dailyDua') {
      orderedNodes.push(
        <DailyDuaWidget
          key="dailyDua"
          lang={lang}
          qariId={qariId}
          favoriteDuaIds={favoriteDuaIds}
          learnedDuaIds={learnedDuaIds}
          onToggleFavoriteDua={onToggleFavoriteDua}
          onToggleLearnedDua={onToggleLearnedDua}
          onOpenAllDuas={() => onOpenGuide('dua')}
          onToast={onToast}
        />
      );
    } else if (id === 'hadith') orderedNodes.push(renderHadithCard());
    else if (id === 'wisdom') orderedNodes.push(renderWisdomCard());
  }

  return (
    <div className="space-y-4">
      {announceText && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--acc)]/50 bg-[color-mix(in_srgb,var(--acc)_10%,var(--card))] p-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--acc)] text-white flex items-center justify-center shrink-0">
              <Star className="w-4 h-4" />
            </span>
            <p className="text-sm font-semibold text-[var(--tx)] leading-relaxed">{announceText}</p>
          </div>
          {(() => {
            const safeAnnounceUrl = sanitizeHttpUrl(announce?.link);
            return safeAnnounceUrl ? (
              <a
                href={safeAnnounceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                {lang === 'ur' ? 'کھولیں' : 'Open'}
              </a>
            ) : null;
          })()}
        </div>
      )}

      {/* Hijri Date Banner */}
      <button
        type="button"
        onClick={() => onNavigate('cal')}
        className="w-full relative overflow-hidden rounded-2xl text-white text-start px-5 py-4 flex flex-col justify-center gap-1.5 hero-pattern active:scale-[0.985] transition-transform"
        style={{
          background: 'linear-gradient(145deg, var(--g1), var(--g2))',
        }}
      >
        <div className="flex items-center justify-between gap-2 text-xs text-white/80 font-medium">
          <span>
            {now.toLocaleDateString(locale, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
          <span className="tabular-nums font-semibold" dir="ltr">
            {clockStr}
          </span>
        </div>

        <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#f3d58a] leading-tight text-balance">
          {hijri.d} {getHijriMonthName(hijri.m, lang)} {hijri.y}{' '}
          {lang === 'ur' ? 'ہجری' : 'AH'}
        </h2>

        {todayEvent && (
          <p className="text-xs font-medium text-white/95 truncate">{todayEvent}</p>
        )}
      </button>

      {/* Location + Customize Dashboard Action Bar */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--mut)] min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[var(--pri)] shrink-0" />
          <span className="truncate">{locationLabel}</span>
        </div>

        <button
          type="button"
          onClick={() => setCustomizeOpen(true)}
          className="pill-bar-track inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] active:scale-[0.98] transition-all min-h-[38px] whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--pri)] shrink-0" />
          <span>{lang === 'ur' ? 'ڈیش بورڈ ترتیب دیں' : 'Customize Dashboard'}</span>
        </button>
      </div>

      {/* Ramadan Mode Festive Countdown Banner */}
      {ramadanMode && !hideRamadanBanner && (
        <RamadanCountdownCard
          lang={lang}
          sehriIftar={sehriIftar}
          locationLabel={locationLabel}
          hijriAdj={hijriAdj}
          onOpenPrayer={() => onNavigate('namaz')}
          onToast={onToast}
        />
      )}

      {/* Android PWA Install Banner */}
      <PWAInstallButton lang={lang} variant="card" />

      {/* Dynamic User-Ordered Home Sections */}
      {orderedNodes.length > 0 ? (
        orderedNodes
      ) : (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-center space-y-3">
          <p className="text-sm text-[var(--mut)]">
            {lang === 'ur'
              ? 'ہوم اسکرین کے تمام سیکشن چھپے ہوئے ہیں۔ اپنی پسند کے سیکشن واپس لانے کے لیے ترتیب کھولیں۔'
              : 'All customizable sections are currently hidden. Open Customize Dashboard to show sections.'}
          </p>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[42px]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{lang === 'ur' ? 'ڈیش بورڈ ترتیب دیں' : 'Customize Dashboard'}</span>
          </button>
        </div>
      )}

      <DashboardCustomizeModal
        open={customizeOpen}
        lang={lang}
        prefs={dashPrefs}
        adminHiddenSections={adminHiddenSections}
        customPagesCount={customTiles.length}
        onChangePrefs={handleUpdateDashPrefs}
        onResetPrefs={handleResetDashPrefs}
        onClose={() => setCustomizeOpen(false)}
      />
    </div>
  );
};

export const YouTubeChannelView: React.FC<{
  lang: Lang;
  liveConfig: LiveConfig;
  onBack: () => void;
}> = ({ lang, liveConfig, onBack }) => {
  const ytUrl = sanitizeHttpUrl(liveConfig.profile?.yt) || YT_CHANNEL.url;
  const linktree = sanitizeHttpUrl(liveConfig.profile?.linktree) || YT_CHANNEL.linktree;

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
      >
        {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        {lang === 'ur' ? 'واپس' : 'Back'}
      </button>

      <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] overflow-hidden shadow-sm">
        <div
          className="h-32 sm:h-44 hero-pattern flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, var(--g1), var(--g2))' }}
        >
          <span className="font-display text-4xl font-bold text-[#f3d58a]">Islam01</span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-4 mb-4">
            <MasjidBrandLogo rounded className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-[var(--bd)] shadow-sm" />
            <div>
              <h2 className="text-2xl font-bold text-[var(--tx)]">{YT_CHANNEL.name}</h2>
              <p className="text-xs text-[var(--mut)]" dir="ltr">
                {YT_CHANNEL.handle} · {YT_CHANNEL.subs}{' '}
                {lang === 'ur' ? 'سبسکرائبرز' : 'subscribers'}
              </p>
            </div>
          </div>

          <p className="text-sm text-[var(--mut)] leading-relaxed mb-5" dir="auto">
            {lang === 'ur' ? YT_CHANNEL.descUr : YT_CHANNEL.desc}
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href={ytUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-bold text-white min-h-[44px]"
            >
              <ExternalLink className="w-4 h-4" />
              {lang === 'ur' ? 'سبسکرائب کریں' : 'Subscribe'}
            </a>
            <a
              href={linktree}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--bd)] bg-[var(--bg)] px-4 py-3 text-sm font-bold text-[var(--tx)] min-h-[44px]"
            >
              <ExternalLink className="w-4 h-4" />
              {lang === 'ur' ? 'تمام لنکس' : 'Linktree'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
