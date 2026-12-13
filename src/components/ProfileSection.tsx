import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  ExternalLink,
  FileDown,
  Heart,
  LogIn,
  LogOut,
  MailWarning,
  RefreshCw,
  ScrollText,
  Share2,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { DAILY_DUAS, getSurahName, SURAH_NAMES, YT_CHANNEL } from '../data/islamicData';
import type { BookmarkDraft } from '../hooks/useBookmarks';
import type { BookmarkItem, BookmarkType, Lang, LiveConfig } from '../types/islam01';
import { exportBookmarksPdfFile } from '../utils/bookmarksPdfExport';
import { localizeRef } from '../utils/localize';
import { shareArabicAndTranslation } from '../utils/share';
import { sanitizeHttpUrl } from '../utils/security';
import { MasjidBrandLogo } from './IconGlyph';

interface ProfileSectionProps {
  lang: Lang;
  view: 'profile' | 'about';
  user: FirebaseUser | null;
  isGuest: boolean;
  favourites: number[];
  favoriteDuaIds: string[];
  lastReadSurah: number | null;
  liveConfig: LiveConfig;
  bookmarks: BookmarkItem[];
  pendingBookmarkCount: number;
  pendingBookmarkIds: Set<string>;
  syncingBookmarks: boolean;
  canUseCloud: boolean;
  onOpenSurah: (idx: number) => void;
  onOpenBookmarkedVerse: (surahIdx: number, verseIdx: number) => void;
  onOpenBookmarkedHadithBook: (bookId: string) => void;
  onToggleBookmark: (draft: BookmarkDraft) => void;
  onFlushBookmarkQueue: () => void;
  onToggleFavDua: (id: string) => void;
  onBackToProfile: () => void;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
  isOwnerAdmin?: boolean;
  onOpenAdmin?: () => void;
  focusBookmarksNonce?: number;
  onToast: (msg: string) => void;
}

type SavedCollectionTab = 'bookmarks' | 'surahs' | 'duas';

export const ProfileSection: React.FC<ProfileSectionProps> = ({
  lang,
  view,
  user,
  isGuest,
  favourites,
  favoriteDuaIds,
  lastReadSurah,
  liveConfig,
  bookmarks,
  pendingBookmarkCount,
  pendingBookmarkIds,
  syncingBookmarks,
  canUseCloud,
  onOpenSurah,
  onOpenBookmarkedVerse,
  onOpenBookmarkedHadithBook,
  onToggleBookmark,
  onFlushBookmarkQueue,
  onToggleFavDua,
  onBackToProfile,
  onOpenAuth,
  onSignOut,
  onResendVerification,
  onRefreshVerification,
  isOwnerAdmin = false,
  onOpenAdmin,
  focusBookmarksNonce = 0,
  onToast,
}) => {
  const [verifyingBusy, setVerifyingBusy] = useState(false);
  const [savedTab, setSavedTab] = useState<SavedCollectionTab>('bookmarks');
  const [bmFilter, setBmFilter] = useState<'all' | BookmarkType>('all');
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (!focusBookmarksNonce || view !== 'profile') return;
    setSavedTab('bookmarks');
    const timer = setTimeout(() => {
      const el = document.getElementById('profile-bookmarks-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => clearTimeout(timer);
  }, [focusBookmarksNonce, view]);

  const filteredBookmarks = useMemo(() => {
    if (bmFilter === 'all') return bookmarks;
    return bookmarks.filter((bm) => bm.type === bmFilter);
  }, [bmFilter, bookmarks]);

  const handleExportBookmarksPdf = async () => {
    if (exportingPdf || filteredBookmarks.length === 0) return;
    setExportingPdf(true);
    try {
      await exportBookmarksPdfFile({
        bookmarks: filteredBookmarks,
        lang,
        scope: bmFilter,
      });
      onToast(lang === 'ur' ? 'بک مارکس کی پی ڈی ایف محفوظ ہو گئی' : 'Bookmarks exported to PDF');
    } catch {
      onToast(lang === 'ur' ? 'پی ڈی ایف تیار کرنے میں مسئلہ آیا' : 'Could not export PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  const savedDuas = useMemo(
    () => DAILY_DUAS.filter((d) => favoriteDuaIds.includes(d.id)),
    [favoriteDuaIds]
  );

  const ytUrl = sanitizeHttpUrl(liveConfig.profile?.yt) || YT_CHANNEL.url;
  const linktreeUrl = sanitizeHttpUrl(liveConfig.profile?.linktree) || YT_CHANNEL.linktree;
  const devName = liveConfig.profile?.name || 'Ahmad Raza';
  const devRole =
    liveConfig.profile?.role ||
    (lang === 'ur' ? 'ایپ ڈویلپر · Islam01' : 'App Developer · Islam01');

  if (view === 'about') {
    const aboutUr =
      liveConfig.profile?.about_ur ||
      'السلام علیکم! میرا نام احمد رضا ہے اور میں اس ایپ کا ڈویلپر ہوں۔\nIslam01 کا مقصد یہ ہے کہ قرآنِ پاک (اردو ترجمے کے ساتھ)، احادیث کی کتابیں، نماز کے اوقات، قبلہ، ہجری کیلنڈر، روزمرہ کی مسنون دعائیں اور نماز، وضو اور جنازے کا طریقہ ایک ہی جگہ آسانی سے مل جائے۔\nمیری کوشش ہے کہ یہ ایپ سادہ، تیز اور سب کے لیے مفید رہے۔ دعاؤں میں یاد رکھیے گا۔ جزاک اللہ خیراً';

    const aboutEn =
      liveConfig.profile?.about_en ||
      "Assalam-o-Alaikum! I'm Ahmad Raza, the developer of this app.\nIslam01 brings the Quran (with Urdu translation), Hadith books, prayer times, Qibla, Hijri calendar, daily masnoon duas, and guides for prayer, wudu and janaza together in one simple place.\nMy goal is to keep it simple, fast and useful for everyone. Keep me in your prayers. JazakAllah Khair.";

    return (
      <div className="space-y-4">
        <button
          onClick={onBackToProfile}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
        >
          {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {lang === 'ur' ? 'واپس' : 'Back'}
        </button>

        <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-6 text-center max-w-2xl mx-auto">
          <MasjidBrandLogo rounded className="w-24 h-24 mx-auto mb-3 border border-[var(--bd)]" />
          <h2 className="font-display text-3xl font-bold text-[var(--pri)]">{devName}</h2>
          <p className="text-sm text-[var(--mut)] mt-0.5">{devRole}</p>

          <div
            className={`mt-5 text-start space-y-3 text-sm leading-relaxed text-[var(--tx)] ${
              lang === 'ur' ? 'font-urdu' : ''
            }`}
          >
            {(lang === 'ur' ? aboutUr : aboutEn)
              .split(/\n+/)
              .filter(Boolean)
              .map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
          </div>

          <div className="flex flex-wrap gap-3 mt-6">
            <a
              href={ytUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-bold text-white min-h-[44px]"
            >
              <ExternalLink className="w-4 h-4" />
              {lang === 'ur' ? 'یوٹیوب' : 'YouTube'}
            </a>
            <a
              href={linktreeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--bd)] bg-[var(--bg)] px-4 py-3 text-sm font-bold text-[var(--tx)] min-h-[44px]"
            >
              <ExternalLink className="w-4 h-4" />
              {lang === 'ur' ? 'تمام لنکس' : 'Linktree'}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Essential User Account Header */}
      <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-14 h-14 rounded-full overflow-hidden border border-[var(--bd)] bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profile picture'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : user ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <UserCheck className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-base sm:text-lg text-[var(--tx)] truncate">
                {user
                  ? user.displayName || user.email?.split('@')[0] || 'Islam01 User'
                  : isGuest
                    ? lang === 'ur'
                      ? 'مہمان موڈ'
                      : 'Guest Account'
                    : lang === 'ur'
                      ? 'لاگ ان نہیں ہے'
                      : 'Not Signed In'}
              </div>
              <div className="text-xs text-[var(--mut)] truncate" dir="ltr">
                {user
                  ? user.email || (lang === 'ur' ? 'کلاؤڈ سنک فعال' : 'Cloud sync active')
                  : lang === 'ur'
                    ? 'کلاؤڈ سنک کے لیے لاگ ان کریں'
                    : 'Sign in to sync bookmarks across devices'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwnerAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--pri)]/40 bg-[var(--pri-soft)] text-xs font-bold text-[var(--pri)] hover:bg-[var(--pri)] hover:text-[var(--on)] transition-colors min-h-[42px] whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{lang === 'ur' ? 'ایڈمن' : 'Admin'}</span>
              </button>
            )}

            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onToast(lang === 'ur' ? 'لاگ آؤٹ ہو گیا' : 'Signed out');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold text-[var(--tx)] hover:border-red-500 min-h-[42px] whitespace-nowrap"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>{lang === 'ur' ? 'لاگ آؤٹ' : 'Sign Out'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[42px] whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>{lang === 'ur' ? 'لاگ ان' : 'Sign In'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Email verification notice only when signed in & unverified */}
        {user && !user.emailVerified && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5 text-xs text-[var(--tx)]">
              <MailWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {lang === 'ur'
                  ? 'کلاؤڈ سنک فعال کرنے کے لیے اپنے ای میل ان باکس میں موجود تصدیقی لنک پر کلک کریں۔'
                  : 'Verify your email address via the link sent to your inbox to enable cloud sync.'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={verifyingBusy}
                onClick={async () => {
                  setVerifyingBusy(true);
                  try {
                    const ok = await onRefreshVerification();
                    onToast(
                      ok
                        ? lang === 'ur'
                          ? 'ای میل تصدیق ہو گئی!'
                          : 'Email verified!'
                        : lang === 'ur'
                          ? 'ابھی تصدیق نہیں ہوئی۔'
                          : 'Not verified yet — check inbox.'
                    );
                  } finally {
                    setVerifyingBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[36px]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'تصدیق چیک کریں' : 'I Verified'}</span>
              </button>
              <button
                type="button"
                disabled={verifyingBusy}
                onClick={async () => {
                  setVerifyingBusy(true);
                  try {
                    await onResendVerification();
                    onToast(lang === 'ur' ? 'ای میل دوبارہ بھیج دی گئی' : 'Verification email resent');
                  } finally {
                    setVerifyingBusy(false);
                  }
                }}
                className="px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] min-h-[36px]"
              >
                {lang === 'ur' ? 'دوبارہ بھیجیں' : 'Resend Email'}
              </button>
            </div>
          </div>
        )}

        {/* Quick Clean Saved Counters */}
        <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-[var(--bd)] pt-3 border-t border-[var(--bd)]">
          <button
            type="button"
            onClick={() => setSavedTab('bookmarks')}
            className="py-1.5 px-2 text-center hover:bg-[var(--bg)] rounded-s-xl transition-colors"
          >
            <div className="text-lg font-bold text-[var(--tx)] tabular-nums">
              {bookmarks.length}
            </div>
            <div className="text-[11px] font-medium text-[var(--mut)]">
              {lang === 'ur' ? 'بک مارکس' : 'Bookmarks'}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSavedTab('surahs')}
            className="py-1.5 px-2 text-center hover:bg-[var(--bg)] transition-colors"
          >
            <div className="text-lg font-bold text-[var(--tx)] tabular-nums">
              {favourites.length}
            </div>
            <div className="text-[11px] font-medium text-[var(--mut)]">
              {lang === 'ur' ? 'پسندیدہ سورتیں' : 'Surahs'}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSavedTab('duas')}
            className="py-1.5 px-2 text-center hover:bg-[var(--bg)] rounded-e-xl transition-colors"
          >
            <div className="text-lg font-bold text-[var(--tx)] tabular-nums">
              {savedDuas.length}
            </div>
            <div className="text-[11px] font-medium text-[var(--mut)]">
              {lang === 'ur' ? 'محفوظ دعائیں' : 'Saved Duas'}
            </div>
          </button>
        </div>
      </div>

      {/* 2. Continue Reading Quran (if user has read a Surah) */}
      {lastReadSurah !== null && SURAH_NAMES[lastReadSurah] && (
        <button
          type="button"
          onClick={() => onOpenSurah(lastReadSurah)}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3.5 text-start hover:border-[var(--pri)]/60 active:scale-[0.99] transition-all min-h-[64px]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center text-xs font-bold tabular-nums shrink-0">
              {lastReadSurah + 1}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-medium text-[var(--mut)]">
                {lang === 'ur' ? 'آخری بار پڑھا گیا' : 'Continue Reading'}
              </div>
              <div className="font-bold text-sm text-[var(--tx)] truncate">
                {getSurahName(lastReadSurah, lang)}
              </div>
            </div>
          </div>
          {lang === 'ur' ? (
            <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
          )}
        </button>
      )}

      {/* 3. Unified Saved Collection */}
      <section
        id="profile-bookmarks-section"
        aria-labelledby="profile-saved-heading"
        className="space-y-3 scroll-mt-16"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
          <h3 id="profile-saved-heading" className="text-sm font-bold text-[var(--tx)]">
            {lang === 'ur' ? 'میرا محفوظ ذخیرہ' : 'Saved Collection'}
          </h3>

          <div
            role="tablist"
            aria-label={lang === 'ur' ? 'محفوظ ذخیرے کی اقسام' : 'Saved sections'}
            className="pill-bar-track inline-flex items-center p-1 gap-0.5"
          >
            {(
              [
                {
                  id: 'bookmarks',
                  ur: `بک مارکس (${bookmarks.length})`,
                  en: `Bookmarks (${bookmarks.length})`,
                },
                {
                  id: 'surahs',
                  ur: `سورتیں (${favourites.length})`,
                  en: `Surahs (${favourites.length})`,
                },
                {
                  id: 'duas',
                  ur: `دعائیں (${savedDuas.length})`,
                  en: `Duas (${savedDuas.length})`,
                },
              ] as const
            ).map((tab) => {
              const active = savedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSavedTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors duration-200 whitespace-nowrap min-h-[34px] tabular-nums ${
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
        </div>

        {/* Sub-filter & Export PDF bar when Bookmarks tab is active and has items */}
        {savedTab === 'bookmarks' && bookmarks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="pill-bar-track inline-flex items-center p-1 gap-0.5">
              {(
                [
                  { id: 'all', ur: 'سب', en: 'All' },
                  { id: 'quran', ur: 'قرآن', en: 'Quran' },
                  { id: 'hadith', ur: 'حدیث', en: 'Hadith' },
                ] as const
              ).map((f) => {
                const active = bmFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBmFilter(f.id)}
                    className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors duration-200 min-h-[34px] ${
                      active
                        ? 'pill-bar-thumb'
                        : 'text-[var(--mut)] hover:text-[var(--tx)]'
                    }`}
                  >
                    {lang === 'ur' ? f.ur : f.en}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={exportingPdf || filteredBookmarks.length === 0}
              onClick={handleExportBookmarksPdf}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[var(--pri)]/45 bg-[color-mix(in_srgb,var(--pri)_11%,transparent)] text-xs font-bold text-[var(--pri)] hover:bg-[var(--pri)] hover:text-[var(--on)] transition-colors min-h-[38px] disabled:opacity-50 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ur'
                  ? exportingPdf
                    ? 'پی ڈی ایف تیار ہو رہی ہے...'
                    : 'پی ڈی ایف محفوظ کریں'
                  : exportingPdf
                    ? 'Generating PDF...'
                    : 'Export PDF'}
              </span>
            </button>
          </div>
        )}

        {pendingBookmarkCount > 0 && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[var(--tx)] min-w-0 flex-1">
              <CloudOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {lang === 'ur'
                  ? `${pendingBookmarkCount} بک مارکس آف لائن محفوظ ہیں — انٹرنیٹ بحال ہونے پر کلاؤڈ سنک ہو جائیں گے۔`
                  : `${pendingBookmarkCount} bookmark${pendingBookmarkCount === 1 ? '' : 's'} queued offline — will sync automatically when online.`}
              </span>
            </div>
            {canUseCloud && (
              <button
                type="button"
                disabled={syncingBookmarks}
                onClick={onFlushBookmarkQueue}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[38px] disabled:opacity-60 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingBookmarks ? 'animate-spin' : ''}`} />
                <span>{lang === 'ur' ? 'سنک کریں' : 'Sync now'}</span>
              </button>
            )}
          </div>
        )}

        {/* Tab 1: Bookmarked Verses & Hadiths */}
        {savedTab === 'bookmarks' &&
          (filteredBookmarks.length === 0 ? (
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 text-center text-sm text-[var(--mut)]">
              {bookmarks.length === 0
                ? lang === 'ur'
                  ? 'ابھی کوئی آیت یا حدیث بک مارک نہیں کی گئی۔ قرآن یا حدیث پڑھتے وقت بک مارک دبائیں۔'
                  : 'No bookmarked verses or hadiths yet. Tap Bookmark while reading Quran or Hadith.'
                : lang === 'ur'
                  ? 'اس زمرے میں کوئی بک مارک نہیں۔'
                  : 'No bookmarks in this category.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredBookmarks.map((bm) => {
                const isPending = pendingBookmarkIds.has(bm.id);
                const canJumpQuran = bm.type === 'quran' && bm.surahNumber >= 1 && bm.ayahNumber >= 1;
                const canJumpHadith =
                  bm.type === 'hadith' && Boolean(bm.bookId) && bm.bookId !== 'daily';
                return (
                  <article
                    key={bm.id}
                    className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                          {bm.type === 'quran' ? (
                            <BookOpen className="w-4 h-4" />
                          ) : (
                            <ScrollText className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[var(--tx)] truncate">
                            {localizeRef(bm.title, lang)}
                          </div>
                          <div className="text-xs text-[var(--acc)] truncate">
                            {localizeRef(bm.reference, lang)}
                            {isPending
                              ? ` · ${lang === 'ur' ? 'آف لائن' : 'Queued offline'}`
                              : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            shareArabicAndTranslation({
                              title: bm.title,
                              arabic: bm.arabic,
                              translation: bm.translation,
                              reference: bm.reference,
                              lang,
                              onToast,
                            })
                          }
                          aria-label={lang === 'ur' ? 'شیئر کریں' : 'Share'}
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--mut)] hover:text-[var(--pri)] transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark({
                              id: bm.id,
                              type: bm.type,
                              title: bm.title,
                              arabic: bm.arabic,
                              translation: bm.translation,
                              reference: bm.reference,
                              surahNumber: bm.surahNumber,
                              ayahNumber: bm.ayahNumber,
                              bookId: bm.bookId,
                              hadithNumber: bm.hadithNumber,
                            })
                          }
                          aria-label={lang === 'ur' ? 'بک مارک ہٹائیں' : 'Remove bookmark'}
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-rose-500 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="font-arabic text-[var(--tx)] leading-loose text-end" dir="rtl">
                      {bm.arabic}
                    </p>
                    {bm.translation && (
                      <p
                        className={`text-xs leading-relaxed text-[var(--mut)] ${
                          lang === 'ur' ? 'font-urdu' : ''
                        }`}
                      >
                        {bm.translation}
                      </p>
                    )}

                    {(canJumpQuran || canJumpHadith) && (
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (canJumpQuran) {
                              onOpenBookmarkedVerse(bm.surahNumber - 1, bm.ayahNumber - 1);
                            } else if (canJumpHadith) {
                              onOpenBookmarkedHadithBook(bm.bookId);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold text-[var(--pri)] hover:border-[var(--pri)] min-h-[38px]"
                        >
                          <span>
                            {canJumpQuran
                              ? lang === 'ur'
                                ? 'آیت کھولیں'
                                : 'Open verse'
                              : lang === 'ur'
                                ? 'کتاب کھولیں'
                                : 'Open book'}
                          </span>
                          {lang === 'ur' ? (
                            <ChevronLeft className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ))}

        {/* Tab 2: Favourite Surahs */}
        {savedTab === 'surahs' &&
          (favourites.length === 0 ? (
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 text-center text-sm text-[var(--mut)]">
              {lang === 'ur' ? 'ابھی کوئی پسندیدہ سورت نہیں۔' : 'No favourite surahs yet.'}
            </div>
          ) : (
            <div className="space-y-2">
              {favourites.map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onOpenSurah(idx)}
                  className="w-full flex items-center gap-3 rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-3.5 text-start hover:border-[var(--pri)] transition-colors min-h-[58px]"
                >
                  <span className="w-9 h-9 rounded-full border border-[var(--acc)] text-[var(--acc)] flex items-center justify-center text-xs font-bold tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <span className="flex-1 font-bold text-sm text-[var(--tx)] truncate">
                    {getSurahName(idx, lang)}
                  </span>
                  <Heart className="w-5 h-5 text-rose-500 shrink-0" fill="currentColor" />
                </button>
              ))}
            </div>
          ))}

        {/* Tab 3: Saved Duas */}
        {savedTab === 'duas' &&
          (savedDuas.length === 0 ? (
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 text-center text-sm text-[var(--mut)]">
              {lang === 'ur' ? 'ابھی کوئی دعا محفوظ نہیں کی گئی۔' : 'No saved duas yet.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {savedDuas.map((dua) => (
                <article
                  key={dua.id}
                  className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[var(--tx)]">
                        {lang === 'ur' ? dua.titleUr : dua.titleEn}
                      </div>
                      <div className="text-xs text-[var(--acc)]">
                        {localizeRef(dua.source, lang)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavDua(dua.id)}
                      className="w-10 h-10 -m-1 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                      aria-label={lang === 'ur' ? 'پسندیدہ سے ہٹائیں' : 'Remove from favorites'}
                    >
                      <Heart className="w-5 h-5" fill="currentColor" />
                    </button>
                  </div>
                  <p className="font-arabic text-[var(--tx)]">{dua.ar}</p>
                  <p
                    className={
                      lang === 'ur'
                        ? 'font-urdu text-xs text-[var(--mut)]'
                        : 'text-xs text-[var(--mut)]'
                    }
                  >
                    {lang === 'ur' ? dua.ur : dua.en}
                  </p>
                </article>
              ))}
            </div>
          ))}
      </section>
    </div>
  );
};
