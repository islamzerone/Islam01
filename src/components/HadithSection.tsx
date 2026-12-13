import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Download,
  FileDown,
  HeartHandshake,
  Layers,
  MoonStar,
  MoreVertical,
  ScrollText,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { HADITH_BOOKS, TRANSLATION_LANGS } from '../data/islamicData';
import type { BookmarkDraft } from '../hooks/useBookmarks';
import type { BookmarkItem, CustomBook, HadithItem, Lang } from '../types/islam01';
import { makeHadithBookmarkId } from '../utils/bookmarkQueue';
import { exportBookmarksPdfFile } from '../utils/bookmarksPdfExport';
import {
  loadCachedHadithCollectionsIndex,
  normalizeFuzzyText,
  scoreTextPairFuzzy,
  searchCachedHadithsFuzzy,
  type CachedHadithIndex,
  type CachedHadithSearchHit,
} from '../utils/fuzzyHadithSearch';
import {
  localizeHadithGrade,
  localizeHadithSectionTitle,
  localizeRef,
} from '../utils/localize';
import {
  fetchJsonOfflineFirst,
  getCachedHadithBooksStatus,
  getOfflineSectionIdsForBook,
  HADITH_API_CACHE,
  notifyOfflineCacheUpdated,
  OFFLINE_CACHE_EVENT,
  putCacheJson,
  readCacheJson,
  sendUrlsToServiceWorkerCache,
} from '../utils/offlineContent';
import { getStore, IDB, setStore } from '../utils/storage';
import { HadithShareCardModal } from './HadithShareCardModal';

type HadithThemeId = 'all' | 'faith' | 'character' | 'family' | 'worship' | 'wisdom';

interface HadithThemeDef {
  id: HadithThemeId;
  en: string;
  ur: string;
  icon: React.ComponentType<{ className?: string }>;
}

const HADITH_THEMES: HadithThemeDef[] = [
  { id: 'all', en: 'All', ur: 'تمام', icon: Layers },
  { id: 'faith', en: 'Faith', ur: 'ایمان و عقیدہ', icon: ShieldCheck },
  { id: 'character', en: 'Character', ur: 'اخلاق و آداب', icon: Sparkles },
  { id: 'family', en: 'Family', ur: 'خاندان و حقوق', icon: Users },
  { id: 'worship', en: 'Worship', ur: 'عبادات و احکام', icon: MoonStar },
  { id: 'wisdom', en: 'Wisdom', ur: 'حکمت و شمائل', icon: HeartHandshake },
];

const BOOK_THEME_MAP: Record<string, Exclude<HadithThemeId, 'all'>[]> = {
  bukhari: ['faith', 'worship'],
  muslim: ['faith', 'family'],
  tirmidhi: ['character', 'wisdom'],
  abudawud: ['family', 'worship'],
  nasai: ['worship'],
  ibnmajah: ['family'],
  malik: ['worship'],
  nawawi: ['faith', 'character'],
  qudsi: ['faith', 'wisdom'],
  dehlawi: ['wisdom'],
  ahmed: ['faith'],
  darimi: ['worship'],
  mishkat: ['faith', 'wisdom'],
  riyad: ['character', 'family'],
  bulugh: ['worship'],
  aladab: ['character', 'family'],
  shamail: ['character', 'wisdom'],
};

const THEME_KEYWORDS: Record<Exclude<HadithThemeId, 'all'>, RegExp> = {
  faith: /(?:faith|belief|iman|allah|tawheed|tauhid|qadr|destiny|paradise|hereafter|ایمان|عقیدہ|توحید|تقدیر|آخرت|جنت|قیامت|إيمان|توحيد)/i,
  character: /(?:character|manner|adab|akhlaq|virtue|kindness|patience|mercy|truth|modesty|humility|anger|اخلاق|آداب|صبر|رحم|حیا|سچ|معافی|نرمی|غصہ|أدب|خلق|حياء)/i,
  family: /(?:family|marriage|nikah|wife|husband|parent|mother|father|child|kin|neighbor|heritage|خاندان|نکاح|بیوی|شوہر|والدین|ماں|باپ|اولاد|صلہ رحمی|پڑوسی|رشتہ|نكاح|والدين)/i,
  worship: /(?:prayer|salah|salat|wudu|purif|ablution|fast|ramadan|zakat|charity|hajj|mosque|dua|dhikr|نماز|وضو|طہارت|روزہ|رمضان|زکوۃ|حج|مسجد|دعا|ذکر|صلاة|وضوء|صوم|زكاة)/i,
  wisdom: /(?:qudsi|forty|seerah|wisdom|repent|forgiveness|advice|remembrance|قدسی|چالیس|شمائل|حکمت|توبہ|استغفار|نصیحت|توبة)/i,
};

function bookMatchesTheme(
  book: { id: string; en: string; ur: string; ar: string },
  theme: HadithThemeId
): boolean {
  if (theme === 'all') return true;
  const mapped = BOOK_THEME_MAP[book.id];
  if (mapped) return mapped.includes(theme);
  const combined = `${book.en} ${book.ur} ${book.ar}`;
  if (THEME_KEYWORDS[theme].test(combined)) return true;
  return theme === 'wisdom';
}

function hadithMatchesTheme(h: HadithItem, theme: HadithThemeId): boolean {
  if (theme === 'all') return true;
  const text = `${h.sec || ''} ${h.ur || ''} ${h.ar || ''}`;
  return THEME_KEYWORDS[theme].test(text);
}

const HU = 'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/';
const HINFO_URL = 'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/info.json';
const HDJU = 'https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@v1.2.0/db/by_book/';

interface HadithSectionProps {
  lang: Lang;
  view: 'hbooks' | 'hadith';
  translationLang: string;
  customBooks: CustomBook[];
  selectedBookId: string;
  onSelectBook: (bookId: string) => void;
  onBackToBooks: () => void;
  onOpenMenu: (item: HadithItem) => void;
  bookmarks: BookmarkItem[];
  pendingBookmarkIds: Set<string>;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (draft: BookmarkDraft) => void;
  onToast: (msg: string) => void;
}

interface OfflineHadithBundle {
  names: Record<string, string>;
  detail?: Record<string, { hadithnumber_last?: number }>;
  trLang?: 'urd' | 'eng';
  sec: Record<string, { ara: RawApiHadith[]; tr: RawApiHadith[] }>;
}

interface RawApiHadith {
  hadithnumber: number | string;
  text: string;
  grades?: { grade?: string }[];
  reference?: { book: number; hadith: number };
}

interface RawHdjJson {
  chapters?: { id: number; english?: string | { title?: string; text?: string }; arabic?: string }[];
  hadiths?: {
    id: number;
    idInBook?: number;
    chapterId: number;
    arabic?: string;
    english?: { narrator?: string; text?: string };
  }[];
}

function renderFuzzyHighlightedText(text: string, tokens: string[]): React.ReactNode {
  if (!text || tokens.length === 0) return text;
  const activeTokens = tokens.filter((t) => t.length >= 2);
  if (activeTokens.length === 0) return text;

  const isArabicOrUrdu = /[\u0600-\u06FF]/.test(text);
  const parts = text.split(/(\s+)/);

  return parts.map((part, idx) => {
    if (!part.trim()) return part;
    const normWord = normalizeFuzzyText(part);
    if (!normWord) return part;

    const hit = activeTokens.some((tok) => {
      if (isArabicOrUrdu) {
        return normWord === tok || normWord.includes(tok) || (tok.length >= 4 && tok.includes(normWord) && normWord.length >= 3);
      }
      return normWord.includes(tok) || (tok.length >= 4 && normWord.startsWith(tok.slice(0, 3)));
    });

    if (!hit) return part;
    return (
      <mark
        key={idx}
        className="bg-[color-mix(in_srgb,var(--acc)_24%,transparent)] text-[var(--tx)] rounded px-0.5 font-semibold"
      >
        {part}
      </mark>
    );
  });
}

export const HadithSection: React.FC<HadithSectionProps> = ({
  lang,
  view,
  translationLang,
  customBooks,
  selectedBookId,
  onSelectBook,
  onBackToBooks,
  onOpenMenu,
  bookmarks,
  pendingBookmarkIds,
  isBookmarked,
  onToggleBookmark,
  onToast,
}) => {
  const [booksTab, setBooksTab] = useState<'books' | 'bookmarks'>('books');
  const [sections, setSections] = useState<[string, string][]>([]);
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [hadiths, setHadiths] = useState<HadithItem[]>([]);
  const [visibleLimit, setVisibleLimit] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'cached' | 'book'>('cached');
  const [cachedIndex, setCachedIndex] = useState<CachedHadithIndex | null>(null);
  const [indexingCached, setIndexingCached] = useState(false);
  const [cachedBookFilter, setCachedBookFilter] = useState<string>('all');
  const [cachedResultLimit, setCachedResultLimit] = useState(25);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [offlinePartialNote, setOfflinePartialNote] = useState('');
  const [bookTotals, setBookTotals] = useState<Record<string, number>>({});
  const [fullOfflineBooks, setFullOfflineBooks] = useState<Set<string>>(() => new Set());
  const [partialOfflineBooks, setPartialOfflineBooks] = useState<Set<string>>(() => new Set());
  const [savingBookOffline, setSavingBookOffline] = useState(false);
  const [saveBookPct, setSaveBookPct] = useState<number | null>(null);

  // Section loader state for "all" mode
  const pendingSecIdsRef = useRef<string[]>([]);
  const secIndexRef = useRef(0);

  // Number picker modal & jump state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerRangeStart, setPickerRangeStart] = useState(1);
  const [pickerInput, setPickerInput] = useState('');
  const [jumpNumber, setJumpNumber] = useState<number | null>(null);
  const pendingJumpRef = useRef<{
    bookId: string;
    hadithNumber: number;
    fallbackItem?: HadithItem;
  } | null>(null);

  // Theme filter & Share Card modal state
  const [activeTheme, setActiveTheme] = useState<HadithThemeId>('all');
  const [shareCardItem, setShareCardItem] = useState<HadithItem | null>(null);
  const [exportingBookmarksPdf, setExportingBookmarksPdf] = useState(false);

  const refreshOfflineBookStatus = useCallback(async () => {
    const status = await getCachedHadithBooksStatus();
    setFullOfflineBooks(status.fullBookIds);
    setPartialOfflineBooks(status.partialBookIds);
  }, []);

  const refreshCachedIndex = useCallback(async () => {
    setIndexingCached(true);
    try {
      const idx = await loadCachedHadithCollectionsIndex(lang, translationLang, customBooks);
      setCachedIndex(idx);
    } finally {
      setIndexingCached(false);
    }
  }, [lang, translationLang, customBooks]);

  useEffect(() => {
    void refreshOfflineBookStatus();
    void refreshCachedIndex();
    const onUpdated = () => {
      void refreshOfflineBookStatus();
      void refreshCachedIndex();
    };
    window.addEventListener(OFFLINE_CACHE_EVENT, onUpdated);
    return () => window.removeEventListener(OFFLINE_CACHE_EVENT, onUpdated);
  }, [refreshOfflineBookStatus, refreshCachedIndex]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setCachedResultLimit(25);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (view === 'hbooks') {
      setSearchScope('cached');
    } else if (view === 'hadith') {
      setSearchScope('book');
    }
  }, [view]);

  // Merge built-in + custom books
  const allBooks = useMemo(() => {
    const custom = customBooks.map((bk) => ({
      id: `c_${bk.id}`,
      ar: bk.ar || bk.ur || bk.en || 'کتاب',
      en: bk.en || bk.ur || 'Book',
      ur: bk.ur || bk.en || 'کتاب',
      color: bk.color || '#3e8e63',
      sunnahSlug: '',
      source: 'custom' as const,
      customData: bk,
    }));
    return [
      ...HADITH_BOOKS.map((b) => ({ ...b, customData: undefined })),
      ...custom,
    ];
  }, [customBooks]);

  const currentBook = allBooks.find((b) => b.id === selectedBookId) || allBooks[0];

  const transEdition = useMemo(() => {
    const found = TRANSLATION_LANGS.find((l) => l.code === translationLang);
    return found ? found.hadithEdition : 'urd';
  }, [translationLang]);

  const fetchJsonWithCache = useCallback(
    async (u: string, opts?: { metadataOnly?: boolean }) => {
      const metadataOnly = opts?.metadataOnly ?? false;
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

      // 1. Check full offline IndexedDB book bundle first
      let m = u.match(/^(ara|urd|eng)-([a-z0-9]+)\/(\d+)\.json$/);
      if (m) {
        const rec = await IDB.get<OfflineHadithBundle>(`hb:${m[2]}`);
        if (rec && (m[1] !== 'eng' || rec.trLang === 'eng' || !isOnline)) {
          for (const sec of Object.values(rec.sec)) {
            const list = m[1] === 'ara' ? sec.ara : sec.tr;
            const hit = list.find((h) => String(h.hadithnumber) === m![3]);
            if (hit) return { hadiths: [hit] };
          }
        }
      }
      m = u.match(/^(ara|urd|eng)-([a-z0-9]+)(?:\/sections\/(\d+))?\.json$/);
      if (m) {
        const rec = await IDB.get<OfflineHadithBundle>(`hb:${m[2]}`);
        if (rec) {
          if (metadataOnly && m[3] !== undefined) {
            return {
              metadata: {
                name: m[2],
                section: rec.names,
                section_detail: rec.detail,
              },
              hadiths: [],
            };
          }
          if (m[3] !== undefined) {
            const x = rec.sec[m[3]];
            if (x && (m[1] !== 'eng' || rec.trLang === 'eng' || !isOnline)) {
              return {
                metadata: { section: rec.names },
                hadiths: m[1] === 'ara' ? x.ara : x.tr,
              };
            }
          } else if (m[1] !== 'eng' || rec.trLang === 'eng' || !isOnline) {
            return {
              hadiths: Object.values(rec.sec).flatMap((x) =>
                m![1] === 'ara' ? x.ara : x.tr
              ),
            };
          }
        }
      }

      // 2. Check IndexedDB per-section/file cache, CacheStorage, legacy localStorage, then network
      return fetchJsonOfflineFirst<{
        metadata?: {
          name?: string;
          section?: Record<string, string>;
          section_detail?: Record<string, { hadithnumber_last?: number }>;
        };
        hadiths?: RawApiHadith[];
      }>(HU + u, {
        idbKey: `hcache:${u}`,
        cacheName: HADITH_API_CACHE,
        legacyLocalKey: `j${u}`,
      });
    },
    []
  );

  const fetchBookInfoMap = useCallback(
    () =>
      fetchJsonOfflineFirst<
        Record<
          string,
          {
            metadata?: {
              sections?: Record<string, string>;
              section_details?: Record<string, { hadithnumber_last?: number }>;
            };
          }
        >
      >(HINFO_URL, {
        idbKey: 'hinfo_v1',
        cacheName: HADITH_API_CACHE,
        legacyLocalKey: 'hinfo_v1',
      }),
    []
  );

  const mapApiHadith = useCallback(
    (
      h: RawApiHadith,
      trMap: Record<string, string>,
      bookId: string,
      secName: string,
      forceLtr = false
    ): HadithItem => {
      const bkInfo = allBooks.find((b) => b.id === bookId);
      const bkName = bkInfo ? (lang === 'ur' ? bkInfo.ur : bkInfo.en) : bookId;
      const grade = (h.grades || [])
        .map((x) => x.grade)
        .filter(Boolean)
        .join(', ');
      return {
        n: h.hadithnumber,
        ar: h.text,
        ur: trMap[String(h.hadithnumber)] || '',
        lt: forceLtr || !['ur', 'pa', 'ar'].includes(translationLang) ? 'en' : undefined,
        g: grade,
        bk: bkName,
        sec: secName,
        ref: h.reference ? `Book ${h.reference.book}, Hadith ${h.reference.hadith}` : '',
        url: bkInfo?.sunnahSlug
          ? `https://sunnah.com/${bkInfo.sunnahSlug}:${h.hadithnumber}`
          : '',
      };
    },
    [allBooks, lang, translationLang]
  );

  const loadApiSection = useCallback(
    async (bookId: string, secId: string, secList: [string, string][]) => {
      const araPromise = fetchJsonWithCache(`ara-${bookId}/sections/${secId}.json`);
      let trRes: { hadiths?: RawApiHadith[] } = { hadiths: [] };
      let fellBackToEng = false;

      if (transEdition) {
        trRes = await fetchJsonWithCache(`${transEdition}-${bookId}/sections/${secId}.json`).catch(
          () => ({ hadiths: [] })
        );
        if ((!trRes.hadiths || trRes.hadiths.length === 0) && transEdition !== 'eng') {
          trRes = await fetchJsonWithCache(`eng-${bookId}/sections/${secId}.json`).catch(() => ({
            hadiths: [],
          }));
          if (trRes.hadiths && trRes.hadiths.length > 0) {
            fellBackToEng = true;
          }
        }
      }

      const araRes = await araPromise;
      const trMap: Record<string, string> = {};
      (trRes.hadiths || []).forEach((h: RawApiHadith) => {
        trMap[String(h.hadithnumber)] = h.text;
      });
      const secName = secList.find((e) => e[0] === secId)?.[1] || '';
      return (araRes.hadiths || []).map((h: RawApiHadith) =>
        mapApiHadith(h, trMap, bookId, secName, fellBackToEng)
      );
    },
    [fetchJsonWithCache, mapApiHadith, transEdition]
  );

  // Load book totals from localStorage & remote info.json for books grid
  useEffect(() => {
    const totals: Record<string, number> = {};
    HADITH_BOOKS.forEach((b) => {
      const cached = Number(getStore(`htot_${b.id}`));
      if (cached > 0) totals[b.id] = cached;
    });
    setBookTotals(totals);

    fetchBookInfoMap()
      .then((info) => {
        const nextTotals: Record<string, number> = { ...totals };
        HADITH_BOOKS.forEach((b) => {
          if (b.source !== 'api') return;
          const details = info[b.id]?.metadata?.section_details || {};
          const mx = Math.max(
            0,
            ...Object.values(details).map((x) => Number(x.hadithnumber_last) || 0)
          );
          if (mx > 0) {
            nextTotals[b.id] = mx;
            setStore(`htot_${b.id}`, String(mx));
          }
        });
        setBookTotals(nextTotals);
      })
      .catch(() => {});
  }, [view, fetchBookInfoMap]);

  // Load selected book sections & initial hadiths with full offline support
  useEffect(() => {
    if (view !== 'hadith' || !currentBook) return;
    let cancelled = false;
    setStore('hbk', currentBook.id);
    setJumpNumber(null);
    setSearchQuery('');
    setDebouncedQuery('');
    setSearchScope('book');
    setSelectedSection('all');
    setVisibleLimit(20);
    setErrorMsg('');
    setOfflinePartialNote('');

    const loadBook = async () => {
      setLoading(true);
      setHadiths([]);

      const pendingJump =
        pendingJumpRef.current && pendingJumpRef.current.bookId === currentBook.id
          ? pendingJumpRef.current
          : null;
      if (pendingJump) {
        pendingJumpRef.current = null;
      }

      if (currentBook.source === 'custom' && currentBook.customData) {
        const bk = currentBook.customData;
        const chMap: Record<string, string> = {};
        (bk.chapters || []).forEach((c) => {
          chMap[String(c.id)] =
            (lang === 'ur' ? c.ur || c.en : c.en || c.ur) || `Section ${c.id}`;
        });
        const items: HadithItem[] = (bk.hadith || []).map((h) => ({
          n: h.n,
          cid: h.c,
          ar: h.ar || '',
          ur: h.ur || h.en || '',
          lt: h.ur ? undefined : 'en',
          g: h.grade || '',
          bk: lang === 'ur' ? currentBook.ur : currentBook.en,
          sec: chMap[String(h.c)] || '',
          ref: h.ref || `${currentBook.en}, Hadith ${h.n}`,
          url: '',
        }));
        if (!cancelled) {
          setSections(Object.entries(chMap));
          setHadiths(items);
          if (pendingJump && pendingJump.hadithNumber > 0) {
            setJumpNumber(pendingJump.hadithNumber);
          }
          setLoading(false);
        }
        return;
      }

      if (currentBook.source === 'hdj' && currentBook.hdjPath) {
        try {
          const url = `${HDJU}${currentBook.hdjPath}.json`;
          let json = await IDB.get<RawHdjJson>(`hj:${currentBook.id}`);
          if (!json) {
            json = await readCacheJson<RawHdjJson>(url, HADITH_API_CACHE);
            if (json) {
              IDB.set(`hj:${currentBook.id}`, json).catch(() => {});
            }
          }
          if (!json) {
            const res = await fetch(url);
            if (!res.ok) throw new Error('Fetch failed');
            json = (await res.json()) as RawHdjJson;
            await IDB.set(`hj:${currentBook.id}`, json).catch(() => {});
            await putCacheJson(HADITH_API_CACHE, url, json);
            void sendUrlsToServiceWorkerCache('hadith', [url]);
            notifyOfflineCacheUpdated();
          }
          const chMap: Record<string, string> = {};
          (json.chapters || []).forEach((c) => {
            const title =
              typeof c.english === 'string'
                ? c.english
                : c.english?.title || c.english?.text || c.arabic || '';
            chMap[String(c.id)] = title;
          });
          const items: HadithItem[] = (json.hadiths || []).map((h) => {
            const n = h.idInBook ?? h.id;
            const cName = chMap[String(h.chapterId)] || '';
            return {
              n,
              cid: h.chapterId,
              ar: h.arabic || '',
              ur: `${h.english?.narrator || ''} ${h.english?.text || ''}`.trim(),
              lt: 'en',
              g: '',
              bk: lang === 'ur' ? currentBook.ur : currentBook.en,
              sec: cName,
              ref: `${cName ? `${cName}, ` : ''}Hadith ${n}`,
              url: `https://sunnah.com/${currentBook.sunnahSlug}:${n}`,
            };
          });
          if (!cancelled) {
            setSections(Object.entries(chMap));
            setHadiths(items);
            const mx = Math.max(0, ...items.map((x) => Number(x.n) || 0));
            if (mx > 0) {
              setStore(`htot_${currentBook.id}`, String(mx));
              setBookTotals((prev) => ({ ...prev, [currentBook.id]: mx }));
            }
            if (pendingJump && pendingJump.hadithNumber > 0) {
              setJumpNumber(pendingJump.hadithNumber);
            }
          }
        } catch {
          if (!cancelled) {
            setErrorMsg(
              lang === 'ur'
                ? 'لوڈ نہیں ہو سکا۔ انٹرنیٹ چیک کریں، یا آف لائن دستیاب کتاب کھولیں۔'
                : 'Could not load offline. Connect to internet once or open a downloaded collection.'
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }

      // hadith-api source (IDB bundle -> cached info/sections -> network)
      try {
        let rawSections: Record<string, string> = {};
        let rawDetails: Record<string, { hadithnumber_last?: number }> = {};

        const offlineBundle = await IDB.get<OfflineHadithBundle>(`hb:${currentBook.id}`);
        if (offlineBundle?.names) {
          rawSections = offlineBundle.names;
          rawDetails = offlineBundle.detail || {};
        }

        if (Object.keys(rawSections).length === 0) {
          try {
            const infoMap = await fetchBookInfoMap();
            const bookInfo = infoMap[currentBook.id]?.metadata;
            if (bookInfo?.sections) {
              rawSections = bookInfo.sections;
              rawDetails = bookInfo.section_details || {};
            }
          } catch {
            // fallback to single section metadata or cached section keys
          }
        }

        if (Object.keys(rawSections).length === 0) {
          let metaRes: {
            metadata?: {
              section?: Record<string, string>;
              section_detail?: Record<string, { hadithnumber_last?: number }>;
            };
          } | null = null;
          try {
            metaRes = await fetchJsonWithCache(`eng-${currentBook.id}/sections/1.json`, {
              metadataOnly: true,
            });
          } catch {
            try {
              metaRes = await fetchJsonWithCache(`eng-${currentBook.id}/sections/0.json`, {
                metadataOnly: true,
              });
            } catch {
              metaRes = null;
            }
          }
          if (metaRes) {
            rawSections = metaRes.metadata?.section || {};
            rawDetails = metaRes.metadata?.section_detail || {};
          }
        }

        // Offline recovery: if section metadata wasn't cached, reconstruct from any cached section files
        if (Object.keys(rawSections).length === 0) {
          const cachedIds = await getOfflineSectionIdsForBook(currentBook.id);
          for (const secId of cachedIds) {
            rawSections[secId] = lang === 'ur' ? `باب ${secId}` : `Section ${secId}`;
          }
        }

        const secEntries: [string, string][] = Object.entries(rawSections)
          .filter(([id, title]) => {
            const hasTitle = String(title || '').trim() !== '';
            const lastNum = rawDetails[id]?.hadithnumber_last;
            return hasTitle || (lastNum !== undefined && lastNum > 0);
          })
          .map(([k, v]) => [k, String(v || `Section ${k}`)]);

        const detailMax = Math.max(
          0,
          ...Object.values(rawDetails).map((x) => Number(x.hadithnumber_last) || 0)
        );
        if (detailMax > 0) {
          setStore(`htot_${currentBook.id}`, String(detailMax));
          setBookTotals((prev) => ({ ...prev, [currentBook.id]: detailMax }));
        }

        if (!cancelled) {
          setSections(secEntries);
          pendingSecIdsRef.current = secEntries.map((e) => e[0]);
          secIndexRef.current = 0;

          if (secEntries.length > 0) {
            const initialItems: HadithItem[] = [];
            let skippedUncached = 0;
            while (
              secIndexRef.current < secEntries.length &&
              initialItems.length < 20
            ) {
              const secId = secEntries[secIndexRef.current++][0];
              try {
                const chunk = await loadApiSection(currentBook.id, secId, secEntries);
                initialItems.push(...chunk);
              } catch {
                skippedUncached++;
                if (initialItems.length === 0 && secIndexRef.current >= secEntries.length) {
                  throw new Error('No cached sections available');
                }
              }
              if (cancelled) return;
            }
            if (!cancelled) {
              setHadiths(initialItems);
              if (skippedUncached > 0 && initialItems.length > 0) {
                setOfflinePartialNote(
                  lang === 'ur'
                    ? 'آف لائن موڈ: اس کتاب کے صرف کیشڈ ابواب دکھائے جا رہے ہیں۔ مکمل کتاب کے لیے "آف لائن محفوظ کریں" دبائیں۔'
                    : 'Offline mode: showing cached chapters only. Tap Save Offline when connected for the whole book.'
                );
              }
            }
          } else {
            const araRes = await fetchJsonWithCache(`ara-${currentBook.id}.json`);
            let trRes: { hadiths?: RawApiHadith[] } = { hadiths: [] };
            let fellBackToEng = false;
            if (transEdition) {
              trRes = await fetchJsonWithCache(`${transEdition}-${currentBook.id}.json`).catch(
                () => ({ hadiths: [] })
              );
              if ((!trRes.hadiths || trRes.hadiths.length === 0) && transEdition !== 'eng') {
                trRes = await fetchJsonWithCache(`eng-${currentBook.id}.json`).catch(() => ({
                  hadiths: [],
                }));
                if (trRes.hadiths && trRes.hadiths.length > 0) fellBackToEng = true;
              }
            }
            const trMap: Record<string, string> = {};
            (trRes.hadiths || []).forEach((h: RawApiHadith) => {
              trMap[String(h.hadithnumber)] = h.text;
            });
            if (!cancelled) {
              setHadiths(
                (araRes.hadiths || []).map((h: RawApiHadith) =>
                  mapApiHadith(h, trMap, currentBook.id, '', fellBackToEng)
                )
              );
            }
          }
        }

        if (!cancelled && pendingJump && pendingJump.hadithNumber > 0) {
          const targetNum = pendingJump.hadithNumber;
          setJumpNumber(targetNum);
          try {
            const araRes = await fetchJsonWithCache(`ara-${currentBook.id}/${targetNum}.json`);
            let trRes: { hadiths?: RawApiHadith[] } = { hadiths: [] };
            let fellBackToEng = false;
            if (transEdition) {
              trRes = await fetchJsonWithCache(
                `${transEdition}-${currentBook.id}/${targetNum}.json`
              ).catch(() => ({ hadiths: [] }));
              if ((!trRes.hadiths || trRes.hadiths.length === 0) && transEdition !== 'eng') {
                trRes = await fetchJsonWithCache(`eng-${currentBook.id}/${targetNum}.json`).catch(
                  () => ({ hadiths: [] })
                );
                if (trRes.hadiths && trRes.hadiths.length > 0) fellBackToEng = true;
              }
            }
            const raw = araRes.hadiths?.[0];
            if (raw && !cancelled) {
              const trMap: Record<string, string> = {};
              if (trRes.hadiths?.[0]) {
                trMap[String(raw.hadithnumber)] = trRes.hadiths[0].text;
              }
              setHadiths([mapApiHadith(raw, trMap, currentBook.id, '', fellBackToEng)]);
            }
          } catch {
            if (!cancelled && pendingJump.fallbackItem) {
              setHadiths([pendingJump.fallbackItem]);
            }
          }
        }
      } catch {
        if (!cancelled) {
          if (pendingJump?.fallbackItem) {
            setJumpNumber(pendingJump.hadithNumber || null);
            setHadiths([pendingJump.fallbackItem]);
          } else {
            setErrorMsg(
              lang === 'ur'
                ? 'لوڈ نہیں ہو سکا۔ انٹرنیٹ چیک کریں، یا اوپر "آف لائن محفوظ کریں" / سیٹنگز سے کتاب ڈاؤن لوڈ کریں۔'
                : 'Could not load offline. Check your internet or download this book for offline reading.'
            );
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadBook();
    return () => {
      cancelled = true;
    };
  }, [
    view,
    currentBook,
    lang,
    fetchJsonWithCache,
    fetchBookInfoMap,
    loadApiSection,
    mapApiHadith,
    transEdition,
  ]);

  const saveCurrentBookOffline = async () => {
    if (!currentBook || currentBook.source === 'custom' || savingBookOffline) return;
    setSavingBookOffline(true);
    setSaveBookPct(5);
    try {
      if (navigator.storage?.persist) {
        navigator.storage.persist().catch(() => {});
      }
      if (currentBook.source === 'hdj' && currentBook.hdjPath) {
        const url = `${HDJU}${currentBook.hdjPath}.json`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed');
        const json = await res.json();
        await IDB.set(`hj:${currentBook.id}`, json);
        await putCacheJson(HADITH_API_CACHE, url, json);
        setSaveBookPct(100);
      } else {
        let names: Record<string, string> = {};
        let detail: Record<string, { hadithnumber_last?: number }> = {};
        try {
          const infoAll = await fetchBookInfoMap();
          if (infoAll?.[currentBook.id]?.metadata?.sections) {
            names = infoAll[currentBook.id].metadata!.sections!;
            detail = infoAll[currentBook.id].metadata!.section_details || {};
          }
        } catch {
          // fallback
        }
        if (Object.keys(names).length === 0) {
          sections.forEach(([id, title]) => {
            names[id] = title;
          });
        }
        const ids = Object.keys(names).filter(
          (id) => String(names[id] || '').trim() !== '' || (detail[id]?.hadithnumber_last ?? 0) > 0
        );
        const rec: OfflineHadithBundle & { trLang: 'urd' | 'eng' } = {
          names,
          detail,
          trLang: transEdition === 'eng' ? 'eng' : 'urd',
          sec: {},
        };
        const safeGet = async (u: string) => {
          try {
            const j = await fetchJsonWithCache(u);
            return (j.hadiths as RawApiHadith[]) || [];
          } catch {
            return [];
          }
        };
        for (let i = 0; i < ids.length; i++) {
          const ara = await safeGet(`ara-${currentBook.id}/sections/${ids[i]}.json`);
          let tr = await safeGet(`urd-${currentBook.id}/sections/${ids[i]}.json`);
          if (tr.length === 0) {
            tr = await safeGet(`eng-${currentBook.id}/sections/${ids[i]}.json`);
          }
          rec.sec[ids[i]] = { ara, tr };
          setSaveBookPct(Math.round(((i + 1) / Math.max(1, ids.length)) * 100));
        }
        if (!Object.values(rec.sec).some((x) => x.ara.length > 0)) {
          throw new Error('Empty');
        }
        await IDB.set(`hb:${currentBook.id}`, rec);
      }
      notifyOfflineCacheUpdated();
      await refreshOfflineBookStatus();
      onToast(
        lang === 'ur'
          ? `${currentBook.ur} آف لائن محفوظ ہو گئی`
          : `${currentBook.en} saved for offline reading`
      );
    } catch {
      onToast(
        lang === 'ur'
          ? 'کتاب ڈاؤن لوڈ نہیں ہو سکی۔ انٹرنیٹ چیک کریں۔'
          : 'Could not save book offline. Check your connection.'
      );
    } finally {
      setSavingBookOffline(false);
      setSaveBookPct(null);
    }
  };

  const handleSectionChange = async (secId: string) => {
    setSelectedSection(secId);
    setJumpNumber(null);
    setVisibleLimit(20);
    setErrorMsg('');

    if (currentBook.source !== 'api') return;

    setLoading(true);
    try {
      if (secId === 'all') {
        pendingSecIdsRef.current = sections.map((e) => e[0]);
        secIndexRef.current = 0;
        if (sections.length > 0) {
          const initialItems: HadithItem[] = [];
          while (secIndexRef.current < sections.length && initialItems.length < 20) {
            const nextId = sections[secIndexRef.current++][0];
            const chunk = await loadApiSection(currentBook.id, nextId, sections);
            initialItems.push(...chunk);
          }
          setHadiths(initialItems);
        }
      } else {
        pendingSecIdsRef.current = [];
        const items = await loadApiSection(currentBook.id, secId, sections);
        setHadiths(items);
      }
    } catch {
      setErrorMsg(lang === 'ur' ? 'لوڈ نہیں ہو سکا۔' : 'Could not load.');
    } finally {
      setLoading(false);
    }
  };

  const handleShowMore = async () => {
    const nextLimit = visibleLimit + 20;
    setVisibleLimit(nextLimit);
    if (
      currentBook.source === 'api' &&
      selectedSection === 'all' &&
      secIndexRef.current < pendingSecIdsRef.current.length &&
      hadiths.length < nextLimit
    ) {
      try {
        const added: HadithItem[] = [];
        while (
          secIndexRef.current < pendingSecIdsRef.current.length &&
          hadiths.length + added.length < nextLimit
        ) {
          const nextSecId = pendingSecIdsRef.current[secIndexRef.current++];
          const moreItems = await loadApiSection(currentBook.id, nextSecId, sections);
          added.push(...moreItems);
        }
        if (added.length > 0) {
          setHadiths((prev) => [...prev, ...added]);
        }
      } catch {
        // ignore
      }
    }
  };

  const gotoHadithNumber = async (num: number, fallbackItem?: HadithItem) => {
    if (!num || num < 1) return;
    const maxTotal = bookTotals[currentBook.id] || 0;
    const clamped = maxTotal > 0 && num > maxTotal ? maxTotal : num;
    setJumpNumber(clamped);
    setPickerOpen(false);
    setSearchQuery('');
    setVisibleLimit(20);
    setErrorMsg('');

    if (currentBook.source !== 'api') {
      return;
    }

    setLoading(true);
    try {
      const araRes = await fetchJsonWithCache(`ara-${currentBook.id}/${clamped}.json`);
      let trRes: { hadiths?: RawApiHadith[] } = { hadiths: [] };
      let fellBackToEng = false;
      if (transEdition) {
        trRes = await fetchJsonWithCache(`${transEdition}-${currentBook.id}/${clamped}.json`).catch(
          () => ({ hadiths: [] })
        );
        if ((!trRes.hadiths || trRes.hadiths.length === 0) && transEdition !== 'eng') {
          trRes = await fetchJsonWithCache(`eng-${currentBook.id}/${clamped}.json`).catch(() => ({
            hadiths: [],
          }));
          if (trRes.hadiths && trRes.hadiths.length > 0) fellBackToEng = true;
        }
      }
      const raw = araRes.hadiths?.[0];
      if (!raw) throw new Error('Not found');
      const trMap: Record<string, string> = {};
      if (trRes.hadiths?.[0]) {
        trMap[String(raw.hadithnumber)] = trRes.hadiths[0].text;
      }
      setHadiths([mapApiHadith(raw, trMap, currentBook.id, '', fellBackToEng)]);
    } catch {
      if (fallbackItem) {
        setHadiths([fallbackItem]);
      } else {
        setHadiths([]);
        setErrorMsg(
          lang === 'ur' ? 'یہ حدیث نمبر نہیں ملا۔' : 'Hadith number not found.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const effectiveSearchScope: 'cached' | 'book' =
    view === 'hbooks' ? 'cached' : searchScope;

  const filteredBooks = useMemo(() => {
    return allBooks.filter((bk) => bookMatchesTheme(bk, activeTheme));
  }, [allBooks, activeTheme]);

  // All-cached cross-collection fuzzy hits (both collection titles & hadith content/titles)
  const cachedCollectionMatches = useMemo(() => {
    const q = debouncedQuery.trim();
    if (!q || !cachedIndex) return [];
    return cachedIndex.collections
      .filter((col) =>
        bookMatchesTheme(
          { id: col.bookId, en: col.titleEn, ur: col.titleUr, ar: col.titleAr },
          activeTheme
        )
      )
      .map((col) => {
        const res = scoreTextPairFuzzy(
          q,
          [col.titleAr, col.titleEn, col.titleUr, col.bookId],
          []
        );
        return { col, score: res.score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
  }, [cachedIndex, debouncedQuery, activeTheme]);

  const allCachedFuzzyHitsUnfiltered = useMemo(() => {
    const q = debouncedQuery.trim();
    if (!q || !cachedIndex || effectiveSearchScope !== 'cached') return [];
    const hits = searchCachedHadithsFuzzy(cachedIndex.entries, q, { limit: 150 });
    if (activeTheme === 'all') return hits;
    return hits.filter((hit) =>
      bookMatchesTheme(
        {
          id: hit.entry.bookId,
          en: hit.entry.bookTitleEn,
          ur: hit.entry.bookTitleUr,
          ar: hit.entry.bookTitleAr,
        },
        activeTheme
      )
    );
  }, [cachedIndex, debouncedQuery, effectiveSearchScope, activeTheme]);

  const cachedHitsByBookCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const hit of allCachedFuzzyHitsUnfiltered) {
      map.set(hit.entry.bookId, (map.get(hit.entry.bookId) || 0) + 1);
    }
    return map;
  }, [allCachedFuzzyHitsUnfiltered]);

  const cachedFuzzyHits = useMemo(() => {
    if (cachedBookFilter === 'all') return allCachedFuzzyHitsUnfiltered;
    return allCachedFuzzyHitsUnfiltered.filter((h) => h.entry.bookId === cachedBookFilter);
  }, [allCachedFuzzyHitsUnfiltered, cachedBookFilter]);

  const handleOpenSearchHit = useCallback(
    (hit: CachedHadithSearchHit) => {
      const targetNum = Number(hit.entry.hadithNumber) || 0;
      setSearchQuery('');
      setDebouncedQuery('');
      setCachedBookFilter('all');
      if (view === 'hadith' && hit.entry.bookId === currentBook.id) {
        setSearchScope('book');
        if (targetNum > 0) {
          void gotoHadithNumber(targetNum, hit.entry.item);
        }
        return;
      }
      pendingJumpRef.current = {
        bookId: hit.entry.bookId,
        hadithNumber: targetNum,
        fallbackItem: hit.entry.item,
      };
      onSelectBook(hit.entry.bookId);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, currentBook.id, onSelectBook]
  );

  // Filtered & fuzzy-ranked displayed hadiths inside current book
  const displayedHadiths = useMemo(() => {
    let list = hadiths;
    if (currentBook.source !== 'api') {
      if (jumpNumber !== null) {
        list = list.filter((h) => String(h.n) === String(jumpNumber));
      } else if (selectedSection !== 'all') {
        list = list.filter((h) => String(h.cid) === selectedSection);
      }
    }
    if (activeTheme !== 'all') {
      list = list.filter((h) => hadithMatchesTheme(h, activeTheme));
    }
    const q = effectiveSearchScope === 'book' ? searchQuery.trim() : '';
    if (q) {
      const scored = list
        .map((h) => {
          const res = scoreTextPairFuzzy(
            q,
            [h.bk, h.sec, h.ref, String(h.n), h.g],
            [h.ar, h.ur]
          );
          return { h, score: res.score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      return scored.map((x) => x.h);
    }
    return list;
  }, [hadiths, currentBook.source, jumpNumber, selectedSection, searchQuery, effectiveSearchScope, activeTheme]);

  const isCachedSearching =
    effectiveSearchScope === 'cached' && debouncedQuery.trim().length > 0;
  const cachedTotalCount = cachedIndex?.totalHadiths || 0;
  const cachedCollectionCount = cachedIndex?.collections.length || 0;
  const hadithBookmarks = bookmarks.filter((b) => b.type === 'hadith');

  const topSearchBar = (
    <div className="rounded-[24px] border border-[var(--bd)]/80 bg-[var(--card)] p-3.5 sm:p-4 shadow-sm space-y-2.5">
      {/* Theme Category Filter Pills Above Search Bar */}
      <div
        role="group"
        aria-label={lang === 'ur' ? 'حدیث کے موضوعات' : 'Hadith theme categories'}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
      >
        {HADITH_THEMES.map((theme) => {
          const Icon = theme.icon;
          const isActive = activeTheme === theme.id;
          const count = allBooks.filter((bk) => bookMatchesTheme(bk, theme.id)).length;
          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                setActiveTheme(theme.id);
                setCachedBookFilter('all');
                if (view === 'hbooks' && booksTab === 'bookmarks') {
                  setBooksTab('books');
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 min-h-[38px] border transition-all active:scale-[0.97] ${
                isActive
                  ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)] shadow-sm'
                  : 'bg-[var(--bg)] text-[var(--mut)] border-[var(--bd)]/80 hover:border-[var(--pri)]/50 hover:text-[var(--tx)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ur' ? theme.ur : theme.en}</span>
              {view === 'hbooks' && (
                <span
                  className={`text-[10px] tabular-nums ${
                    isActive ? 'opacity-85' : 'text-[var(--mut)]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 rounded-full border border-[var(--bd)] bg-[var(--bg)] px-4 h-12 focus-within:border-[var(--pri)] transition-colors">
        <Search className="w-4 h-4 text-[var(--pri)] shrink-0" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (!e.target.value.trim()) {
              setCachedBookFilter('all');
            }
          }}
          onFocus={() => {
            if (!cachedIndex && !indexingCached) {
              void refreshCachedIndex();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (
                effectiveSearchScope === 'book' &&
                view === 'hadith' &&
                /^\d+$/.test(searchQuery.trim())
              ) {
                gotoHadithNumber(Number(searchQuery.trim()));
              } else {
                setDebouncedQuery(searchQuery);
              }
            }
          }}
          placeholder={
            effectiveSearchScope === 'cached'
              ? lang === 'ur'
                ? 'تمام کیشڈ احادیث کے متن اور عنوانات میں تلاش کریں…'
                : 'Fuzzy search Hadith text & titles across cached collections…'
              : lang === 'ur'
                ? 'اس کتاب میں تلاش کریں یا حدیث نمبر لکھیں…'
                : 'Fuzzy search this book or enter a hadith number…'
          }
          aria-label={
            lang === 'ur'
              ? 'احادیث میں تلاش کریں'
              : 'Search Hadith text and titles'
          }
          className="flex-1 bg-transparent text-sm text-[var(--tx)] placeholder:text-[var(--mut)] outline-none min-w-0"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDebouncedQuery('');
              setCachedBookFilter('all');
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)]"
            aria-label={lang === 'ur' ? 'تلاش صاف کریں' : 'Clear search'}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
        {view === 'hadith' ? (
          <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--bg)] border border-[var(--bd)]">
            <button
              type="button"
              onClick={() => setSearchScope('book')}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                searchScope === 'book'
                  ? 'bg-[var(--pri)] text-[var(--on)]'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              {lang === 'ur' ? currentBook.ur : currentBook.en}
            </button>
            <button
              type="button"
              onClick={() => setSearchScope('cached')}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors tabular-nums ${
                searchScope === 'cached'
                  ? 'bg-[var(--pri)] text-[var(--on)]'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              {lang === 'ur'
                ? `تمام کیشڈ (${cachedCollectionCount})`
                : `All Cached (${cachedCollectionCount})`}
            </button>
          </div>
        ) : (
          <span className="text-[var(--mut)] tabular-nums">
            {indexingCached && !cachedIndex
              ? lang === 'ur'
                ? 'کیشڈ احادیث انڈیکس ہو رہی ہیں…'
                : 'Indexing cached collections…'
              : cachedCollectionCount > 0
                ? lang === 'ur'
                  ? `${cachedCollectionCount} کیشڈ کتب · ${cachedTotalCount.toLocaleString('en')} احادیث دستیاب`
                  : `Searching ${cachedCollectionCount} cached collection${cachedCollectionCount === 1 ? '' : 's'} · ${cachedTotalCount.toLocaleString('en')} hadiths`
                : lang === 'ur'
                  ? 'کیشڈ تلاش کے لیے کوئی کتاب کھولیں یا آف لائن محفوظ کریں'
                  : 'Open any book or save offline to search cached collections'}
          </span>
        )}

        {effectiveSearchScope === 'book' && (
          <span className="text-[var(--mut)] tabular-nums">
            {lang === 'ur'
              ? 'نمبر پر جانے کے لیے Enter دبائیں'
              : 'Press Enter on a number to jump'}
          </span>
        )}
      </div>
    </div>
  );

  const cachedSearchResultsPanel = isCachedSearching ? (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap px-1">
        <p className="text-xs font-semibold text-[var(--mut)] tabular-nums">
          {lang === 'ur'
            ? `"${debouncedQuery.trim()}" کے ${allCachedFuzzyHitsUnfiltered.length} نتائج (${cachedCollectionCount} کیشڈ کتب میں)`
            : `${allCachedFuzzyHitsUnfiltered.length} match${allCachedFuzzyHitsUnfiltered.length === 1 ? '' : 'es'} for "${debouncedQuery.trim()}"`}
        </p>
        <button
          type="button"
          onClick={() => {
            setSearchQuery('');
            setDebouncedQuery('');
            setCachedBookFilter('all');
          }}
          className="text-xs font-semibold text-[var(--pri)] hover:underline"
        >
          {lang === 'ur' ? 'تلاش بند کریں' : 'Clear search'}
        </button>
      </div>

      {/* Matching Collection Titles */}
      {cachedCollectionMatches.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {cachedCollectionMatches.map(({ col }) => (
            <button
              key={col.bookId}
              type="button"
              onClick={() => onSelectBook(col.bookId)}
              className="shrink-0 inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] hover:border-[var(--pri)] text-xs font-semibold text-[var(--tx)] transition-colors"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: col.color }}
              />
              <span>{lang === 'ur' ? col.titleUr : col.titleEn}</span>
              <span className="text-[var(--mut)] tabular-nums">
                ({col.count.toLocaleString('en')})
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Collection Filter Row for multi-book hits */}
      {cachedHitsByBookCount.size > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCachedBookFilter('all')}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors tabular-nums ${
              cachedBookFilter === 'all'
                ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                : 'border-[var(--bd)] bg-[var(--card)] text-[var(--mut)] hover:text-[var(--tx)]'
            }`}
          >
            {lang === 'ur' ? 'سب' : 'All'} ({allCachedFuzzyHitsUnfiltered.length})
          </button>
          {Array.from(cachedHitsByBookCount.entries()).map(([bkId, cnt]) => {
            const bkInfo = allBooks.find((b) => b.id === bkId);
            const label = bkInfo ? (lang === 'ur' ? bkInfo.ur : bkInfo.en) : bkId;
            return (
              <button
                key={bkId}
                type="button"
                onClick={() => setCachedBookFilter(bkId)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors tabular-nums ${
                  cachedBookFilter === bkId
                    ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                    : 'border-[var(--bd)] bg-[var(--card)] text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                {label} ({cnt})
              </button>
            );
          })}
        </div>
      )}

      {cachedFuzzyHits.length === 0 ? (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)] space-y-2">
          <p>
            {cachedTotalCount === 0
              ? lang === 'ur'
                ? 'ابھی کوئی حدیث مجموعہ کیش نہیں ہے۔ کسی کتاب کو کھولیں یا "کتاب آف لائن محفوظ کریں" دبائیں تاکہ تمام کتب میں تلاش ہو سکے۔'
                : 'No Hadith collections are cached locally yet. Open a book or tap "Save Book Offline" to index it for fuzzy search.'
              : lang === 'ur'
                ? 'کیشڈ احادیث کے متن یا عنوانات میں کوئی نتیجہ نہیں ملا۔ کوئی دوسرا لفظ آزمائیں۔'
                : 'No matching Hadith text or titles found in your cached collections. Try another keyword or partial spelling.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {cachedFuzzyHits.slice(0, cachedResultLimit).map((hit) => {
            const { entry, matchedIn, matchedTokens } = hit;
            const h = entry.item;
            const bmId = makeHadithBookmarkId(entry.bookId, h.n, h.ar);
            const bookmarked = isBookmarked(bmId);
            const queued = pendingBookmarkIds.has(bmId);
            const bmTitle =
              lang === 'ur' ? `${h.bk} · حدیث ${h.n}` : `${h.bk} · Hadith ${h.n}`;
            const bmRef = h.ref ? `${bmTitle} (${localizeRef(h.ref, lang)})` : bmTitle;
            const matchBadgeLabel =
              matchedIn === 'both'
                ? lang === 'ur'
                  ? 'عنوان اور متن'
                  : 'Title & Text'
                : matchedIn === 'title'
                  ? lang === 'ur'
                    ? 'عنوان'
                    : 'Title'
                  : lang === 'ur'
                    ? 'متن'
                    : 'Text';

            return (
              <article
                key={entry.key}
                className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-xs font-bold text-[var(--acc)] tabular-nums">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: entry.bookColor }}
                      />
                      <span>
                        {renderFuzzyHighlightedText(h.bk, matchedTokens)} ·{' '}
                        {lang === 'ur' ? 'حدیث' : 'Hadith'} {h.n}
                        {h.g ? ` · ${localizeHadithGrade(h.g, lang)}` : ''}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg)] border border-[var(--bd)] text-[10px] font-semibold text-[var(--mut)]">
                        {matchBadgeLabel}
                      </span>
                    </div>
                    {(entry.sectionTitleLocalized || entry.sectionTitle) && (
                      <p className="text-xs font-semibold text-[var(--pri)]">
                        {renderFuzzyHighlightedText(
                          entry.sectionTitleLocalized || entry.sectionTitle,
                          matchedTokens
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 -m-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenSearchHit(hit)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[34px]"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{lang === 'ur' ? 'کھولیں' : 'Open'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: bmId,
                          type: 'hadith',
                          title: bmTitle,
                          arabic: h.ar,
                          translation: h.ur || '',
                          reference: bmRef,
                          surahNumber: 0,
                          ayahNumber: 0,
                          bookId: entry.bookId,
                          hadithNumber: String(h.n),
                        })
                      }
                      aria-pressed={bookmarked}
                      title={
                        queued
                          ? lang === 'ur'
                            ? 'آف لائن قطار میں'
                            : 'Queued offline'
                          : bookmarked
                            ? lang === 'ur'
                              ? 'بک مارک شدہ'
                              : 'Bookmarked'
                            : lang === 'ur'
                              ? 'بک مارک'
                              : 'Bookmark'
                      }
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                        bookmarked
                          ? 'text-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)]'
                          : 'text-[var(--pri)] hover:bg-[var(--pri)]/10'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareCardItem(h)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--pri)] hover:bg-[var(--pri)]/10 transition-colors"
                      aria-label={lang === 'ur' ? 'شیئر کارڈ بنائیں' : 'Create Share Card'}
                      title={lang === 'ur' ? 'شیئر کارڈ' : 'Share Card'}
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenMenu(h)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--pri)] hover:bg-[var(--pri)]/10 transition-colors"
                      aria-label="More options"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {h.ar && (
                  <div className="font-arabic text-[var(--tx)]">
                    {renderFuzzyHighlightedText(h.ar, matchedTokens)}
                  </div>
                )}
                {h.ur && (
                  <div
                    className={`text-[var(--mut)] ${
                      h.lt === 'en' ? 'font-urdu-ltr' : 'font-urdu'
                    }`}
                  >
                    {renderFuzzyHighlightedText(h.ur, matchedTokens)}
                  </div>
                )}
              </article>
            );
          })}

          {cachedFuzzyHits.length > cachedResultLimit && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setCachedResultLimit((prev) => prev + 25)}
                className="px-6 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold hover:border-[var(--pri)] min-h-[44px]"
              >
                {lang === 'ur' ? 'مزید نتائج دکھائیں' : 'Show more results'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  ) : null;

  if (view === 'hbooks') {
    return (
      <div className="space-y-4">
        {topSearchBar}

        {cachedSearchResultsPanel || (
          <>
            <div className="pill-bar-track inline-flex items-center p-1 gap-1">
              <button
                type="button"
                onClick={() => setBooksTab('books')}
                className={`px-4 py-2 rounded-full text-sm font-bold transition-colors duration-200 min-h-[40px] ${
                  booksTab === 'books'
                    ? 'pill-bar-thumb'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                {lang === 'ur' ? 'حدیث کی کتابیں' : 'Books'}
              </button>
              <button
                type="button"
                onClick={() => setBooksTab('bookmarks')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-colors duration-200 min-h-[40px] tabular-nums ${
                  booksTab === 'bookmarks'
                    ? 'pill-bar-thumb'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ur' ? 'بک مارکس' : 'Bookmarks'} ({hadithBookmarks.length})
                </span>
              </button>
            </div>

            {booksTab === 'bookmarks' ? (
              hadithBookmarks.length === 0 ? (
                <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)]">
                  {lang === 'ur'
                    ? 'ابھی کوئی حدیث بک مارک نہیں کی گئی۔ کسی بھی حدیث پر بک مارک بٹن دبائیں۔'
                    : 'No Hadiths bookmarked yet. Tap the bookmark icon on any Hadith while reading.'}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                      {lang === 'ur'
                        ? `${hadithBookmarks.length} محفوظ احادیث`
                        : `${hadithBookmarks.length} saved Hadith${hadithBookmarks.length === 1 ? '' : 's'}`}
                    </span>
                    <button
                      type="button"
                      disabled={exportingBookmarksPdf}
                      onClick={async () => {
                        if (exportingBookmarksPdf || hadithBookmarks.length === 0) return;
                        setExportingBookmarksPdf(true);
                        try {
                          await exportBookmarksPdfFile({
                            bookmarks: hadithBookmarks,
                            lang,
                            scope: 'hadith',
                          });
                          onToast(
                            lang === 'ur'
                              ? 'محفوظ احادیث کی پی ڈی ایف تیار ہو گئی'
                              : 'Saved Hadiths exported to PDF'
                          );
                        } catch {
                          onToast(
                            lang === 'ur'
                              ? 'پی ڈی ایف تیار کرنے میں مسئلہ آیا'
                              : 'Could not export PDF'
                          );
                        } finally {
                          setExportingBookmarksPdf(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[var(--pri)]/45 bg-[color-mix(in_srgb,var(--pri)_11%,transparent)] text-xs font-bold text-[var(--pri)] hover:bg-[var(--pri)] hover:text-[var(--on)] transition-colors min-h-[38px] disabled:opacity-50 whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ur'
                          ? exportingBookmarksPdf
                            ? 'پی ڈی ایف تیار ہو رہی ہے...'
                            : 'پی ڈی ایف محفوظ کریں'
                          : exportingBookmarksPdf
                            ? 'Generating PDF...'
                            : 'Export PDF'}
                      </span>
                    </button>
                  </div>
                  {hadithBookmarks.map((bm) => {
                    const isPending = pendingBookmarkIds.has(bm.id);
                    return (
                      <article
                        key={bm.id}
                        className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 shadow-sm space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 text-xs font-bold text-[var(--acc)] tabular-nums">
                            <span>{localizeRef(bm.title, lang)}</span>
                            {isPending && (
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                <CloudOff className="w-3.5 h-3.5" />
                                {lang === 'ur' ? 'آف لائن قطار' : 'Queued offline'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {bm.bookId && allBooks.some((bk) => bk.id === bm.bookId) && (
                              <button
                                type="button"
                                onClick={() => onSelectBook(bm.bookId)}
                                className="px-3 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[38px]"
                              >
                                {lang === 'ur' ? 'کتاب کھولیں' : 'Open book'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setShareCardItem({
                                  n: bm.hadithNumber || '',
                                  ar: bm.arabic,
                                  ur: bm.translation,
                                  g: '',
                                  bk: bm.title.split('·')[0]?.trim() || '',
                                  sec: '',
                                  ref: bm.reference,
                                  url: '',
                                })
                              }
                              className="w-9 h-9 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--pri)]"
                              aria-label={lang === 'ur' ? 'شیئر کارڈ بنائیں' : 'Create Share Card'}
                              title={lang === 'ur' ? 'شیئر کارڈ' : 'Share Card'}
                            >
                              <Share2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onToggleBookmark({
                                  id: bm.id,
                                  type: 'hadith',
                                  title: bm.title,
                                  arabic: bm.arabic,
                                  translation: bm.translation,
                                  reference: bm.reference,
                                  surahNumber: 0,
                                  ayahNumber: 0,
                                  bookId: bm.bookId,
                                  hadithNumber: bm.hadithNumber,
                                })
                              }
                              className="w-9 h-9 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-rose-500"
                              aria-label={lang === 'ur' ? 'بک مارک ہٹائیں' : 'Remove bookmark'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="font-arabic text-[var(--tx)]">{bm.arabic}</p>
                        {bm.translation && (
                          <p className="font-urdu text-sm text-[var(--mut)]">{bm.translation}</p>
                        )}
                        <p className="text-xs text-[var(--mut)]">{localizeRef(bm.reference, lang)}</p>
                      </article>
                    );
                  })}
                </div>
              )
            ) : filteredBooks.length === 0 ? (
              <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)] flex items-center justify-between gap-3 flex-wrap">
                <span>
                  {lang === 'ur'
                    ? 'اس موضوع میں کوئی کتاب نہیں ملی۔'
                    : 'No Hadith collections match this theme.'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTheme('all')}
                  className="px-4 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[38px]"
                >
                  {lang === 'ur' ? 'تمام کتب دکھائیں' : 'Show all collections'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {activeTheme !== 'all' && (
                  <div className="flex items-center justify-between gap-2 px-1 text-xs text-[var(--mut)]">
                    <span className="tabular-nums">
                      {lang === 'ur'
                        ? `${HADITH_THEMES.find((t) => t.id === activeTheme)?.ur || ''} میں ${filteredBooks.length} کتب`
                        : `${filteredBooks.length} collection${filteredBooks.length === 1 ? '' : 's'} in ${HADITH_THEMES.find((t) => t.id === activeTheme)?.en || ''}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTheme('all')}
                      className="font-semibold text-[var(--pri)] hover:underline"
                    >
                      {lang === 'ur' ? 'سب دکھائیں' : 'Show all'}
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredBooks.map((bk) => {
                    const total =
                      bk.source === 'custom'
                        ? bk.customData?.hadith?.length || 0
                        : bookTotals[bk.id] || 0;
                    const isFullOffline = bk.source === 'custom' || fullOfflineBooks.has(bk.id);
                    const isPartialOffline = !isFullOffline && partialOfflineBooks.has(bk.id);
                    return (
                      <button
                        key={bk.id}
                        onClick={() => onSelectBook(bk.id)}
                        className="relative flex flex-col items-center justify-center gap-2 min-h-[152px] rounded-[22px] border border-[var(--bd)]/80 bg-[var(--card)] p-4 text-center shadow-sm hover:border-[var(--pri)] active:scale-[0.98] transition-all"
                      >
                        {(isFullOffline || isPartialOffline) && (
                          <span
                            className={`absolute top-2.5 end-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isFullOffline
                                ? 'bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)]'
                                : 'bg-[var(--bg)] border border-[var(--bd)] text-[var(--mut)]'
                            }`}
                          >
                            {isFullOffline ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{lang === 'ur' ? 'آف لائن' : 'Offline'}</span>
                              </>
                            ) : (
                              <>
                                <WifiOff className="w-3 h-3" />
                                <span>{lang === 'ur' ? 'کیشڈ' : 'Cached'}</span>
                              </>
                            )}
                          </span>
                        )}
                        <span
                          className="font-arabic text-2xl sm:text-3xl leading-normal"
                          style={{ color: bk.color }}
                        >
                          {bk.ar}
                        </span>
                        <span className="font-bold text-sm text-[var(--tx)]">
                          {lang === 'ur' ? bk.ur : bk.en}
                        </span>
                        {total > 0 && (
                          <span className="text-xs text-[var(--mut)] tabular-nums">
                            {total.toLocaleString('en')} {lang === 'ur' ? 'احادیث' : 'hadith'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
        <HadithShareCardModal
          item={shareCardItem}
          lang={lang}
          onClose={() => setShareCardItem(null)}
          onToast={onToast}
        />
      </div>
    );
  }

  const totalMax =
    currentBook.source === 'custom'
      ? currentBook.customData?.hadith?.length || 0
      : bookTotals[currentBook.id] || 0;

  const canShowMore =
    displayedHadiths.length > visibleLimit ||
    (currentBook.source === 'api' &&
      selectedSection === 'all' &&
      jumpNumber === null &&
      secIndexRef.current < pendingSecIdsRef.current.length);

  return (
    <div className="space-y-4">
      {topSearchBar}

      {cachedSearchResultsPanel ? (
        cachedSearchResultsPanel
      ) : (
        <>
          <button
            onClick={onBackToBooks}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
          >
            {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {lang === 'ur' ? 'حدیث کی کتابیں' : 'Hadith books'}
          </button>

          {/* Book Header & Navigation */}
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h2 className="font-display text-2xl font-bold text-[var(--pri)]">
                  {lang === 'ur' ? currentBook.ur : currentBook.en}
                </h2>
                {currentBook.source !== 'custom' &&
                  (fullOfflineBooks.has(currentBook.id) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] text-[11px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ur' ? 'مکمل آف لائن دستیاب' : 'Full Offline Ready'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={savingBookOffline}
                      onClick={saveCurrentBookOffline}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] disabled:opacity-60 min-h-[34px]"
                    >
                      <Download className="w-3.5 h-3.5 text-[var(--pri)]" />
                      <span className="tabular-nums">
                        {savingBookOffline
                          ? lang === 'ur'
                            ? `محفوظ ہو رہا ہے ${saveBookPct ?? 0}%`
                            : `Saving ${saveBookPct ?? 0}%`
                          : lang === 'ur'
                            ? 'کتاب آف لائن محفوظ کریں'
                            : 'Save Book Offline'}
                      </span>
                    </button>
                  ))}
              </div>
              {sections.length > 0 && (
                <select
                  value={selectedSection}
                  onChange={(e) => handleSectionChange(e.target.value)}
                  className="max-w-full sm:max-w-[260px] rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--tx)] min-h-[40px]"
                >
                  <option value="all">
                    {lang === 'ur' ? 'پوری کتاب (تمام احادیث)' : 'Whole book (all hadith)'}
                  </option>
                  {sections.map(([id, title]) => (
                    <option key={id} value={id}>
                      {id}. {localizeHadithSectionTitle(title, lang)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {offlinePartialNote && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-[var(--tx)]">
                {offlinePartialNote}
              </div>
            )}

            <button
              onClick={() => {
                setPickerInput('');
                setPickerRangeStart(Math.floor(((jumpNumber || 1) - 1) / 100) * 100 + 1);
                setPickerOpen(true);
              }}
              className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--bd)] bg-[color-mix(in_srgb,var(--pri)_8%,var(--card))] px-4 py-3 text-start hover:border-[var(--pri)] transition-colors min-h-[48px]"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-[var(--tx)]">
                <ScrollText className="w-4 h-4 text-[var(--pri)]" />
                {lang === 'ur' ? 'حدیث نمبر' : 'Hadith number'}
              </span>
              <span className="text-xs text-[var(--mut)] tabular-nums" dir="ltr">
                {totalMax > 0 ? `1 – ${totalMax}` : ''}
              </span>
            </button>
          </div>

      {/* Previous / Next Hadith Number Nav */}
      {jumpNumber !== null && (
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => gotoHadithNumber(Math.max(1, jumpNumber - 1))}
            disabled={jumpNumber <= 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold disabled:opacity-40 min-h-[44px]"
          >
            {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {lang === 'ur' ? 'پچھلی' : 'Previous'}
          </button>
          <span className="text-sm font-bold text-[var(--tx)] tabular-nums">
            {lang === 'ur' ? 'حدیث' : 'Hadith'} {jumpNumber}
          </span>
          <button
            onClick={() => gotoHadithNumber(jumpNumber + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
          >
            {lang === 'ur' ? 'اگلی' : 'Next'}
            {lang === 'ur' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Hadith Cards */}
      {loading && (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)] text-center">
          {lang === 'ur' ? 'لوڈ ہو رہا ہے…' : 'Loading…'}
        </div>
      )}
      {!loading && errorMsg && (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)]">
          {errorMsg}
        </div>
      )}
      {!loading && !errorMsg && displayedHadiths.length === 0 && (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)] flex items-center justify-between gap-3 flex-wrap">
          <span>
            {activeTheme !== 'all'
              ? lang === 'ur'
                ? 'اس باب کی لوڈ شدہ احادیث میں اس موضوع کا کوئی نتیجہ نہیں ملا۔'
                : 'No loaded Hadiths in this view match the selected theme.'
              : lang === 'ur'
                ? 'کچھ نہیں ملا۔'
                : 'Nothing found.'}
          </span>
          {activeTheme !== 'all' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTheme('all')}
                className="px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] min-h-[38px]"
              >
                {lang === 'ur' ? 'اس کتاب کی تمام احادیث' : 'Show all in book'}
              </button>
              <button
                type="button"
                onClick={onBackToBooks}
                className="px-3.5 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[38px]"
              >
                {lang === 'ur' ? 'اس موضوع کی کتابیں دیکھیں' : 'Browse theme books'}
              </button>
            </div>
          )}
        </div>
      )}

      {!loading && currentBook.source === 'hdj' && lang === 'ur' && displayedHadiths.length > 0 && (
        <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3.5 py-2.5 text-xs text-[var(--mut)]">
          نوٹ: اس کتاب کا مستند عربی متن مکمل ہے؛ اردو ترجمہ دستیاب نہ ہونے کے باعث انگریزی ترجمہ دکھایا جا رہا ہے۔
        </div>
      )}

      {!loading && displayedHadiths.length > 0 && (() => {
        const bookHighlightTokens =
          effectiveSearchScope === 'book' && searchQuery.trim()
            ? normalizeFuzzyText(searchQuery).split(' ').filter(Boolean)
            : [];
        return (
          <div className="space-y-3">
            {displayedHadiths.slice(0, visibleLimit).map((h, i) => {
              const bmTitle =
                lang === 'ur' ? `${h.bk} · حدیث ${h.n}` : `${h.bk} · Hadith ${h.n}`;
              const bmRef = h.ref
                ? `${bmTitle} (${localizeRef(h.ref, lang)})`
                : bmTitle;
              return (
                <article
                  key={`${h.n}-${i}`}
                  className="relative rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[var(--acc)] tabular-nums">
                      {renderFuzzyHighlightedText(
                        `${h.bk} · ${lang === 'ur' ? 'حدیث' : 'Hadith'} ${h.n}${h.g ? ` · ${localizeHadithGrade(h.g, lang)}` : ''}`,
                        bookHighlightTokens
                      )}
                    </span>
                    <div className="flex items-center gap-1 -m-2">
                      {(() => {
                        const bmId = makeHadithBookmarkId(currentBook.id, h.n, h.ar);
                        const bookmarked = isBookmarked(bmId);
                        const queued = pendingBookmarkIds.has(bmId);
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBookmark({
                                id: bmId,
                                type: 'hadith',
                                title: bmTitle,
                                arabic: h.ar,
                                translation: h.ur || '',
                                reference: bmRef,
                                surahNumber: 0,
                                ayahNumber: 0,
                                bookId: currentBook.id,
                                hadithNumber: String(h.n),
                              })
                            }
                            aria-pressed={bookmarked}
                            aria-label={
                              bookmarked
                                ? lang === 'ur'
                                  ? 'بک مارک ہٹائیں'
                                  : 'Remove bookmark'
                                : lang === 'ur'
                                  ? 'حدیث بک مارک کریں'
                                  : 'Bookmark hadith'
                            }
                            title={
                              queued
                                ? lang === 'ur'
                                  ? 'آف لائن قطار میں'
                                  : 'Queued offline'
                                : bookmarked
                                  ? lang === 'ur'
                                    ? 'بک مارک شدہ'
                                    : 'Bookmarked'
                                  : lang === 'ur'
                                    ? 'بک مارک'
                                    : 'Bookmark'
                            }
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                              bookmarked
                                ? 'text-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)]'
                                : 'text-[var(--pri)] hover:bg-[var(--pri)]/10'
                            }`}
                          >
                            <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
                          </button>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => setShareCardItem(h)}
                        className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--pri)] hover:bg-[var(--pri)]/10 transition-colors"
                        aria-label={lang === 'ur' ? 'شیئر کارڈ بنائیں' : 'Create Share Card'}
                        title={lang === 'ur' ? 'شیئر کارڈ' : 'Share Card'}
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenMenu(h)}
                        className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--pri)] hover:bg-[var(--pri)]/10 transition-colors"
                        aria-label="More options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="font-arabic text-[var(--tx)] mb-3">
                    {renderFuzzyHighlightedText(h.ar, bookHighlightTokens)}
                  </div>
                  {h.ur && (
                    <div
                      className={`text-[var(--mut)] ${
                        h.lt === 'en' ? 'font-urdu-ltr' : 'font-urdu'
                      }`}
                    >
                      {renderFuzzyHighlightedText(h.ur, bookHighlightTokens)}
                    </div>
                  )}
                </article>
              );
            })}

            {canShowMore && (
              <div className="text-center pt-2">
                <button
                  onClick={handleShowMore}
                  className="px-6 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold hover:border-[var(--pri)] min-h-[44px]"
                >
                  {lang === 'ur' ? 'مزید دکھائیں' : 'Show more'}
                </button>
              </div>
            )}
          </div>
        );
      })()}
        </>
      )}

      {/* Number Picker Modal */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[var(--card)] border border-[var(--bd)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-lg font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'حدیث نمبر' : 'Hadith number'}
                </h3>
                {totalMax > 0 && (
                  <p className="text-xs text-[var(--mut)] tabular-nums" dir="ltr">
                    1 – {totalMax}
                  </p>
                )}
              </div>
              <button
                onClick={() => setPickerOpen(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--mut)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 mb-3">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={pickerInput}
                onChange={(e) => setPickerInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && gotoHadithNumber(Number(pickerInput))}
                placeholder="1"
                className="flex-1 rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--tx)] min-h-[44px]"
              />
              <button
                onClick={() => gotoHadithNumber(Number(pickerInput))}
                className="px-5 py-2.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-sm font-semibold min-h-[44px]"
              >
                {lang === 'ur' ? 'جائیں' : 'Go'}
              </button>
            </div>

            {totalMax > 0 && (
              <>
                <div
                  className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto mb-3"
                  dir="ltr"
                >
                  {Array.from(
                    { length: Math.ceil(totalMax / 100) },
                    (_, idx) => idx * 100 + 1
                  ).map((start) => (
                    <button
                      key={start}
                      onClick={() => setPickerRangeStart(start)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums border ${
                        pickerRangeStart === start
                          ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                          : 'border-[var(--bd)] text-[var(--tx)]'
                      }`}
                    >
                      {start}–{Math.min(totalMax, start + 99)}
                    </button>
                  ))}
                </div>

                <div
                  className="grid grid-cols-5 gap-1.5 max-h-56 overflow-y-auto"
                  dir="ltr"
                >
                  {Array.from(
                    {
                      length: Math.max(
                        0,
                        Math.min(totalMax, pickerRangeStart + 99) - pickerRangeStart + 1
                      ),
                    },
                    (_, i) => pickerRangeStart + i
                  ).map((num) => (
                    <button
                      key={num}
                      onClick={() => gotoHadithNumber(num)}
                      className="py-2 rounded-xl border border-[var(--bd)] text-sm font-medium text-[var(--tx)] hover:border-[var(--pri)] tabular-nums"
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <HadithShareCardModal
        item={shareCardItem}
        lang={lang}
        onClose={() => setShareCardItem(null)}
        onToast={onToast}
      />
    </div>
  );
};
