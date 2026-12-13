import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  AlarmClock,
  Baby,
  Bell,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { AdminSection } from './components/AdminSection';
import { AuthScreen } from './components/AuthScreen';
import { ForMensSection } from './components/ForMensSection';
import { ForWomansSection } from './components/ForWomansSection';
import { HadithActionSheet } from './components/HadithActionSheet';
import { HadithSection } from './components/HadithSection';
import { HadithShareCardModal } from './components/HadithShareCardModal';
import { HomeSection, YouTubeChannelView } from './components/HomeSection';
import { IbadaatSection } from './components/IbadaatSection';
import { IconGlyph, MasjidBrandLogo } from './components/IconGlyph';
import { KidsModeSection } from './components/KidsModeSection';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { PrayerSection } from './components/PrayerSection';
import { ProfileSection } from './components/ProfileSection';
import { QuickSearchModal } from './components/QuickSearchModal';
import { QuranSection } from './components/QuranSection';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ToolsSection } from './components/ToolsSection';
import { DAILY_HADITHS } from './data/islamicData';
import { isVerifiedOwnerAdmin, subscribeGlobalAppConfig } from './firebase';
import { useAuthProfile, type CloudProfileSyncPayload } from './hooks/useAuthProfile';
import { useBookmarks } from './hooks/useBookmarks';
import { usePrayerTimes } from './hooks/usePrayerTimes';
import type {
  CustomPage,
  HadithItem,
  Lang,
  LiveConfig,
  SkinId,
  TabId,
  ThemeMode,
} from './types/islam01';
import { GlassySidebarV5 } from './components/GlassySidebarV5';
import { IosDockNav } from './components/IosDockNav';
import { triggerHaptic } from './utils/haptics';
import { getStore, setStore } from './utils/storage';
import {
  clampFontSize,
  clampHijriAdj,
  safeJsonParse,
  sanitizeArabicFont,
  sanitizeIdList,
  sanitizeLiveConfig,
  sanitizeSurahFavourites,
} from './utils/security';

const MAIN_NAV: {
  id: string;
  tab: TabId;
  icon: string;
  ur: string;
  en: string;
  tabs: TabId[];
}[] = [
  { id: 'quran', tab: 'qlist', icon: 'quran', ur: 'قرآن', en: 'Quran', tabs: ['qlist', 'quran'] },
  { id: 'hadith', tab: 'hbooks', icon: 'hadith', ur: 'حدیث', en: 'Hadith', tabs: ['hbooks', 'hadith'] },
  { id: 'home', tab: 'home', icon: 'home', ur: 'ہوم', en: 'Home', tabs: ['home', 'namaz', 'ytc', 'cpage'] },
  { id: 'ibadaat', tab: 'ib', icon: 'kaaba', ur: 'عبادات', en: 'Worship', tabs: ['ib', 'guide', 'mens', 'womans'] },
  {
    id: 'more',
    tab: 'more',
    icon: 'more',
    ur: 'مزید',
    en: 'More',
    tabs: ['more', 'cal', 'events', 'qibla', 'tasbeeh', 'zakat'],
  },
];

const TAB_ORDER: Record<TabId, number> = {
  qlist: 0,
  quran: 1,
  hbooks: 2,
  hadith: 3,
  home: 4,
  namaz: 5,
  ytc: 6,
  cpage: 7,
  ib: 8,
  guide: 9,
  mens: 10,
  womans: 11,
  more: 12,
  cal: 13,
  events: 14,
  qibla: 15,
  tasbeeh: 16,
  zakat: 17,
  profile: 18,
  about: 19,
  admin: 20,
  auth: 21,
};

export default function App() {
  const [lang, setLangState] = useState<Lang>(() => (getStore('ul') === 'en' ? 'en' : 'ur'));
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = getStore('theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [skin, setSkinState] = useState<SkinId>(() => {
    const saved = getStore('skin') as SkinId | null;
    return saved && ['emerald', 'sapphire', 'midnight', 'amethyst'].includes(saved)
      ? saved
      : 'emerald';
  });
  const [ramadanMode, setRamadanModeState] = useState<boolean>(
    () => getStore('ramadan_mode') === '1'
  );

  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const saved = getStore('tab') as TabId | null;
    return saved && saved !== 'admin' ? saved : 'home';
  });
  const [prevTab, setPrevTab] = useState<TabId>('ib');
  const [hasNavigated, setHasNavigated] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const [hijriAdj, setHijriAdjState] = useState<number>(() => {
    const saved = getStore('adj');
    if (saved === null) {
      return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Karachi' ? -1 : 0;
    }
    return clampHijriAdj(saved, 0);
  });

  const [translationLang, setTranslationLangState] = useState<string>(() => getStore('tl') || 'ur');
  const [arabicFont, setArabicFontState] = useState<string>(() =>
    sanitizeArabicFont(getStore('fa2'))
  );
  const [fontSize, setFontSizeState] = useState<number>(() => clampFontSize(getStore('fs')));
  const [qariId, setQariIdState] = useState<string>(() => getStore('rc') || 'alafasy');
  const [transAudioId, setTransAudioIdState] = useState<string>(() => getStore('tc') || 'off');

  const [favourites, setFavouritesState] = useState<number[]>(() => {
    const raw = getStore('fv');
    const parsed = raw ? safeJsonParse<unknown>(raw) : null;
    return sanitizeSurahFavourites(parsed);
  });
  const [favoriteDuaIds, setFavoriteDuaIdsState] = useState<string[]>(() => {
    const raw = getStore('fv_duas');
    const parsed = raw ? safeJsonParse<unknown>(raw) : null;
    return sanitizeIdList(parsed, 60);
  });
  const [learnedDuaIds, setLearnedDuaIdsState] = useState<string[]>(() => {
    const raw = getStore('learned_duas');
    const parsed = raw ? safeJsonParse<unknown>(raw) : null;
    return sanitizeIdList(parsed, 60);
  });
  const [lastReadSurah, setLastReadSurahState] = useState<number | null>(() => {
    const raw = getStore('lastS');
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 113 ? n : null;
  });

  const [selectedBookId, setSelectedBookId] = useState<string>(() => getStore('hbk') || 'bukhari');
  const [guideId, setGuideId] = useState<string>(() => getStore('gk') || 'namaz');
  const [customPageId, setCustomPageId] = useState<string>('');

  const [liveConfig, setLiveConfig] = useState<LiveConfig>(() => {
    const raw = getStore('cfg');
    const parsed = raw ? safeJsonParse<unknown>(raw) : null;
    return parsed ? sanitizeLiveConfig(parsed) : {};
  });

  const [actionSheetItem, setActionSheetItem] = useState<HadithItem | null>(null);
  const [shareCardItem, setShareCardItem] = useState<HadithItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [focusBookmarksNonce, setFocusBookmarksNonce] = useState(0);
  const [toastMsg, setToastMsg] = useState<string>('');
  const [showSplash, setShowSplash] = useState(true);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [quranJumpTarget, setQuranJumpTarget] = useState<{
    surahIdx: number;
    verseIdx: number;
    nonce: number;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  const applyCloudState = useCallback((patch: Partial<CloudProfileSyncPayload>) => {
    if (patch.preferredLang === 'ur' || patch.preferredLang === 'en') {
      setLangState(patch.preferredLang);
    }
    if (Array.isArray(patch.favourites)) {
      setFavouritesState(patch.favourites);
      setStore('fv', JSON.stringify(patch.favourites));
    }
    if (Array.isArray(patch.favoriteDuaIds)) {
      setFavoriteDuaIdsState(patch.favoriteDuaIds);
      setStore('fv_duas', JSON.stringify(patch.favoriteDuaIds));
    }
    if (Array.isArray(patch.learnedDuaIds)) {
      setLearnedDuaIdsState(patch.learnedDuaIds);
      setStore('learned_duas', JSON.stringify(patch.learnedDuaIds));
    }
  }, []);

  const authProfile = useAuthProfile({
    lang,
    favourites,
    favoriteDuaIds,
    learnedDuaIds,
    onApplyCloudState: applyCloudState,
  });

  const isOwnerAdmin = isVerifiedOwnerAdmin(authProfile.user);

  const bookmarkStore = useBookmarks({
    authReady: authProfile.authReady,
    user: authProfile.user,
    lang,
    appMode: authProfile.appMode,
    favourites,
    favoriteDuaIds,
    qaidaCompletedLessons: authProfile.qaidaCompletedLessons,
    onToast: showToast,
  });

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 1400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNotifMenuOpen(false);
        setQuickSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape' && notifMenuOpen) {
        setNotifMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifMenuOpen]);

  // Apply lang, dir, themeMode, skin, and font CSS vars to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ur' ? 'rtl' : 'ltr';
    setStore('ul', lang);
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', themeMode === 'dark');
    setStore('theme', themeMode);
  }, [themeMode]);

  useEffect(() => {
    const root = document.documentElement;
    const controls = liveConfig.controls;
    const effectiveSkin =
      controls?.forceDefaultSkin && liveConfig.skin
        ? (liveConfig.skin as SkinId)
        : (getStore('skin') as SkinId) || (liveConfig.skin as SkinId) || skin;
    if (!effectiveSkin || effectiveSkin === 'emerald') {
      delete root.dataset.skin;
    } else {
      root.dataset.skin = effectiveSkin;
    }
  }, [skin, liveConfig.skin, liveConfig.controls]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.ux = 'spatial';
    setStore('ux', 'spatial');
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (ramadanMode) {
      root.dataset.ramadan = '1';
    } else {
      delete root.dataset.ramadan;
    }
    setStore('ramadan_mode', ramadanMode ? '1' : '0');
  }, [ramadanMode]);

  useEffect(() => {
    const root = document.documentElement;
    const safeFont = sanitizeArabicFont(arabicFont);
    const safeSize = clampFontSize(fontSize);
    root.style.setProperty('--fa', `"${safeFont}", "Scheherazade New", serif`);
    root.style.setProperty('--fs', `${safeSize}px`);
  }, [arabicFont, fontSize]);

  // Fetch & sanitize static fallback content.json + subscribe to live Firestore /appConfig/global
  const loadLiveConfig = useCallback(async () => {
    if (
      typeof window !== 'undefined' &&
      window.location.protocol !== 'http:' &&
      window.location.protocol !== 'https:'
    ) {
      return;
    }
    try {
      const res = await fetch(`/content.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const raw = await res.json();
        const sanitized = sanitizeLiveConfig(raw);
        setLiveConfig((prev) => {
          // Prefer newer timestamp or existing cloud config if already loaded
          if (prev.updated && (!sanitized.updated || prev.updated > sanitized.updated)) {
            return prev;
          }
          setStore('cfg', JSON.stringify(sanitized));
          return sanitized;
        });
      }
    } catch {
      // keep cached config
    }
  }, []);

  useEffect(() => {
    setStore('adm', '');
    void loadLiveConfig();
    const id = setInterval(loadLiveConfig, 300000);
    const unsubGlobal = subscribeGlobalAppConfig((cloudCfg) => {
      setStore('cfg', JSON.stringify(cloudCfg));
      setLiveConfig(cloudCfg);
    });
    return () => {
      clearInterval(id);
      unsubGlobal();
    };
  }, [loadLiveConfig]);

  // Apply default language if user has not manually chosen one yet
  useEffect(() => {
    const defLang = liveConfig.controls?.defaultLang;
    if ((defLang === 'ur' || defLang === 'en') && !getStore('ul')) {
      setLangState(defLang);
    }
  }, [liveConfig.controls?.defaultLang]);

  // Guard: non-owners cannot stay on admin tab
  useEffect(() => {
    if (authProfile.authReady && activeTab === 'admin' && !isOwnerAdmin) {
      setActiveTab('home');
      setStore('tab', 'home');
    }
  }, [authProfile.authReady, activeTab, isOwnerAdmin]);

  const effectiveHijriAdj = useMemo(() => {
    const savedAdj = getStore('adj');
    const hasManualAdj = savedAdj !== null && savedAdj !== '';
    if (hasManualAdj) return hijriAdj;
    return liveConfig.controls?.hijriOffset ?? hijriAdj;
  }, [hijriAdj, liveConfig.controls?.hijriOffset]);

  const adminControls = liveConfig.controls || {};

  const visibleMainNav = useMemo(() => {
    return MAIN_NAV.filter((item) => {
      if (item.id === 'quran' && adminControls.hideQuran) return false;
      if (item.id === 'hadith' && adminControls.hideHadith) return false;
      if (item.id === 'ibadaat' && adminControls.hideIbadaat) return false;
      if (item.id === 'more' && adminControls.hideTools && adminControls.hideQibla) return false;
      return true;
    });
  }, [
    adminControls.hideQuran,
    adminControls.hideHadith,
    adminControls.hideIbadaat,
    adminControls.hideTools,
    adminControls.hideQibla,
  ]);

  const hiddenSidebarTabs = useMemo<TabId[]>(() => {
    const out: TabId[] = [];
    if (adminControls.hidePrayer) out.push('namaz');
    if (adminControls.hideQibla) out.push('qibla');
    if (adminControls.hideTools) out.push('cal', 'events', 'tasbeeh', 'zakat');
    if (adminControls.hideIbadaat) out.push('mens', 'womans', 'ib', 'guide');
    if (adminControls.hideQuran) out.push('qlist', 'quran');
    if (adminControls.hideHadith) out.push('hbooks', 'hadith');
    return out;
  }, [
    adminControls.hidePrayer,
    adminControls.hideQibla,
    adminControls.hideTools,
    adminControls.hideIbadaat,
    adminControls.hideQuran,
    adminControls.hideHadith,
  ]);

  // Auto-redirect out of any section disabled globally via Firestore adminControls
  useEffect(() => {
    if (hiddenSidebarTabs.includes(activeTab)) {
      setActiveTab('home');
      setStore('tab', 'home');
    }
  }, [activeTab, hiddenSidebarTabs]);

  // Clear Admin Gate session unlock when signing out or non-owner
  useEffect(() => {
    if (!isOwnerAdmin) {
      try {
        sessionStorage.removeItem('islam01_admin_gate_uid');
      } catch {
        // ignore
      }
    }
  }, [isOwnerAdmin]);

  const globalPrayerOffsets = useMemo(
    () => liveConfig.prayerOff || {},
    [liveConfig.prayerOff]
  );

  const prayer = usePrayerTimes(lang, globalPrayerOffsets);

  const navigate = useCallback(
    (nextTab: TabId) => {
      if (nextTab === 'admin' && !isOwnerAdmin) return;
      if (hiddenSidebarTabs.includes(nextTab)) return;
      if (nextTab !== activeTab) {
        setHasNavigated(true);
        setPrevTab(activeTab);
        setActiveTab(nextTab);
        setStore('tab', nextTab);
        window.scrollTo(0, 0);
      }
    },
    [activeTab, hiddenSidebarTabs, isOwnerAdmin]
  );

  const slideOffsetX = useMemo(() => {
    if (shouldReduceMotion || !hasNavigated) return 0;
    const rawDir = (TAB_ORDER[activeTab] ?? 0) >= (TAB_ORDER[prevTab] ?? 0) ? 1 : -1;
    const rtlAdjusted = lang === 'ur' ? -rawDir : rawDir;
    return rtlAdjusted * 16;
  }, [activeTab, hasNavigated, lang, prevTab, shouldReduceMotion]);

  const openGuide = (id: string) => {
    setGuideId(id);
    setStore('gk', id);
    navigate('guide');
  };

  const openSurah = (idx: number) => {
    setLastReadSurahState(idx);
    setStore('lastS', String(idx));
    setStore('sur', String(idx));
    navigate('quran');
  };

  const openSurahVerse = (surahIdx: number, verseIdx: number) => {
    setLastReadSurahState(surahIdx);
    setStore('lastS', String(surahIdx));
    setStore('sur', String(surahIdx));
    setQuranJumpTarget({ surahIdx, verseIdx, nonce: Date.now() });
    navigate('quran');
  };

  const changeLang = useCallback(
    (nextLang: Lang) => {
      setLangState(nextLang);
      const syncedTrans = nextLang === 'ur' ? 'ur' : 'en';
      setTranslationLangState(syncedTrans);
      setStore('tl', syncedTrans);
      void authProfile.syncToFirestore({ preferredLang: nextLang });
    },
    [authProfile]
  );

  const toggleRamadanMode = useCallback(() => {
    setRamadanModeState((prev) => {
      const next = !prev;
      showToast(
        next
          ? lang === 'ur'
            ? 'رمضان موڈ فعال ہو گیا — رمضان مبارک!'
            : 'Ramadan Mode enabled — Ramadan Mubarak!'
          : lang === 'ur'
            ? 'رمضان موڈ بند کر دیا گیا'
            : 'Ramadan Mode turned off'
      );
      return next;
    });
  }, [lang, showToast]);

  const effectiveTranslationLang =
    lang === 'ur'
      ? ['ur', 'pa', 'ar'].includes(translationLang)
        ? translationLang
        : 'ur'
      : translationLang;

  const toggleFav = (idx: number) => {
    setFavouritesState((prev) => {
      const exists = prev.includes(idx);
      const next = exists ? prev.filter((x) => x !== idx) : [...prev, idx];
      setStore('fv', JSON.stringify(next));
      void authProfile.syncToFirestore({ favourites: next });
      return next;
    });
  };

  const toggleFavDua = (id: string) => {
    setFavoriteDuaIdsState((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      setStore('fv_duas', JSON.stringify(next));
      void authProfile.syncToFirestore({ favoriteDuaIds: next });
      showToast(
        exists
          ? lang === 'ur'
            ? 'دعا پسندیدہ سے ہٹا دی گئی'
            : 'Removed from favorite Duas'
          : lang === 'ur'
            ? 'دعا پسندیدہ میں محفوظ ہو گئی'
            : 'Saved Dua to favorites'
      );
      return next;
    });
  };

  const toggleLearnedDua = (id: string) => {
    setLearnedDuaIdsState((prev) => {
      const exists = prev.includes(id);
      const next = (exists ? prev.filter((x) => x !== id) : [...prev, id]).slice(0, 60);
      setStore('learned_duas', JSON.stringify(next));
      void authProfile.syncToFirestore({ learnedDuaIds: next });
      showToast(
        exists
          ? lang === 'ur'
            ? 'دعا یاد شدہ فہرست سے ہٹا دی گئی'
            : 'Unmarked Dua as learned'
          : lang === 'ur'
            ? 'ماشاءاللہ! دعا یاد شدہ فہرست میں شامل ہو گئی'
            : 'Marked Dua as learned'
      );
      return next;
    });
  };

  const changeFontSize = (delta: number) => {
    setFontSizeState((prev) => {
      const next = Math.min(48, Math.max(18, prev + delta));
      setStore('fs', String(next));
      return next;
    });
  };

  const dailyHadiths = useMemo(
    () => [...DAILY_HADITHS, ...(liveConfig.daily || [])],
    [liveConfig.daily]
  );

  // Touch swipe navigation on mobile between main tabs
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (
      e.touches.length !== 1 ||
      target.closest('input, select, textarea, button, a')
    ) {
      touchStartRef.current = null;
      return;
    }
    const p = e.touches[0];
    touchStartRef.current = { x: p.clientX, y: p.clientY, t: Date.now() };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    if (
      Math.abs(dx) < 85 ||
      Math.abs(dx) < Math.abs(dy) * 1.8 ||
      Date.now() - start.t > 700
    ) {
      return;
    }
    const activeNavIdx = visibleMainNav.findIndex((n) => n.tabs.includes(activeTab));
    if (activeNavIdx < 0) return;
    const dir = lang === 'ur' ? (dx > 0 ? 1 : -1) : dx < 0 ? 1 : -1;
    const nextIdx = activeNavIdx + dir;
    if (nextIdx >= 0 && nextIdx < visibleMainNav.length) {
      navigate(visibleMainNav[nextIdx].tab);
    }
  };

  const segGroup =
    (activeTab === 'home' || activeTab === 'namaz') && !adminControls.hidePrayer
      ? [
          { tab: 'home' as TabId, icon: 'home', ur: 'ہوم', en: 'Home' },
          { tab: 'namaz' as TabId, icon: 'mosque', ur: 'نماز', en: 'Prayer' },
        ]
      : (activeTab === 'cal' || activeTab === 'events') && !adminControls.hideTools
        ? [
            { tab: 'cal' as TabId, icon: 'calendar', ur: 'کیلنڈر', en: 'Calendar' },
            { tab: 'events' as TabId, icon: 'star', ur: 'اسلامی ایام', en: 'Events' },
          ]
        : (activeTab === 'ib' || activeTab === 'mens' || activeTab === 'womans') &&
            !adminControls.hideIbadaat
          ? [
              { tab: 'ib' as TabId, icon: 'kaaba', ur: 'عبادات', en: 'Worship' },
              { tab: 'mens' as TabId, icon: 'shield', ur: "For Men's", en: "For Men's" },
              { tab: 'womans' as TabId, icon: 'heart', ur: 'For Women', en: 'For Women' },
            ]
          : null;

  const customPage: CustomPage | undefined = (liveConfig.pages || []).find(
    (p) => p.id === customPageId
  );

  const splashOverlay = showSplash ? (
    <div
      onClick={() => setShowSplash(false)}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 text-[#f3d58a] transition-opacity duration-500 cursor-pointer"
      style={{
        background: 'radial-gradient(circle at 50% 38%, #0f6b62, #07243a 70%)',
      }}
    >
      <div className="flex items-center justify-center drop-shadow-2xl">
        <MasjidBrandLogo className="w-36 h-36 rounded-3xl ring-2 ring-[#f3d58a]/75 shadow-2xl" />
      </div>
      <h2 className="font-display text-4xl font-bold tracking-wide">Islam01</h2>
      <p className="font-display text-xl opacity-90">بِسْمِ اللّٰهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
    </div>
  ) : null;

  const shouldShowAuthScreen =
    activeTab === 'auth' ||
    (authProfile.authReady && !authProfile.user && !authProfile.entryChosen);

  if (shouldShowAuthScreen) {
    return (
      <>
        {splashOverlay}
        <AuthScreen
          lang={lang}
          themeMode={themeMode}
          canGoBack={activeTab === 'auth' && (Boolean(authProfile.user) || authProfile.entryChosen)}
          authLoading={authProfile.authLoading}
          emailPasswordDisabledNotice={authProfile.emailPasswordDisabledNotice}
          onBack={() =>
            navigate(prevTab && prevTab !== 'auth' ? prevTab : 'home')
          }
          onSetLang={changeLang}
          onToggleTheme={() =>
            setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          onSignInEmail={async (em, pw) => {
            await authProfile.signInWithEmail(em, pw);
            if (activeTab === 'auth') navigate('home');
          }}
          onSignUpEmail={async (name, em, pw) => {
            await authProfile.signUpWithEmail(name, em, pw);
            if (activeTab === 'auth') navigate('home');
          }}
          onSignInGoogle={async () => {
            await authProfile.signInWithGoogle();
            if (activeTab === 'auth') navigate('home');
          }}
          onResetPassword={authProfile.resetPassword}
          onEnterGuest={(mode) => {
            authProfile.enterGuestMode(mode);
            if (activeTab === 'auth') navigate('home');
            showToast(
              mode === 'kids'
                ? lang === 'ur'
                  ? 'بچوں کا موڈ فعال ہو گیا'
                  : 'Kids Mode enabled'
                : lang === 'ur'
                  ? 'مہمان موڈ فعال ہے'
                  : 'Guest Mode active'
            );
          }}
          onToast={showToast}
        />
        {toastMsg && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#0a2f4a] text-white px-5 py-2.5 text-xs font-semibold shadow-xl whitespace-nowrap">
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  if (adminControls.maintenanceMode && !isOwnerAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-5 bg-[var(--bg)] text-[var(--tx)]">
        {splashOverlay}
        <div className="max-w-md w-full rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-6 sm:p-8 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-[var(--pri-soft)] text-[var(--pri)] flex items-center justify-center mx-auto">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-[var(--tx)]">
            {lang === 'ur' ? 'ایپ مینٹیننس موڈ میں ہے' : 'App Under Maintenance'}
          </h1>
          <p className="text-sm text-[var(--mut)] leading-relaxed">
            {lang === 'ur'
              ? adminControls.maintenanceUr ||
                'ایپ میں اپڈیٹ جاری ہے، براہِ کرم تھوڑی دیر بعد دوبارہ چیک کریں۔'
              : adminControls.maintenanceEn ||
                'App maintenance is in progress. Please check back shortly.'}
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="w-full py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--mut)] hover:text-[var(--tx)]"
            >
              {lang === 'ur' ? 'مالک (Owner) لاگ ان' : 'Owner Sign In'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authProfile.appMode === 'kids' && !adminControls.hideKids) {
    return (
      <>
        {splashOverlay}
        <KidsModeSection
          lang={lang}
          themeMode={themeMode}
          hijriAdj={effectiveHijriAdj}
          ramadanMode={ramadanMode}
          sehriIftar={prayer.sehriIftar}
          locationLabel={prayer.locationLabel}
          userName={authProfile.user?.displayName || authProfile.user?.email?.split('@')[0]}
          isGuest={!authProfile.user}
          completedLessons={authProfile.qaidaCompletedLessons}
          onToggleLessonComplete={authProfile.toggleQaidaLessonComplete}
          onSetLang={changeLang}
          onToggleTheme={() =>
            setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          onToggleRamadanMode={toggleRamadanMode}
          onExitKidsMode={() => authProfile.switchAppMode('standard')}
          onOpenAuth={() => {
            authProfile.switchAppMode('standard');
            navigate('auth');
          }}
          onToast={showToast}
        />
        <OfflineIndicator lang={lang} />
        {toastMsg && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#0a2f4a] text-white px-5 py-2.5 text-xs font-semibold shadow-xl whitespace-nowrap">
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className="min-h-screen text-[var(--tx)] lg:ps-[268px]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {isOwnerAdmin && adminControls.maintenanceMode && (
        <div className="bg-amber-500/15 border-b border-amber-500/35 text-amber-950 dark:text-amber-200 px-4 py-2 text-xs flex items-center justify-between gap-2 sticky top-0 z-50">
          <span className="font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ur'
                ? 'مینٹیننس موڈ آن ہے (صرف آپ کو ایپ نظر آ رہی ہے)'
                : 'Maintenance Mode is ACTIVE (users see maintenance notice)'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px] shrink-0"
          >
            {lang === 'ur' ? 'ایڈمن کھولیں' : 'Admin'}
          </button>
        </div>
      )}

      {splashOverlay}

      {/* Desktop Persistent Sidebar Rail */}
      <GlassySidebarV5
        lang={lang}
        activeTab={activeTab}
        mainNav={visibleMainNav}
        hiddenTabs={hiddenSidebarTabs}
        hideKids={Boolean(adminControls.hideKids)}
        isOwnerAdmin={isOwnerAdmin}
        onOpenAdmin={() => navigate('admin')}
        userName={
          authProfile.user
            ? authProfile.user.displayName || authProfile.user.email?.split('@')[0] || null
            : null
        }
        userEmail={authProfile.user?.email || null}
        userPhotoUrl={authProfile.user?.photoURL || null}
        emailVerified={Boolean(authProfile.user?.emailVerified)}
        onNavigate={navigate}
        onOpenKidsMode={() => authProfile.switchAppMode('kids')}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Top Sticky App Bar (Native Android Material-3 Top Bar) */}
      <header className="sticky top-0 z-30 h-14 px-2.5 sm:px-6 flex items-center justify-between gap-2 android-top-bar">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              setNotifMenuOpen(false);
              setSettingsOpen(true);
            }}
            aria-label={lang === 'ur' ? 'مزید اختیارات اور سیٹنگز مینو' : 'Open More Options menu'}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--tx)] hover:bg-[var(--pri)]/10 active:scale-95 transition-all shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 lg:hidden active:opacity-80 transition-opacity rounded-xl pe-1"
          >
            <MasjidBrandLogo className="w-8 h-8 rounded-xl border border-[var(--bd)]" />
            <span className="font-display text-xl sm:text-2xl font-bold text-[var(--pri)] tracking-tight">
              Islam01
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Desktop Quick Language, Theme & Kids controls */}
          <div className="hidden lg:flex items-center gap-1.5 me-1">
            {!adminControls.hideKids && (
              <button
                type="button"
                onClick={() => authProfile.switchAppMode('kids')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--acc)]/35 bg-[color-mix(in_srgb,var(--acc)_10%,var(--card))] text-xs font-bold text-[var(--acc)] hover:border-[var(--acc)] active:scale-95 transition-all min-h-[38px] whitespace-nowrap shrink-0"
                aria-label={lang === 'ur' ? 'بچوں کا موڈ' : 'Kids Mode'}
              >
                <Baby className="w-4 h-4 shrink-0" />
                <span>{lang === 'ur' ? 'بچوں کا موڈ' : 'Kids'}</span>
              </button>
            )}

            <div
              className="pill-bar-track inline-flex items-center p-1 gap-0.5"
              dir="ltr"
            >
              <button
                type="button"
                onClick={() => changeLang('ur')}
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors duration-200 min-h-[30px] whitespace-nowrap ${
                  lang === 'ur'
                    ? 'pill-bar-thumb'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                اردو
              </button>
              <button
                type="button"
                onClick={() => changeLang('en')}
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors duration-200 min-h-[30px] whitespace-nowrap ${
                  lang === 'en'
                    ? 'pill-bar-thumb'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              className="pill-circle-btn w-10 h-10 flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] active:scale-95 transition-all shrink-0"
              aria-label={lang === 'ur' ? 'تھیم تبدیل کریں' : 'Toggle theme'}
            >
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* 1. Top Search Action */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              setNotifMenuOpen(false);
              setQuickSearchOpen(true);
            }}
            aria-label={lang === 'ur' ? 'تلاش کریں' : 'Search'}
            className="inline-flex items-center justify-center md:justify-start gap-2 w-10 h-10 md:w-44 lg:w-56 md:h-9 md:px-3 rounded-full md:border md:border-[var(--bd)] md:bg-[var(--bg)] text-[var(--tx)] md:text-[var(--mut)] hover:bg-[var(--pri)]/10 md:hover:border-[var(--pri)]/50 active:scale-95 transition-all shrink-0"
          >
            <Search className="w-[19px] h-[19px] md:w-4 md:h-4 shrink-0" />
            <span className="hidden md:inline text-xs font-medium truncate">
              {lang === 'ur' ? 'قرآن، دعائیں تلاش کریں...' : 'Search Quran, Duas...'}
            </span>
          </button>

          {/* 2. Top Notification Action (Prayer & Alerts Quick Sheet) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                setNotifMenuOpen((prev) => !prev);
              }}
              aria-expanded={notifMenuOpen}
              aria-haspopup="dialog"
              aria-label={lang === 'ur' ? 'نوٹیفکیشنز' : 'Notifications'}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition-all shrink-0 ${
                notifMenuOpen
                  ? 'bg-[var(--pri)]/12 text-[var(--pri)]'
                  : 'text-[var(--tx)] hover:bg-[var(--pri)]/10'
              }`}
            >
              <Bell className="w-[19px] h-[19px]" />
              {prayer.notificationsEnabled && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 end-2 w-2 h-2 rounded-full bg-[var(--pri)] ring-2 ring-[var(--card-elevated)]"
                />
              )}
            </button>

            {notifMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotifMenuOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="dialog"
                  aria-label={lang === 'ur' ? 'نماز الرٹس اور نوٹیفکیشن' : 'Prayer alerts & notifications'}
                  className="fixed top-15 end-3 sm:end-6 z-50 w-[min(92vw,310px)] rounded-2xl border border-[var(--bd)] bg-[var(--card-elevated)] shadow-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--tx)]">
                      {lang === 'ur' ? 'نماز الرٹس' : 'Prayer Alerts'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifMenuOpen(false)}
                      aria-label={lang === 'ur' ? 'بند کریں' : 'Close'}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--mut)] hover:bg-[var(--bg)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {!adminControls.hidePrayer && prayer.nextPrayer && (
                    <div className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[var(--mut)]">
                          {lang === 'ur' ? 'اگلی نماز' : 'Next Prayer'}
                        </div>
                        <div className="text-sm font-bold text-[var(--tx)] truncate">
                          {prayer.nextPrayer.label}
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[var(--pri)] tabular-nums" dir="ltr">
                        {prayer.nextPrayer.time12}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 py-1">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--tx)]">
                        {lang === 'ur' ? 'اذان یاددہانی' : 'Adhan Reminders'}
                      </div>
                      <div className="text-[11px] text-[var(--mut)]">
                        {prayer.notificationsEnabled
                          ? lang === 'ur'
                            ? 'نوٹیفکیشن فعال ہے'
                            : 'Alerts are enabled'
                          : lang === 'ur'
                            ? 'نوٹیفکیشن بند ہے'
                            : 'Alerts are muted'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prayer.notificationsEnabled}
                      onClick={() => prayer.toggleNotifications(showToast)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold min-h-[36px] transition-colors shrink-0 ${
                        prayer.notificationsEnabled
                          ? 'bg-[var(--pri)] text-[var(--on)]'
                          : 'border border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)]'
                      }`}
                    >
                      {prayer.notificationsEnabled
                        ? lang === 'ur'
                          ? 'آن'
                          : 'ON'
                        : lang === 'ur'
                          ? 'آف'
                          : 'OFF'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-[var(--bd)]">
                    <button
                      type="button"
                      onClick={() => {
                        prayer.simulateNotification(showToast);
                        setNotifMenuOpen(false);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] min-h-[38px]"
                    >
                      {lang === 'ur' ? 'ٹیسٹ الرٹ' : 'Test Alert'}
                    </button>
                    {!adminControls.hidePrayer && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifMenuOpen(false);
                          navigate('namaz');
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[38px]"
                      >
                        {lang === 'ur' ? 'اوقاتِ نماز' : 'Schedule'}
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 3. Top Bookmark Action */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              setNotifMenuOpen(false);
              navigate('profile');
              setFocusBookmarksNonce((n) => n + 1);
            }}
            aria-label={lang === 'ur' ? 'محفوظ بک مارکس' : 'Saved Bookmarks'}
            className={`relative w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition-all shrink-0 ${
              activeTab === 'profile'
                ? 'bg-[var(--pri)]/12 text-[var(--pri)]'
                : 'text-[var(--tx)] hover:bg-[var(--pri)]/10'
            }`}
          >
            <Bookmark
              className="w-[19px] h-[19px]"
              fill={bookmarkStore.bookmarks.length > 0 ? 'currentColor' : 'none'}
            />
            {bookmarkStore.bookmarks.length > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 end-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--pri)] text-[var(--on)] text-[10px] font-bold leading-none flex items-center justify-center tabular-nums ring-2 ring-[var(--card-elevated)]"
              >
                {bookmarkStore.bookmarks.length > 99 ? '99+' : bookmarkStore.bookmarks.length}
              </span>
            )}
          </button>

          {/* Owner-Only Quick Admin Shortcut */}
          {isOwnerAdmin && (
            <button
              type="button"
              onClick={() => {
                setNotifMenuOpen(false);
                navigate('admin');
              }}
              className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition-all shrink-0 ${
                activeTab === 'admin'
                  ? 'bg-[var(--pri)] text-[var(--on)]'
                  : 'text-[var(--pri)] hover:bg-[var(--pri)]/10'
              }`}
              aria-label={lang === 'ur' ? 'ایڈمن کنٹرول سینٹر' : 'Owner Admin Control Center'}
            >
              <ShieldCheck className="w-[19px] h-[19px]" />
            </button>
          )}

          {/* 4. Top Profile Picture Avatar */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              setNotifMenuOpen(false);
              navigate('profile');
            }}
            aria-label={lang === 'ur' ? 'پروفائل' : 'Profile'}
            className={`w-10 h-10 rounded-full p-0.5 flex items-center justify-center active:scale-95 transition-all shrink-0 ${
              activeTab === 'profile'
                ? 'ring-2 ring-[var(--pri)]'
                : 'hover:ring-2 hover:ring-[var(--pri)]/45'
            }`}
          >
            <span className="w-8 h-8 rounded-full overflow-hidden border border-[var(--bd)] bg-[color-mix(in_srgb,var(--pri)_13%,var(--card))] flex items-center justify-center text-[var(--pri)] text-xs font-bold">
              {authProfile.user?.photoURL ? (
                <img
                  src={authProfile.user.photoURL}
                  alt={authProfile.user.displayName || 'Profile picture'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : authProfile.user ? (
                (authProfile.user.displayName || authProfile.user.email || 'M')
                  .trim()
                  .charAt(0)
                  .toUpperCase()
              ) : (
                <User className="w-4 h-4" />
              )}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-12">
        {/* Rounded Segmented Picker Bar */}
        {segGroup && (
          <LayoutGroup id="sub-seg-nav">
            <div
              role="tablist"
              aria-label={lang === 'ur' ? 'ذیلی حصے' : 'Section navigation'}
              className="pill-bar-track flex sm:inline-flex items-center gap-1 p-1 mb-5 overflow-x-auto max-w-full no-scrollbar"
            >
              {segGroup.map((seg) => {
                const isOn = seg.tab === activeTab;
                return (
                  <button
                    key={seg.tab}
                    type="button"
                    role="tab"
                    aria-selected={isOn}
                    onClick={() => {
                      triggerHaptic('tap');
                      navigate(seg.tab);
                    }}
                    className={`relative flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-colors duration-200 whitespace-nowrap shrink-0 min-h-[40px] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pri)] ${
                      isOn
                        ? 'text-[var(--on)]'
                        : 'text-[var(--mut)] hover:text-[var(--tx)]'
                    }`}
                  >
                    {isOn && (
                      <motion.span
                        layoutId="seg-active-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { duration: 0.2, ease: [0.2, 0, 0, 1] }
                        }
                        className="absolute inset-0 rounded-full pill-bar-thumb pointer-events-none"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <IconGlyph name={seg.icon} filled={isOn} className="w-4 h-4 shrink-0" />
                      <span>{lang === 'ur' ? seg.ur : seg.en}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        )}

        <div className="overflow-x-clip">
          <motion.div
            key={activeTab}
            initial={
              shouldReduceMotion || !hasNavigated
                ? false
                : { opacity: 0.01, x: slideOffsetX * 0.4 }
            }
            animate={{ opacity: 1, x: 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: [0.2, 0, 0, 1] }
            }
          >
        {activeTab === 'home' && (
          <HomeSection
            lang={lang}
            hijriAdj={effectiveHijriAdj}
            ramadanMode={ramadanMode}
            clockStr={prayer.clockStr}
            locationLabel={prayer.locationLabel}
            nextPrayer={prayer.nextPrayer}
            sehriIftar={prayer.sehriIftar}
            liveConfig={liveConfig}
            dailyHadiths={dailyHadiths}
            onChangeHijriAdj={(val) => {
              setHijriAdjState(val);
              setStore('adj', String(val));
            }}
            onNavigate={navigate}
            onOpenGuide={openGuide}
            onOpenCustomPage={(id) => {
              setCustomPageId(id);
              navigate('cpage');
            }}
            onOpenHadithMenu={(item) => setActionSheetItem(item)}
            onOpenSurahVerse={openSurahVerse}
            qariId={qariId}
            favoriteDuaIds={favoriteDuaIds}
            learnedDuaIds={learnedDuaIds}
            onToggleFavoriteDua={toggleFavDua}
            onToggleLearnedDua={toggleLearnedDua}
            isBookmarked={bookmarkStore.isBookmarked}
            onToggleBookmark={bookmarkStore.toggleBookmark}
            onToast={showToast}
          />
        )}

        {activeTab === 'namaz' && (
          <PrayerSection
            lang={lang}
            hijriAdj={effectiveHijriAdj}
            ramadanMode={ramadanMode}
            times={prayer.times}
            adjustedBaseTimes={prayer.adjustedBaseTimes}
            userOffsets={prayer.userOffsets}
            nextPrayer={prayer.nextPrayer}
            sehriIftar={prayer.sehriIftar}
            clockStr={prayer.clockStr}
            nowInTz={prayer.nowInTz}
            timezone={prayer.timezone}
            locationLabel={prayer.locationLabel}
            locationMode={prayer.mode}
            coords={prayer.coords}
            customCity={prayer.customCity}
            detectingLocation={prayer.detectingLocation}
            locationError={prayer.locationError}
            cityIndex={prayer.cityIndex}
            method={prayer.method}
            methodLabel={prayer.methodLabel}
            asrSchool={prayer.asrSchool}
            asrSchoolLabel={prayer.asrSchoolLabel}
            loading={prayer.loading}
            error={prayer.error}
            notificationsEnabled={prayer.notificationsEnabled}
            notificationPermission={prayer.notificationPermission}
            alarmConfig={prayer.alarmConfig}
            scheduledSlots={prayer.scheduledSlots}
            nextScheduledSlot={prayer.nextScheduledSlot}
            activeAlarm={prayer.activeAlarm}
            onSetCity={prayer.setCity}
            onSetCustomCity={prayer.setCustomLocation}
            onRequestGps={prayer.requestGps}
            onSetMethod={prayer.setMethod}
            onSetAsrSchool={prayer.setAsrSchool}
            onSaveOffset={prayer.savePrayerOffset}
            onResetOffset={prayer.resetPrayerOffset}
            onToggleNotifications={() => prayer.toggleNotifications(showToast)}
            onRequestNotificationPermission={() =>
              void prayer.requestBrowserNotificationPermission(showToast)
            }
            onTestNotification={() => prayer.simulateNotification(showToast)}
            onTogglePrayerAlarmEnabled={prayer.togglePrayerAlarmEnabled}
            onTogglePrayerAlarmAudible={prayer.togglePrayerAlarmAudible}
            onSetAlarmLeadMinutes={prayer.setAlarmLeadMinutes}
            onTogglePrayerReminder={prayer.togglePrayerReminder}
            onSetPrayerReminderLead={prayer.setPrayerReminderLead}
            onSetAlarmMasterSound={prayer.setAlarmMasterSound}
            onSetAlarmTone={prayer.setAlarmTone}
            onSetAlarmVolume={prayer.setAlarmVolume}
            onPreviewAlarmSound={prayer.previewAlarmSound}
            onDismissActiveAlarm={prayer.dismissActiveAlarm}
            onSnoozeActiveAlarm={(mins) => prayer.snoozeActiveAlarm(mins, showToast)}
            onReload={prayer.reload}
            onToast={showToast}
          />
        )}

        {activeTab === 'ytc' && (
          <YouTubeChannelView
            lang={lang}
            liveConfig={liveConfig}
            onBack={() => navigate('home')}
          />
        )}

        {activeTab === 'cpage' && customPage && (
          <div className="space-y-4">
            <button
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
            >
              {lang === 'ur' ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
              {lang === 'ur' ? 'واپس' : 'Back'}
            </button>
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm">
              <h2 className="text-xl font-bold text-[var(--tx)]">
                {lang === 'ur'
                  ? customPage.ur || customPage.en
                  : customPage.en || customPage.ur}
              </h2>
            </div>
            {(customPage.blocks || []).map((blk, i) => (
              <article
                key={i}
                className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm space-y-2"
              >
                {blk.t && <h3 className="font-bold text-sm text-[var(--tx)]">{blk.t}</h3>}
                {blk.ar && <div className="font-arabic text-[var(--tx)]">{blk.ar}</div>}
                {blk.ur && <div className="font-urdu text-[var(--mut)]">{blk.ur}</div>}
                {blk.src && <div className="text-xs font-medium text-[var(--acc)]">{blk.src}</div>}
              </article>
            ))}
          </div>
        )}

        {(activeTab === 'qlist' || activeTab === 'quran') && (
          <QuranSection
            lang={lang}
            view={activeTab}
            translationLang={effectiveTranslationLang}
            arabicFont={arabicFont}
            fontSize={fontSize}
            qariId={qariId}
            transAudioId={transAudioId}
            favourites={favourites}
            lastReadSurah={lastReadSurah}
            onToggleFav={toggleFav}
            onSelectSurah={openSurah}
            onMarkSurahCompleted={(surahIdx) => {
              if (surahIdx === null || surahIdx < 0) {
                setLastReadSurahState(null);
                localStorage.removeItem('lastS');
              } else {
                const clamped = Math.min(113, Math.max(0, surahIdx));
                setLastReadSurahState(clamped);
                setStore('lastS', String(clamped));
              }
            }}
            onBackToList={() => navigate('qlist')}
            onChangeFontSize={changeFontSize}
            onChangeTranslationLang={(code) => {
              setTranslationLangState(code);
              setStore('tl', code);
            }}
            onChangeQari={(id) => {
              setQariIdState(id);
              setStore('rc', id);
            }}
            onChangeTransAudio={(id) => {
              setTransAudioIdState(id);
              setStore('tc', id);
            }}
            bookmarks={bookmarkStore.bookmarks}
            pendingBookmarkIds={bookmarkStore.pendingIds}
            isBookmarked={bookmarkStore.isBookmarked}
            onToggleBookmark={bookmarkStore.toggleBookmark}
            jumpTarget={quranJumpTarget}
            onToast={showToast}
          />
        )}

        {(activeTab === 'hbooks' || activeTab === 'hadith') && (
          <HadithSection
            lang={lang}
            view={activeTab}
            translationLang={effectiveTranslationLang}
            customBooks={liveConfig.books || []}
            selectedBookId={selectedBookId}
            onSelectBook={(id) => {
              setSelectedBookId(id);
              navigate('hadith');
            }}
            onBackToBooks={() => navigate('hbooks')}
            onOpenMenu={(item) => setActionSheetItem(item)}
            bookmarks={bookmarkStore.bookmarks}
            pendingBookmarkIds={bookmarkStore.pendingIds}
            isBookmarked={bookmarkStore.isBookmarked}
            onToggleBookmark={bookmarkStore.toggleBookmark}
            onToast={showToast}
          />
        )}

        {(activeTab === 'ib' || activeTab === 'guide') && (
          <IbadaatSection
            lang={lang}
            view={activeTab}
            guideId={guideId}
            liveConfig={liveConfig}
            onSelectGuide={openGuide}
            onOpenForMens={() => navigate('mens')}
            onOpenForWomans={() => navigate('womans')}
            onBackFromGuide={() =>
              navigate(prevTab && prevTab !== 'guide' ? prevTab : 'ib')
            }
          />
        )}

        {activeTab === 'mens' && (
          <ForMensSection
            lang={lang}
            onBack={() => navigate(prevTab && prevTab !== 'mens' ? prevTab : 'ib')}
            onToast={showToast}
          />
        )}

        {activeTab === 'womans' && (
          <ForWomansSection
            lang={lang}
            onBack={() => navigate(prevTab && prevTab !== 'womans' ? prevTab : 'ib')}
            onToast={showToast}
          />
        )}

        {(activeTab === 'more' ||
          activeTab === 'qibla' ||
          activeTab === 'tasbeeh' ||
          activeTab === 'zakat' ||
          activeTab === 'cal' ||
          activeTab === 'events') && (
          <ToolsSection
            lang={lang}
            view={activeTab}
            hijriAdj={effectiveHijriAdj}
            hideQibla={Boolean(adminControls.hideQibla)}
            hideTools={Boolean(adminControls.hideTools)}
            hideIbadaat={Boolean(adminControls.hideIbadaat)}
            hideDuas={Boolean(adminControls.hideDuas)}
            onChangeHijriAdj={(val) => {
              setHijriAdjState(val);
              setStore('adj', String(val));
            }}
            onNavigate={navigate}
            onOpenGuide={openGuide}
            onToast={showToast}
          />
        )}

        {(activeTab === 'profile' || activeTab === 'about') && (
          <ProfileSection
            lang={lang}
            view={activeTab}
            user={authProfile.user}
            isGuest={authProfile.isGuest || !authProfile.user}
            favourites={favourites}
            favoriteDuaIds={favoriteDuaIds}
            lastReadSurah={lastReadSurah}
            liveConfig={liveConfig}
            bookmarks={bookmarkStore.bookmarks}
            pendingBookmarkCount={bookmarkStore.pendingOpsCount}
            pendingBookmarkIds={bookmarkStore.pendingIds}
            syncingBookmarks={bookmarkStore.syncingQueue}
            canUseCloud={Boolean(authProfile.user && authProfile.user.emailVerified)}
            onOpenSurah={openSurah}
            onOpenBookmarkedVerse={openSurahVerse}
            onOpenBookmarkedHadithBook={(bookId) => {
              setSelectedBookId(bookId);
              navigate('hadith');
            }}
            onToggleBookmark={bookmarkStore.toggleBookmark}
            onFlushBookmarkQueue={() => {
              void bookmarkStore.flushQueue(false);
            }}
            onToggleFavDua={toggleFavDua}
            onBackToProfile={() => navigate('profile')}
            onOpenAuth={() => navigate('auth')}
            onSignOut={authProfile.logout}
            onResendVerification={authProfile.resendVerification}
            onRefreshVerification={authProfile.refreshVerification}
            isOwnerAdmin={isOwnerAdmin}
            onOpenAdmin={() => navigate('admin')}
            focusBookmarksNonce={focusBookmarksNonce}
            onToast={showToast}
          />
        )}

        {activeTab === 'admin' && isOwnerAdmin && (
          <AdminSection
            lang={lang}
            isOwnerAdmin={isOwnerAdmin}
            ownerEmail={authProfile.user?.email}
            ownerUid={authProfile.user?.uid}
            liveConfig={liveConfig}
            onApplyPreview={(cfg) => setLiveConfig(cfg)}
            onBack={() => navigate('profile')}
            onToast={showToast}
          />
        )}
          </motion.div>
        </div>
      </main>

      {/* 3-Line Corner Settings Drawer (8 Sections) */}
      <SettingsDrawer
        open={settingsOpen}
        lang={lang}
        themeMode={themeMode}
        skin={skin}
        fontSize={fontSize}
        translationLang={effectiveTranslationLang}
        arabicFont={arabicFont}
        qariId={qariId}
        transAudioId={transAudioId}
        hijriAdj={effectiveHijriAdj}
        notificationsEnabled={prayer.notificationsEnabled}
        isOwnerAdmin={isOwnerAdmin}
        ramadanMode={ramadanMode}
        hideKids={Boolean(adminControls.hideKids)}
        onToggleRamadanMode={toggleRamadanMode}
        userDisplayName={
          authProfile.user
            ? authProfile.user.displayName || authProfile.user.email || (lang === 'ur' ? 'صارف' : 'Signed In')
            : null
        }
        isGuest={!authProfile.user}
        appMode={authProfile.appMode}
        onSwitchAppMode={authProfile.switchAppMode}
        onOpenAuth={() => navigate('auth')}
        onSignOut={authProfile.logout}
        onClose={() => setSettingsOpen(false)}
        onSetLang={changeLang}
        onSetThemeMode={setThemeModeState}
        onSetSkin={(s) => {
          setSkinState(s);
          setStore('skin', s);
        }}
        onSetTranslationLang={(code) => {
          setTranslationLangState(code);
          setStore('tl', code);
        }}
        onSetArabicFont={(f) => {
          setArabicFontState(f);
          setStore('fa2', f);
        }}
        onSetFontSize={changeFontSize}
        onSetQari={(id) => {
          setQariIdState(id);
          setStore('rc', id);
        }}
        onSetTransAudio={(id) => {
          setTransAudioIdState(id);
          setStore('tc', id);
        }}
        onChangeHijriAdj={(val) => {
          setHijriAdjState(val);
          setStore('adj', String(val));
        }}
        onToggleNotifications={() => prayer.toggleNotifications(showToast)}
        onTestNotification={() => prayer.simulateNotification(showToast)}
        onOpenPrayer={() => navigate('namaz')}
        onOpenAbout={() => navigate('about')}
        onOpenAdmin={() => navigate('admin')}
        onOpenProfile={() => navigate('profile')}
        onOpenBookmarks={() => {
          navigate('profile');
          setFocusBookmarksNonce((n) => n + 1);
        }}
        savedCount={bookmarkStore.bookmarks.length + favourites.length + favoriteDuaIds.length}
        onDownloadPrayerMonths={async () => {
          const now = new Date();
          await prayer.fetchDay(now);
          await prayer.fetchDay(new Date(now.getFullYear(), now.getMonth() + 1, 1));
        }}
        onToast={showToast}
      />

      {/* Android Edge-to-Edge Bottom Navigation Bar */}
      <IosDockNav
        lang={lang}
        activeTab={activeTab}
        items={visibleMainNav}
        onNavigate={navigate}
      />

      {/* Quick Global Search Overlay */}
      <QuickSearchModal
        open={quickSearchOpen}
        lang={lang}
        adminControls={adminControls}
        customBooks={liveConfig.books || []}
        onClose={() => setQuickSearchOpen(false)}
        onOpenSurah={openSurah}
        onOpenBook={(bookId) => {
          setSelectedBookId(bookId);
          navigate('hadith');
        }}
        onOpenGuide={openGuide}
        onNavigate={navigate}
      />

      {/* Hadith Action Bottom Sheet */}
      <HadithActionSheet
        item={actionSheetItem}
        lang={lang}
        bookId={selectedBookId}
        isBookmarked={bookmarkStore.isBookmarked}
        onToggleBookmark={bookmarkStore.toggleBookmark}
        onClose={() => setActionSheetItem(null)}
        onOpenShareCard={(item) => setShareCardItem(item)}
        onToast={showToast}
      />

      {/* Global Share Card Modal (for Action Sheet triggers e.g. Today's Hadith) */}
      <HadithShareCardModal
        item={shareCardItem}
        lang={lang}
        onClose={() => setShareCardItem(null)}
        onToast={showToast}
      />

      {/* Offline Status Indicator */}
      <OfflineIndicator lang={lang} />

      {/* Global Active Prayer Alarm Control when outside Prayer tab */}
      {prayer.activeAlarm && activeTab !== 'namaz' && (
        <div
          role="alert"
          className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 rounded-2xl border border-[var(--acc)] bg-[var(--card)] p-3.5 shadow-2xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--acc)] text-white flex items-center justify-center shrink-0">
              <AlarmClock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--tx)] truncate">
                {prayer.activeAlarm.label} · {prayer.activeAlarm.time12}
              </div>
              <div className="text-xs text-[var(--mut)] truncate">
                {prayer.activeAlarm.methodLabel}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => prayer.snoozeActiveAlarm(5, showToast)}
              className="px-2.5 py-1.5 rounded-xl border border-[var(--bd)] text-xs font-semibold text-[var(--tx)] min-h-[38px]"
            >
              {lang === 'ur' ? '۵ منٹ' : '5m'}
            </button>
            <button
              type="button"
              onClick={prayer.dismissActiveAlarm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[38px]"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'بند' : 'Stop'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Rounded Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#111827] text-white px-5 py-2.5 text-xs font-semibold shadow-lg border border-white/10 whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
