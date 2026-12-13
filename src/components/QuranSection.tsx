import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookCheck,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudOff,
  Copy,
  Download,
  FileDown,
  Heart,
  MoreVertical,
  Play,
  Search,
  Share2,
  Square,
  Trash2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ConfettiBurst,
  type JuzProgressItem,
  QuranProgressModal,
} from './QuranProgressModal';
import {
  BISMILLAH,
  FALLBACK_SURAHS,
  getSurahName,
  QARIS,
  QURAN_JUZ_DATA,
  SURAH_AYAH_COUNTS,
  SURAH_NAMES,
  SURAH_NAMES_UR,
  TRANSLATION_AUDIO,
  TRANSLATION_LANGS,
} from '../data/islamicData';
import type { BookmarkDraft } from '../hooks/useBookmarks';
import type { BookmarkItem, Lang, SurahData, SurahOfflinePayload } from '../types/islam01';
import { makeQuranBookmarkId } from '../utils/bookmarkQueue';
import { exportBookmarksPdfFile } from '../utils/bookmarksPdfExport';
import { localizeRef } from '../utils/localize';
import {
  cacheQuranAudioUrl,
  cacheSurahAudioFiles,
  fetchJsonOfflineFirst,
  getAnyCachedSurahData,
  getCachedSurahAudioCount,
  getCachedSurahSet,
  notifyOfflineCacheUpdated,
  OFFLINE_CACHE_EVENT,
  putCacheJson,
  QURAN_API_CACHE,
  readCacheJson,
  removeSurahAudioCache,
  resolvePlayableAudioSrc,
  sendUrlsToServiceWorkerCache,
} from '../utils/offlineContent';
import { copyToClipboard, shareArabicAndTranslation } from '../utils/share';
import { getStore, IDB, setStore } from '../utils/storage';

interface SurahMeta {
  arName: string;
  ayahCount: number;
}

interface QuranSearchMatch {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
  isRtl: boolean;
}

interface QuranSectionProps {
  lang: Lang;
  view: 'qlist' | 'quran';
  translationLang: string;
  arabicFont: string;
  fontSize: number;
  qariId: string;
  transAudioId: string;
  favourites: number[];
  lastReadSurah: number | null;
  onToggleFav: (surahIdx: number) => void;
  onSelectSurah: (surahIdx: number) => void;
  onMarkSurahCompleted?: (surahIdx: number | null) => void;
  onBackToList: () => void;
  onChangeFontSize: (delta: number) => void;
  onChangeTranslationLang: (code: string) => void;
  onChangeQari: (id: string) => void;
  onChangeTransAudio: (id: string) => void;
  bookmarks: BookmarkItem[];
  pendingBookmarkIds: Set<string>;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (draft: BookmarkDraft) => void;
  jumpTarget?: { surahIdx: number; verseIdx: number; nonce: number } | null;
  onToast: (msg: string) => void;
}

const stripBismillahCheck = (w: string) =>
  w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/\u0671/g, '\u0627');

const normalizeArabicSearch = (s: string) =>
  s
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647');

const toArabicDigits = (n: number) =>
  String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

const pad3 = (n: number) => String(n).padStart(3, '0');

export const QuranSection: React.FC<QuranSectionProps> = ({
  lang,
  view,
  translationLang,
  arabicFont,
  fontSize,
  qariId,
  transAudioId,
  favourites,
  lastReadSurah,
  onToggleFav,
  onSelectSurah,
  onMarkSurahCompleted,
  onBackToList,
  onChangeFontSize,
  onChangeTranslationLang,
  onChangeQari,
  onChangeTransAudio,
  bookmarks,
  pendingBookmarkIds,
  isBookmarked,
  onToggleBookmark,
  jumpTarget,
  onToast,
}) => {
  const [surahMeta, setSurahMeta] = useState<SurahMeta[] | null>(() => {
    try {
      const raw = getStore('sl');
      if (!raw) return null;
      const arr = JSON.parse(raw) as [string, number][];
      return arr.map((x) => ({ arName: x[0], ayahCount: x[1] }));
    } catch {
      return null;
    }
  });

  const [listFilter, setListFilter] = useState<'all' | 'juz' | 'fav' | 'bookmarks'>('all');
  const [listSlideDir, setListSlideDir] = useState<number>(1);
  const [exportingBookmarksPdf, setExportingBookmarksPdf] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const raw = getStore('q_hist');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 8)
        : [];
    } catch {
      return [];
    }
  });

  const [currentSurahIdx, setCurrentSurahIdx] = useState<number>(() => {
    const saved = getStore('sur');
    const idx = saved ? Number(saved) : 0;
    return idx >= 0 && idx < 114 ? idx : 0;
  });

  const [surahData, setSurahData] = useState<SurahData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [offlineFallbackNote, setOfflineFallbackNote] = useState('');
  const [playingVerse, setPlayingVerse] = useState<number | null>(null);
  const [highlightedVerse, setHighlightedVerse] = useState<number | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [cachedSurahNumbers, setCachedSurahNumbers] = useState<Set<number>>(() => new Set());
  const [hasFullOfflineQuran, setHasFullOfflineQuran] = useState(false);
  const [downloadingAllQuran, setDownloadingAllQuran] = useState(false);
  const [surahAudioCachedCount, setSurahAudioCachedCount] = useState(0);
  const [downloadingSurahAudio, setDownloadingSurahAudio] = useState(false);
  const [audioDownloadProgress, setAudioDownloadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [inlineCelebrationKey, setInlineCelebrationKey] = useState(0);
  const [inlineCelebrating, setInlineCelebrating] = useState(false);
  const [modalCelebrationKey, setModalCelebrationKey] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const [selectedJuzNum, setSelectedJuzNum] = useState<number>(() => {
    if (lastReadSurah === null) return 1;
    const surahNum = Math.min(114, Math.max(1, lastReadSurah + 1));
    const found = QURAN_JUZ_DATA.find(
      (j) => surahNum >= j.startSurah && surahNum <= j.endSurah
    );
    return found?.juz ?? 1;
  });

  // Global Quran text keyword search state
  const [keywordMatches, setKeywordMatches] = useState<QuranSearchMatch[]>([]);
  const [keywordCount, setKeywordCount] = useState(0);
  const [searchingQuran, setSearchingQuran] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const audioDownloadAbortRef = useRef<AbortController | null>(null);
  const playTokenRef = useRef(0);
  const transAudioCacheRef = useRef<Record<string, string[]>>({});
  const verseRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const pendingScrollVerseRef = useRef<number | null>(null);

  const refreshCachedSurahStatus = useCallback(async () => {
    const summary = await getCachedSurahSet();
    setCachedSurahNumbers(summary.surahNumbers);
    setHasFullOfflineQuran(summary.hasFullBundle);
  }, []);

  useEffect(() => {
    void refreshCachedSurahStatus();
    const onUpdated = () => {
      void refreshCachedSurahStatus();
    };
    window.addEventListener(OFFLINE_CACHE_EVENT, onUpdated);
    return () => window.removeEventListener(OFFLINE_CACHE_EVENT, onUpdated);
  }, [refreshCachedSurahStatus]);

  useEffect(() => {
    if (lastReadSurah === null) return;
    const surahNum = Math.min(114, Math.max(1, lastReadSurah + 1));
    const found = QURAN_JUZ_DATA.find(
      (j) => surahNum >= j.startSurah && surahNum <= j.endSurah
    );
    if (found) setSelectedJuzNum(found.juz);
  }, [lastReadSurah]);

  // Sync audio instance & clean up active object URLs/aborts on unmount
  useEffect(() => {
    audioRef.current = new Audio();
    return () => {
      playTokenRef.current++;
      audioRef.current?.pause();
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
      audioDownloadAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!optionsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOptionsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [optionsOpen]);

  // Load Surah metadata list offline-first with bundled ayah counts fallback
  useEffect(() => {
    if (surahMeta) return;
    const builtInMeta: SurahMeta[] = SURAH_NAMES_UR.map((arName, idx) => ({
      arName,
      ayahCount: SURAH_AYAH_COUNTS[idx] || 0,
    }));

    fetchJsonOfflineFirst<{ data?: { name: string; numberOfAyahs: number }[] }>(
      'https://api.alquran.cloud/v1/surah',
      {
        idbKey: 'quran_surah_meta',
        cacheName: QURAN_API_CACHE,
      }
    )
      .then((j) => {
        if (Array.isArray(j.data) && j.data.length === 114) {
          const mapped: SurahMeta[] = j.data.map((x) => ({
            arName: x.name.replace(/^سورة\s*/, ''),
            ayahCount: x.numberOfAyahs,
          }));
          setSurahMeta(mapped);
          setStore('sl', JSON.stringify(mapped.map((m) => [m.arName, m.ayahCount])));
        } else {
          setSurahMeta(builtInMeta);
        }
      })
      .catch(() => {
        setSurahMeta(builtInMeta);
      });
  }, [surahMeta]);

  // Load current Surah content when reading (IDB bundle -> IDB surah -> CacheStorage -> localStorage -> Network -> Cross-fallback)
  useEffect(() => {
    if (view !== 'quran') return;
    let cancelled = false;
    const surahNumber = currentSurahIdx + 1;
    setStore('sur', String(currentSurahIdx));

    const loadSurah = async () => {
      setLoading(true);
      setErrorMsg('');
      setOfflineFallbackNote('');
      const isIndoPak = arabicFont === 'IndoPak';
      const cacheKey = `q2${surahNumber}${isIndoPak ? 'i' : ''}${translationLang}`;
      const idbSurahKey = `q_surah:${surahNumber}:${isIndoPak ? 'ip' : 'ut'}:${translationLang}`;
      const edition =
        TRANSLATION_LANGS.find((l) => l.code === translationLang)?.quranEdition || 'ur.jalandhry';
      const apiUrl = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,${edition}`;

      try {
        // 1. Check Offline IndexedDB full bundle for Urdu/Punjabi/Arabic Uthmani
        if (!isIndoPak && ['ur', 'pa', 'ar'].includes(translationLang)) {
          const offlineQ = await IDB.get<SurahOfflinePayload>('quran');
          if (offlineQ && offlineQ['quran-uthmani'] && offlineQ['ur.jalandhry']) {
            const A = offlineQ['quran-uthmani'][surahNumber - 1].ayahs;
            const U = offlineQ['ur.jalandhry'][surahNumber - 1].ayahs;
            const ar = A.map((a) => a.t);
            const ur = U.map((a) => (translationLang === 'ar' ? '' : a.t));
            const nums = A.map((a) => a.n);
            if (surahNumber > 1 && surahNumber !== 9) {
              const words = ar[0].split(' ');
              if (stripBismillahCheck(words[0]).startsWith('بسم')) {
                ar[0] = words.slice(4).join(' ');
              }
            }
            if (!cancelled) {
              setSurahData({
                ar,
                ur,
                nums,
                b: surahNumber > 1 && surahNumber !== 9 ? 1 : 0,
                sn: surahNumber,
              });
              setLoading(false);
            }
            return;
          }
        }

        // 2. Check IndexedDB per-surah cache (no 5MB localStorage limit)
        const idbCached = await IDB.get<SurahData>(idbSurahKey);
        if (idbCached?.ar?.length) {
          if (!cancelled) {
            setSurahData({ ...idbCached, sn: surahNumber });
            setLoading(false);
          }
          return;
        }

        // 3. Check localStorage legacy cache & migrate to IDB
        const cachedRaw = getStore(cacheKey);
        if (cachedRaw) {
          try {
            const parsed = JSON.parse(cachedRaw) as SurahData;
            if (parsed?.ar?.length) {
              IDB.set(idbSurahKey, parsed).catch(() => {});
              if (!cancelled) {
                setSurahData({ ...parsed, sn: surahNumber });
                setLoading(false);
              }
              return;
            }
          } catch {
            // refetch
          }
        }

        // 4. Check CacheStorage (SW / Cache API) before hitting network
        type ApiSurahJson = {
          data: [
            { ayahs: { text: string; number: number }[] },
            { ayahs: { text: string }[] },
          ];
        };
        let json = await readCacheJson<ApiSurahJson>(apiUrl, QURAN_API_CACHE);
        let fetchedFromNetwork = false;
        if (!json) {
          const res = await fetch(apiUrl);
          if (!res.ok) throw new Error('Fetch failed');
          json = (await res.json()) as ApiSurahJson;
          fetchedFromNetwork = true;
          await putCacheJson(QURAN_API_CACHE, apiUrl, json);
        }

        let ar: string[] = json.data[0].ayahs.map((a) => a.text);
        const ur: string[] = json.data[1].ayahs.map((a) =>
          translationLang === 'ar' ? '' : a.text
        );
        const nums: number[] = json.data[0].ayahs.map((a) => a.number);

        if (isIndoPak) {
          const ipUrl = `https://api.quran.com/api/v4/quran/verses/indopak?chapter_number=${surahNumber}`;
          try {
            let ipJson = await readCacheJson<{ verses: { text_indopak: string }[] }>(
              ipUrl,
              QURAN_API_CACHE
            );
            if (!ipJson) {
              const ipRes = await fetch(ipUrl);
              if (ipRes.ok) {
                ipJson = (await ipRes.json()) as { verses: { text_indopak: string }[] };
                await putCacheJson(QURAN_API_CACHE, ipUrl, ipJson);
              }
            }
            const ipVerses = ipJson?.verses?.map((v) => v.text_indopak) || [];
            if (ipVerses.length === ar.length) ar = ipVerses;
          } catch {
            // fallback to uthmani
          }
        }

        if (surahNumber > 1 && surahNumber !== 9) {
          const words = ar[0].split(' ');
          if (stripBismillahCheck(words[0]).startsWith('بسم')) {
            ar[0] = words.slice(4).join(' ');
          }
        }

        const payload: SurahData = {
          ar,
          ur,
          nums,
          b: surahNumber > 1 && surahNumber !== 9 ? 1 : 0,
          sn: surahNumber,
        };
        await IDB.set(idbSurahKey, payload).catch(() => {});
        setStore(cacheKey, JSON.stringify(payload));
        if (fetchedFromNetwork) {
          void sendUrlsToServiceWorkerCache('quran', [apiUrl]);
          notifyOfflineCacheUpdated();
        }
        if (!cancelled) {
          setSurahData(payload);
        }
      } catch {
        // Offline cross-fallback: check full offline Quran bundle OR any cached language/script variant for this Surah
        const crossCached = await getAnyCachedSurahData(surahNumber, translationLang);
        if (!cancelled && crossCached) {
          setSurahData(crossCached.data);
          if (crossCached.isFallbackLang) {
            setOfflineFallbackNote(
              lang === 'ur'
                ? 'آف لائن موڈ: اس سورت کا محفوظ شدہ عربی/اردو نسخہ دکھایا جا رہا ہے۔'
                : 'Offline mode: showing previously cached version of this Surah.'
            );
          }
          setLoading(false);
          return;
        }

        const fallback = FALLBACK_SURAHS[surahNumber];
        if (!cancelled) {
          if (fallback) {
            setSurahData({ ...fallback, sn: surahNumber });
          } else {
            setSurahData(null);
            setErrorMsg(
              lang === 'ur'
                ? 'انٹرنیٹ نہیں ہے۔ مکمل قرآن آف لائن محفوظ کرنے کے لیے فہرست میں "آف لائن محفوظ کریں" یا سیٹنگز استعمال کریں۔'
                : 'No internet connection. Save the Quran offline from the Surah list or Settings → Offline Storage.'
            );
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadSurah();
    return () => {
      cancelled = true;
    };
  }, [view, currentSurahIdx, arabicFont, translationLang, lang]);

  // Handle external verse jump request (e.g. from saved bookmarks)
  useEffect(() => {
    if (!jumpTarget) return;
    pendingScrollVerseRef.current = jumpTarget.verseIdx;
    setHighlightedVerse(jumpTarget.verseIdx);
    if (jumpTarget.surahIdx === currentSurahIdx && view === 'quran' && !loading && surahData) {
      pendingScrollVerseRef.current = null;
      setTimeout(() => {
        verseRefs.current[jumpTarget.verseIdx]?.scrollIntoView({
          block: 'center',
          behavior: 'smooth',
        });
      }, 60);
    } else {
      setCurrentSurahIdx(jumpTarget.surahIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpTarget?.nonce]);

  // Scroll to target Ayah after loading when opened from keyword/reference search or bookmark
  useEffect(() => {
    if (view !== 'quran' || loading || !surahData) return;
    const targetIdx = pendingScrollVerseRef.current;
    if (targetIdx === null) return;
    pendingScrollVerseRef.current = null;
    setHighlightedVerse(targetIdx);
    const t = setTimeout(() => {
      verseRefs.current[targetIdx]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 80);
    return () => clearTimeout(t);
  }, [view, loading, surahData]);

  // Run full-Quran keyword search (offline IDB bundle + cached surahs, then alquran.cloud search API)
  const searchIndividuallyCachedSurahs = async (q: string): Promise<QuranSearchMatch[]> => {
    const qNorm = normalizeArabicSearch(q).toLowerCase();
    const qLowerLocal = q.toLowerCase();
    const hits: QuranSearchMatch[] = [];
    const seen = new Set<string>();

    try {
      const keys = await IDB.keys();
      for (const k of keys) {
        const ks = String(k);
        const match = ks.match(/^q_surah:(\d+):/);
        if (!match) continue;
        const sn = Number(match[1]);
        const data = await IDB.get<SurahData>(ks);
        if (!data?.ar) continue;
        for (let aIdx = 0; aIdx < data.ar.length; aIdx++) {
          const arNorm = normalizeArabicSearch(data.ar[aIdx] || '').toLowerCase();
          const trText = (data.ur?.[aIdx] || '').toLowerCase();
          if (arNorm.includes(qNorm) || trText.includes(qLowerLocal)) {
            const key = `${sn}:${aIdx + 1}`;
            if (seen.has(key)) continue;
            seen.add(key);
            hits.push({
              surahNumber: sn,
              surahName: getSurahName(sn - 1, lang),
              ayahNumber: aIdx + 1,
              text: data.ur?.[aIdx] || data.ar[aIdx] || '',
              isRtl: /[\u0600-\u06FF]/.test(data.ur?.[aIdx] || data.ar[aIdx] || ''),
            });
            if (hits.length >= 30) return hits;
          }
        }
      }
    } catch {
      // ignore
    }

    return hits;
  };

  const runGlobalKeywordSearch = async (rawQuery: string, signal?: AbortSignal) => {
    const q = rawQuery.trim();
    if (q.length < 2) {
      setKeywordMatches([]);
      setKeywordCount(0);
      setSearchingQuran(false);
      return;
    }

    setSearchingQuran(true);
    try {
      const offlineQ = await IDB.get<SurahOfflinePayload>('quran');
      const hasArabicOrUrdu = /[\u0600-\u06FF]/.test(q);
      const qNorm = normalizeArabicSearch(q).toLowerCase();

      if (offlineQ && offlineQ['quran-uthmani'] && offlineQ['ur.jalandhry'] && hasArabicOrUrdu) {
        const localHits: QuranSearchMatch[] = [];
        for (let sIdx = 0; sIdx < 114; sIdx++) {
          const arAyahs = offlineQ['quran-uthmani'][sIdx]?.ayahs || [];
          const urAyahs = offlineQ['ur.jalandhry'][sIdx]?.ayahs || [];
          for (let aIdx = 0; aIdx < arAyahs.length; aIdx++) {
            const arNorm = normalizeArabicSearch(arAyahs[aIdx]?.t || '').toLowerCase();
            const urText = (urAyahs[aIdx]?.t || '').toLowerCase();
            if (arNorm.includes(qNorm) || urText.includes(qNorm)) {
              localHits.push({
                surahNumber: sIdx + 1,
                surahName: getSurahName(sIdx, lang),
                ayahNumber: aIdx + 1,
                text: urAyahs[aIdx]?.t || arAyahs[aIdx]?.t || '',
                isRtl: true,
              });
            }
          }
        }
        if (!signal?.aborted) {
          setKeywordCount(localHits.length);
          setKeywordMatches(localHits.slice(0, 30));
          setSearchingQuran(false);
        }
        return;
      }

      const activeEdition =
        TRANSLATION_LANGS.find((l) => l.code === translationLang)?.quranEdition || 'ur.jalandhry';
      const editionsToSearch: { id: string; isRtl: boolean }[] = [];
      if (hasArabicOrUrdu) {
        if (['ur', 'pa'].includes(translationLang)) {
          editionsToSearch.push({ id: activeEdition, isRtl: true });
        } else {
          editionsToSearch.push({ id: 'ur.jalandhry', isRtl: true });
        }
        editionsToSearch.push({ id: 'quran-simple-clean', isRtl: true });
      } else {
        const ltrEdition = ['ur', 'pa', 'ar'].includes(translationLang)
          ? 'en.sahih'
          : activeEdition;
        editionsToSearch.push({ id: ltrEdition, isRtl: false });
      }

      const seen = new Set<string>();
      const collected: QuranSearchMatch[] = [];
      let totalFound = 0;

      for (const ed of editionsToSearch) {
        const searchUrl = `https://api.alquran.cloud/v1/search/${encodeURIComponent(q)}/all/${ed.id}`;
        try {
          const res = await fetch(searchUrl, { signal });
          if (!res.ok) continue;
          const json = await res.json();
          const matches = json?.data?.matches;
          if (Array.isArray(matches)) {
            totalFound = Math.max(totalFound, Number(json.data.count || matches.length));
            for (const m of matches) {
              const sn = Number(m?.surah?.number);
              const an = Number(m?.numberInSurah);
              if (!sn || !an) continue;
              const key = `${sn}:${an}`;
              if (seen.has(key)) continue;
              seen.add(key);
              collected.push({
                surahNumber: sn,
                surahName: getSurahName(sn - 1, lang) || m?.surah?.englishName || `Surah ${sn}`,
                ayahNumber: an,
                text: String(m.text || ''),
                isRtl: ed.isRtl,
              });
              if (collected.length >= 30) break;
            }
          }
        } catch {
          // Will fall back to offline cached surahs below if nothing collected
        }
        if (collected.length > 0 && hasArabicOrUrdu) break;
      }

      if (collected.length === 0) {
        const cachedHits = await searchIndividuallyCachedSurahs(q);
        if (!signal?.aborted) {
          setKeywordCount(cachedHits.length);
          setKeywordMatches(cachedHits);
          return;
        }
      }

      if (!signal?.aborted) {
        setKeywordCount(totalFound || collected.length);
        setKeywordMatches(collected);
      }
    } catch {
      const cachedHits = await searchIndividuallyCachedSurahs(q);
      if (!signal?.aborted) {
        setKeywordMatches(cachedHits);
        setKeywordCount(cachedHits.length);
      }
    } finally {
      if (!signal?.aborted) {
        setSearchingQuran(false);
      }
    }
  };

  useEffect(() => {
    const q = searchQuery.trim();
    const isVerseRef = /^\d{1,3}:\d{1,3}$/.test(q);
    if (q.length < 3 || isVerseRef) {
      setKeywordMatches([]);
      setKeywordCount(0);
      setSearchingQuran(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      runGlobalKeywordSearch(q, controller.signal);
    }, 420);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, translationLang]);

  const revokeActiveObjectUrl = () => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  };

  const stopAudio = () => {
    playTokenRef.current++;
    audioRef.current?.pause();
    revokeActiveObjectUrl();
    setPlayingVerse(null);
  };

  const playUrl = async (url: string, token: number): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || !url) {
      if (playTokenRef.current === token) {
        onToast(
          lang === 'ur'
            ? 'اس آیت کی آڈیو نہیں ملی۔ انٹرنیٹ چیک کریں۔'
            : 'Audio for this verse was not found. Check your internet.'
        );
      }
      return false;
    }

    const resolved = await resolvePlayableAudioSrc(url);
    if (playTokenRef.current !== token) {
      if (resolved.isObjectUrl && resolved.src) URL.revokeObjectURL(resolved.src);
      return false;
    }

    if (!resolved.src) {
      onToast(
        lang === 'ur'
          ? 'آف لائن موڈ: اس سورت کی آڈیو محفوظ نہیں ہے۔ آن لائن جا کر آڈیو ڈاؤن لوڈ کریں۔'
          : 'Offline: audio for this verse is not pre-cached yet. Download Surah audio while online.'
      );
      return false;
    }

    return new Promise((resolve) => {
      revokeActiveObjectUrl();
      if (resolved.isObjectUrl) {
        activeObjectUrlRef.current = resolved.src;
      }

      audio.onended = () => {
        if (resolved.isObjectUrl) revokeActiveObjectUrl();
        resolve(true);
      };
      audio.onerror = () => {
        if (resolved.isObjectUrl) revokeActiveObjectUrl();
        if (playTokenRef.current === token) {
          onToast(
            !navigator.onLine
              ? lang === 'ur'
                ? 'آف لائن موڈ: یہ آڈیو فائل کیش میں نہیں ملی۔'
                : 'Offline: cached audio unavailable for this verse.'
              : lang === 'ur'
                ? 'اس آیت کی آڈیو نہیں ملی۔ انٹرنیٹ چیک کریں۔'
                : 'Audio for this verse was not found. Check your internet.'
          );
        }
        resolve(false);
      };
      audio.src = resolved.src;
      audio.play().catch(() => {
        if (resolved.isObjectUrl) revokeActiveObjectUrl();
        resolve(false);
      });
    });
  };

  const getReciterUrl = useCallback(
    (verseIdx: number, data: SurahData): string => {
      const sn = data.sn || currentSurahIdx + 1;
      const ayahNum = verseIdx + 1;
      if (qariId === 'alafasy' && data.nums?.[verseIdx]) {
        return `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${data.nums[verseIdx]}.mp3`;
      }
      const qari = QARIS.find((q) => q.id === qariId) || QARIS[0];
      return `https://everyayah.com/data/${qari.folder}/${pad3(sn)}${pad3(ayahNum)}.mp3`;
    },
    [currentSurahIdx, qariId]
  );

  const getTransAudioUrl = useCallback(
    async (verseIdx: number, data: SurahData): Promise<string> => {
      const sn = data.sn || currentSurahIdx + 1;
      const ayahNum = verseIdx + 1;
      if (transAudioId === 'ur') {
        return `https://everyayah.com/data/translations/urdu_shamshad_ali_khan_46kbps/${pad3(sn)}${pad3(ayahNum)}.mp3`;
      }
      if (transAudioId === 'fa') {
        return `https://everyayah.com/data/translations/Fooladvand_Hedayatfar_40kbps/${pad3(sn)}${pad3(ayahNum)}.mp3`;
      }
      if (transAudioId === 'en') {
        const k = `en.walk_${sn}`;
        if (!transAudioCacheRef.current[k]) {
          try {
            const j = await fetchJsonOfflineFirst<{ data?: { ayahs?: { audio: string }[] } }>(
              `https://api.alquran.cloud/v1/surah/${sn}/en.walk`,
              {
                idbKey: `q_trans_audio_en_${sn}`,
                cacheName: QURAN_API_CACHE,
              }
            );
            transAudioCacheRef.current[k] = (j.data?.ayahs || []).map((a) => a.audio);
          } catch {
            transAudioCacheRef.current[k] = [];
          }
        }
        return transAudioCacheRef.current[k][verseIdx] || '';
      }
      return '';
    },
    [currentSurahIdx, transAudioId]
  );

  // Build current Surah reciter audio URLs and track cached count
  const getCurrentSurahAudioUrls = useCallback(
    (data: SurahData): string[] => {
      return data.ar.map((_, idx) => getReciterUrl(idx, data));
    },
    [getReciterUrl]
  );

  const refreshSurahAudioCount = useCallback(async () => {
    if (view !== 'quran' || !surahData) {
      setSurahAudioCachedCount(0);
      return;
    }
    const urls = getCurrentSurahAudioUrls(surahData);
    const count = await getCachedSurahAudioCount(urls);
    setSurahAudioCachedCount(count);
  }, [view, surahData, getCurrentSurahAudioUrls]);

  useEffect(() => {
    void refreshSurahAudioCount();
    const onUpdated = () => {
      void refreshSurahAudioCount();
    };
    window.addEventListener(OFFLINE_CACHE_EVENT, onUpdated);
    return () => window.removeEventListener(OFFLINE_CACHE_EVENT, onUpdated);
  }, [refreshSurahAudioCount]);

  const downloadCurrentSurahAudioOffline = async () => {
    if (!surahData) return;
    if (downloadingSurahAudio) {
      audioDownloadAbortRef.current?.abort();
      setDownloadingSurahAudio(false);
      setAudioDownloadProgress(null);
      return;
    }

    const controller = new AbortController();
    audioDownloadAbortRef.current = controller;
    setDownloadingSurahAudio(true);

    try {
      const reciterUrls = getCurrentSurahAudioUrls(surahData);
      const transUrls: string[] = [];
      if (transAudioId !== 'off') {
        for (let i = 0; i < surahData.ar.length; i++) {
          const u = await getTransAudioUrl(i, surahData);
          if (u) transUrls.push(u);
        }
      }
      const allUrls = [...reciterUrls, ...transUrls];
      setAudioDownloadProgress({ done: 0, total: allUrls.length });

      const result = await cacheSurahAudioFiles(
        allUrls,
        (done, total) => setAudioDownloadProgress({ done, total }),
        controller.signal
      );

      await refreshSurahAudioCount();
      if (controller.signal.aborted) {
        onToast(lang === 'ur' ? 'آڈیو ڈاؤن لوڈ روک دیا گیا' : 'Audio download cancelled');
      } else if (result.cached > 0) {
        onToast(
          lang === 'ur'
            ? `اس سورت کی ${result.cached} / ${result.total} آڈیو فائلیں آف لائن محفوظ ہو گئیں۔`
            : `Saved ${result.cached} of ${result.total} audio files for offline playback.`
        );
      } else {
        onToast(
          lang === 'ur'
            ? 'آڈیو محفوظ نہیں ہو سکی۔ انٹرنیٹ چیک کریں۔'
            : 'Could not cache audio. Check your internet connection.'
        );
      }
    } finally {
      setDownloadingSurahAudio(false);
      setAudioDownloadProgress(null);
      if (audioDownloadAbortRef.current === controller) {
        audioDownloadAbortRef.current = null;
      }
    }
  };

  const clearCurrentSurahAudioOffline = async () => {
    if (!surahData) return;
    const urls = getCurrentSurahAudioUrls(surahData);
    await removeSurahAudioCache(urls);
    await refreshSurahAudioCount();
    onToast(
      lang === 'ur'
        ? 'اس سورت کی محفوظ آڈیو صاف کر دی گئی۔'
        : 'Cleared cached offline audio for this Surah.'
    );
  };

  const playFromVerse = async (startIdx: number) => {
    if (!surahData) return;
    stopAudio();
    const token = ++playTokenRef.current;

    for (let i = startIdx; i < surahData.ar.length; i++) {
      if (playTokenRef.current !== token) return;
      setPlayingVerse(i);
      verseRefs.current[i]?.scrollIntoView({ block: 'center', behavior: 'smooth' });

      // Prefetch next 2 ayahs in background while online for seamless streaming
      if (navigator.onLine) {
        for (let look = 1; look <= 2; look++) {
          if (i + look < surahData.ar.length) {
            void cacheQuranAudioUrl(getReciterUrl(i + look, surahData));
          }
        }
      }

      const playedReciter = await playUrl(getReciterUrl(i, surahData), token);
      if (playTokenRef.current !== token) return;
      if (!playedReciter && !navigator.onLine) {
        break;
      }

      if (transAudioId !== 'off') {
        const tUrl = await getTransAudioUrl(i, surahData);
        if (playTokenRef.current !== token) return;
        if (tUrl) {
          const playedTrans = await playUrl(tUrl, token);
          if (playTokenRef.current !== token) return;
          if (!playedTrans && !navigator.onLine) {
            break;
          }
        }
      }
    }

    if (playTokenRef.current === token) {
      setPlayingVerse(null);
    }
  };

  const addSearchHistory = (raw: string) => {
    const clean = raw.trim();
    if (clean.length < 2) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
      const next = [clean, ...filtered].slice(0, 8);
      setStore('q_hist', JSON.stringify(next));
      return next;
    });
  };

  const removeHistoryItem = (queryToRemove: string) => {
    setSearchHistory((prev) => {
      const next = prev.filter((item) => item !== queryToRemove);
      setStore('q_hist', JSON.stringify(next));
      return next;
    });
  };

  const clearSearchHistory = () => {
    setSearchHistory([]);
    setStore('q_hist', JSON.stringify([]));
  };

  const downloadFullQuranOffline = async () => {
    if (downloadingAllQuran) return;
    setDownloadingAllQuran(true);
    try {
      if (navigator.storage?.persist) {
        navigator.storage.persist().catch(() => {});
      }
      const editions = ['quran-uthmani', 'ur.jalandhry'] as const;
      const out: Record<string, { ayahs: { n: number; t: string }[] }[]> = {};
      for (const ed of editions) {
        const url = `https://api.alquran.cloud/v1/quran/${ed}`;
        const j = await fetch(url).then((r) => {
          if (!r.ok) throw new Error('Download failed');
          return r.json();
        });
        out[ed] = j.data.surahs.map((s: { ayahs: { number: number; text: string }[] }) => ({
          ayahs: s.ayahs.map((a) => ({ n: a.number, t: a.text })),
        }));
      }
      await IDB.set('quran', out);
      void sendUrlsToServiceWorkerCache('quran', [
        'https://api.alquran.cloud/v1/surah',
      ]);
      notifyOfflineCacheUpdated();
      await refreshCachedSurahStatus();
      onToast(
        lang === 'ur'
          ? 'مکمل قرآن (114 سورتیں) آف لائن محفوظ ہو گیا۔'
          : 'Full Quran (114 surahs) saved for offline reading.'
      );
    } catch {
      onToast(
        lang === 'ur'
          ? 'ڈاؤن لوڈ مکمل نہ ہو سکا۔ انٹرنیٹ چیک کریں۔'
          : 'Offline download failed. Please check your internet.'
      );
    } finally {
      setDownloadingAllQuran(false);
    }
  };

  const openSurah = (idx: number, verseIdx: number | null = null) => {
    stopAudio();
    pendingScrollVerseRef.current = verseIdx;
    setHighlightedVerse(verseIdx);
    if (verseIdx !== null && idx === currentSurahIdx && surahData) {
      pendingScrollVerseRef.current = null;
      setTimeout(() => {
        verseRefs.current[verseIdx]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 60);
    }
    setCurrentSurahIdx(idx);
    onSelectSurah(idx);
  };

  const isTransRtl =
    TRANSLATION_LANGS.find((l) => l.code === translationLang)?.isRtl ?? true;

  const trimmedQuery = searchQuery.trim();
  const qLower = trimmedQuery.toLowerCase();
  const refMatch = trimmedQuery.match(/^(\d{1,3}):(\d{1,3})$/);
  const parsedRefSurah = refMatch ? Number(refMatch[1]) : null;
  const parsedRefAyah = refMatch ? Number(refMatch[2]) : null;
  const hasValidVerseRef =
    parsedRefSurah !== null &&
    parsedRefAyah !== null &&
    parsedRefSurah >= 1 &&
    parsedRefSurah <= 114 &&
    parsedRefAyah >= 1;

  const matchingSurahs = SURAH_NAMES.map((enName, idx) => ({
    name: getSurahName(idx, lang),
    enName,
    urName: SURAH_NAMES_UR[idx] || enName,
    idx,
  })).filter(({ enName, urName, idx }) => {
    if (view === 'qlist' && listFilter === 'fav' && !favourites.includes(idx)) return false;
    if (!qLower) return true;
    return (
      String(idx + 1) === qLower ||
      enName.toLowerCase().includes(qLower) ||
      urName.includes(trimmedQuery) ||
      Boolean(surahMeta?.[idx]?.arName.includes(trimmedQuery))
    );
  });

  // Reusable Top Search Bar (renders at the top of QuranSection in both Surah list & Reader views)
  const topSearchBar = (
    <div className="space-y-2.5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmedQuery.length >= 2) {
            addSearchHistory(trimmedQuery);
          }
          if (hasValidVerseRef && parsedRefSurah && parsedRefAyah) {
            openSurah(parsedRefSurah - 1, parsedRefAyah - 1);
            setSearchQuery('');
            return;
          }
          if (trimmedQuery.length >= 2) {
            runGlobalKeywordSearch(trimmedQuery);
          }
        }}
        className="flex items-center gap-2 rounded-full border border-[var(--bd)] bg-[var(--card)] px-4 h-13 shadow-sm focus-within:border-[var(--pri)] focus-within:ring-4 focus-within:ring-[var(--pri)]/15 transition-all"
      >
        <Search className="w-5 h-5 text-[var(--pri)] shrink-0" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            lang === 'ur'
              ? 'سورت کا نام، آیت (2:255) یا قرآنی لفظ تلاش کریں…'
              : 'Search Surah name, verse (2:255), or Quran keyword…'
          }
          aria-label={lang === 'ur' ? 'قرآن تلاش کریں' : 'Search Quran'}
          className="flex-1 bg-transparent text-sm text-[var(--tx)] placeholder:text-[var(--mut)] outline-none min-w-0"
        />
        {trimmedQuery.length >= 2 && (
          <button
            type="submit"
            className="px-3 py-1 rounded-full bg-[var(--pri)] text-[var(--on)] text-xs font-bold whitespace-nowrap min-h-[32px] shrink-0"
          >
            {lang === 'ur' ? 'تلاش' : 'Search'}
          </button>
        )}
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setKeywordMatches([]);
              setKeywordCount(0);
              setHighlightedVerse(null);
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--mut)] hover:text-[var(--tx)] shrink-0"
            aria-label={lang === 'ur' ? 'تلاش صاف کریں' : 'Clear search'}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Recent Search History Tags */}
      {searchHistory.length > 0 && (
        <div className="space-y-1.5 px-1" aria-label={lang === 'ur' ? 'حالیہ تلاش' : 'Recent searches'}>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--mut)]">
              <Clock className="w-3.5 h-3.5 text-[var(--pri)]" />
              <span>{lang === 'ur' ? 'حالیہ تلاش' : 'Recent searches'}</span>
            </span>
            <button
              type="button"
              onClick={clearSearchHistory}
              className="text-xs font-semibold text-[var(--mut)] hover:text-[var(--pri)] transition-colors py-0.5"
            >
              {lang === 'ur' ? 'سب صاف کریں' : 'Clear'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {searchHistory.map((term) => (
              <div
                key={term}
                className="inline-flex items-center rounded-xl border border-[var(--bd)] bg-[var(--card)] hover:border-[var(--pri)] transition-colors overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery(term);
                    addSearchHistory(term);
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold text-[var(--tx)] hover:text-[var(--pri)] min-h-[34px] max-w-[200px] truncate"
                >
                  {term}
                </button>
                <button
                  type="button"
                  onClick={() => removeHistoryItem(term)}
                  aria-label={
                    lang === 'ur' ? `${term} ہٹائیں` : `Remove ${term} from search history`
                  }
                  className="pe-2 ps-1 py-1.5 text-[var(--mut)] hover:text-rose-500 min-h-[34px] flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Direct Surah:Ayah Reference Shortcut */}
      {hasValidVerseRef && parsedRefSurah && parsedRefAyah && (
        <button
          type="button"
          onClick={() => {
            addSearchHistory(trimmedQuery);
            openSurah(parsedRefSurah - 1, parsedRefAyah - 1);
            setSearchQuery('');
          }}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_10%,var(--card))] px-4 py-3 text-start min-h-[48px]"
        >
          <span className="text-sm font-bold text-[var(--pri)]">
            {lang === 'ur'
              ? `سورۃ ${getSurahName(parsedRefSurah - 1, lang)} · آیت ${parsedRefAyah} پر جائیں`
              : `Jump to ${getSurahName(parsedRefSurah - 1, lang)} (${parsedRefSurah}:${parsedRefAyah})`}
          </span>
          {lang === 'ur' ? (
            <ChevronLeft className="w-4 h-4 text-[var(--pri)] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--pri)] shrink-0" />
          )}
        </button>
      )}

      {/* Global Keyword Search Results across Quran text */}
      {trimmedQuery.length >= 2 && !hasValidVerseRef && (searchingQuran || keywordMatches.length > 0) && (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-3.5 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--pri)]">
              {searchingQuran
                ? lang === 'ur'
                  ? 'قرآنِ پاک میں تلاش جاری ہے…'
                  : 'Searching Quran text…'
                : lang === 'ur'
                  ? `قرآنی آیات میں نتائج (${keywordCount})`
                  : `Quran text matches (${keywordCount})`}
            </span>
            {keywordCount > keywordMatches.length && !searchingQuran && (
              <span className="text-[var(--mut)] tabular-nums">
                {lang === 'ur'
                  ? `پہلے ${keywordMatches.length}`
                  : `Showing top ${keywordMatches.length}`}
              </span>
            )}
          </div>

          {!searchingQuran && keywordMatches.length > 0 && (
            <div className="divide-y divide-[var(--bd)] max-h-64 overflow-y-auto pe-1">
              {keywordMatches.map((m, idx) => (
                <button
                  key={`${m.surahNumber}-${m.ayahNumber}-${idx}`}
                  type="button"
                  onClick={() => {
                    addSearchHistory(trimmedQuery);
                    openSurah(m.surahNumber - 1, m.ayahNumber - 1);
                    setSearchQuery('');
                    setKeywordMatches([]);
                  }}
                  className="w-full py-2.5 px-1 text-start hover:bg-[var(--pri)]/5 rounded-lg transition-colors space-y-1"
                >
                  <div className="text-xs font-bold text-[var(--acc)] tabular-nums">
                    {m.surahNumber}. {m.surahName} · {m.surahNumber}:{m.ayahNumber}
                  </div>
                  <p
                    className={`text-xs text-[var(--tx)] line-clamp-2 ${
                      m.isRtl ? 'font-urdu text-right' : 'leading-relaxed'
                    }`}
                    dir={m.isRtl ? 'rtl' : 'ltr'}
                  >
                    {m.text}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const completedCount =
    lastReadSurah !== null ? Math.min(114, Math.max(0, lastReadSurah + 1)) : 0;
  const remainingCount = Math.max(0, 114 - completedCount);
  const completionPct = Math.round((completedCount / 114) * 100);

  const prevCompletedRef = useRef<number>(completedCount);
  const pendingInlineCelebrationRef = useRef<boolean>(false);

  useEffect(() => {
    if (completedCount > prevCompletedRef.current) {
      pendingInlineCelebrationRef.current = true;
      setModalCelebrationKey((k) => k + 1);
    }
    prevCompletedRef.current = completedCount;
  }, [completedCount]);

  useEffect(() => {
    if (view !== 'qlist' || !pendingInlineCelebrationRef.current) return;
    pendingInlineCelebrationRef.current = false;
    setInlineCelebrationKey((k) => k + 1);
    setInlineCelebrating(true);
    const timer = window.setTimeout(() => setInlineCelebrating(false), 1100);
    return () => window.clearTimeout(timer);
  }, [view, completedCount]);

  const handleMarkSurahCompleted = useCallback(
    (idx: number) => {
      const surahNum = idx + 1;
      const isAlreadyTip = lastReadSurah === idx;
      const nextTarget = isAlreadyTip ? (idx > 0 ? idx - 1 : null) : idx;
      if (onMarkSurahCompleted) {
        onMarkSurahCompleted(nextTarget);
      } else if (nextTarget !== null) {
        onSelectSurah(nextTarget);
      }
      if (!isAlreadyTip) {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(14);
        }
        onToast(
          lang === 'ur'
            ? `سورت ${surahNum}. ${getSurahName(idx, lang)} مکمل نشان زد ہو گئی`
            : `Marked Surah ${surahNum}. ${getSurahName(idx, lang)} completed`
        );
      }
    },
    [lang, lastReadSurah, onMarkSurahCompleted, onSelectSurah, onToast]
  );

  const juzProgressList: JuzProgressItem[] = useMemo(() => {
    return QURAN_JUZ_DATA.map((j, idx) => {
      const surahNums: number[] = [];
      for (let s = j.startSurah; s <= j.endSurah; s++) {
        surahNums.push(s);
      }
      const nextJuz = QURAN_JUZ_DATA[idx + 1];
      const isCompleted =
        completedCount > j.endSurah ||
        (completedCount === j.endSurah &&
          (!nextJuz || nextJuz.startSurah > j.endSurah));
      const isCurrent =
        !isCompleted &&
        completedCount > 0 &&
        completedCount >= j.startSurah &&
        completedCount <= j.endSurah;
      const finishedSurahs = surahNums.filter((s) => s <= completedCount);
      const juzPct = isCompleted
        ? 100
        : surahNums.length > 0
          ? Math.round((finishedSurahs.length / surahNums.length) * 100)
          : 0;
      return {
        ...j,
        surahNums,
        finishedSurahs,
        isCompleted,
        isCurrent,
        juzPct,
      };
    });
  }, [completedCount]);

  const completedJuzCount = juzProgressList.filter((j) => j.isCompleted).length;
  const currentActiveJuz =
    juzProgressList.find((j) => j.isCurrent) ||
    (completedCount >= 114 ? juzProgressList[29] : juzProgressList[0]);

  const handleSwitchListFilter = useCallback(
    (next: 'all' | 'juz' | 'fav' | 'bookmarks') => {
      const order: Record<'all' | 'juz' | 'fav' | 'bookmarks', number> = {
        all: 0,
        juz: 1,
        fav: 2,
        bookmarks: 3,
      };
      const delta = order[next] - order[listFilter];
      if (delta !== 0) {
        setListSlideDir(delta > 0 ? 1 : -1);
      }
      setListFilter(next);
    },
    [listFilter]
  );

  const handleExportQuranBookmarksPdf = useCallback(async () => {
    const quranBookmarks = bookmarks.filter((b) => b.type === 'quran');
    if (quranBookmarks.length === 0 || exportingBookmarksPdf) return;
    setExportingBookmarksPdf(true);
    try {
      await exportBookmarksPdfFile({
        bookmarks: quranBookmarks,
        lang,
        scope: 'quran',
      });
      onToast(
        lang === 'ur'
          ? 'محفوظ قرآنی آیات کی PDF ڈاؤن لوڈ ہو گئی'
          : 'Bookmarked verses PDF downloaded'
      );
    } catch {
      onToast(
        lang === 'ur'
          ? 'PDF تیار کرنے میں مسئلہ پیش آیا'
          : 'Could not generate PDF'
      );
    } finally {
      setExportingBookmarksPdf(false);
    }
  }, [bookmarks, exportingBookmarksPdf, lang, onToast]);

  if (view === 'qlist') {
    const activeJuzInfo =
      juzProgressList.find((j) => j.juz === selectedJuzNum) || juzProgressList[0];

    const filtered =
      listFilter === 'juz'
        ? matchingSurahs.filter(
            ({ idx }) =>
              idx + 1 >= activeJuzInfo.startSurah && idx + 1 <= activeJuzInfo.endSurah
          )
        : matchingSurahs;

    const slideSign = lang === 'ur' ? -listSlideDir : listSlideDir;
    const viewKey =
      listFilter === 'juz' ? `juz-${activeJuzInfo.juz}` : `view-${listFilter}`;

    const renderSurahCard = (
      { name, idx }: { name: string; idx: number },
      staggerIdx: number
    ) => {
      const isFav = favourites.includes(idx);
      const meta = surahMeta?.[idx];
      const isCompleted = lastReadSurah !== null && idx <= lastReadSurah;
      const isLastReadItem = lastReadSurah === idx;
      const isCachedOffline = cachedSurahNumbers.has(idx + 1);

      return (
        <motion.div
          key={`${viewKey}-${idx}`}
          initial={
            shouldReduceMotion
              ? { opacity: 1 }
              : { opacity: 0, x: slideSign * 14, y: 10 }
          }
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : {
                  duration: 0.24,
                  delay: Math.min(staggerIdx, 14) * 0.022,
                  ease: [0.16, 1, 0.3, 1],
                }
          }
          onClick={() => {
            if (trimmedQuery.length >= 2) addSearchHistory(trimmedQuery);
            openSurah(idx);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (trimmedQuery.length >= 2) addSearchHistory(trimmedQuery);
              openSurah(idx);
            }
          }}
          className={`flex items-center gap-3 rounded-2xl border p-3.5 cursor-pointer hover:border-[var(--pri)] active:scale-[0.99] transition-colors shadow-sm min-h-[68px] ${
            isLastReadItem
              ? 'border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_8%,var(--card))]'
              : isCompleted
                ? 'border-[color-mix(in_srgb,var(--pri)_40%,var(--bd))] bg-[var(--card)]'
                : 'border-[var(--bd)] bg-[var(--card)]'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleMarkSurahCompleted(idx);
            }}
            aria-label={
              isCompleted
                ? lang === 'ur'
                  ? `${idx + 1} مکمل شدہ نشان ہٹائیں`
                  : `Surah ${idx + 1} completed`
                : lang === 'ur'
                  ? `سورت ${idx + 1} مکمل نشان زد کریں`
                  : `Mark Surah ${idx + 1} completed`
            }
            title={lang === 'ur' ? 'مکمل نشان زد کریں' : 'Mark Surah completed'}
            className={`w-9 h-9 rounded-full border flex items-center justify-center text-xs font-bold tabular-nums shrink-0 transition-transform active:scale-90 ${
              isCompleted
                ? 'border-[var(--pri)] bg-[var(--pri)] text-[var(--on)]'
                : 'border-[var(--acc)] text-[var(--acc)] hover:bg-[color-mix(in_srgb,var(--acc)_12%,transparent)]'
            }`}
          >
            {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-bold text-sm text-[var(--tx)] truncate">
                {idx + 1}. {name}
              </span>
              {isLastReadItem && (
                <span className="text-[10px] font-bold text-[var(--pri)] shrink-0">
                  · {lang === 'ur' ? 'آخری بار' : 'Last read'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--mut)] tabular-nums">
              <span>
                {meta ? meta.ayahCount : SURAH_AYAH_COUNTS[idx]}{' '}
                {lang === 'ur' ? 'آیات' : 'verses'}
              </span>
              {isCachedOffline && (
                <span className="text-[11px] text-[var(--pri)] font-semibold">
                  · {lang === 'ur' ? 'آف لائن' : 'Offline'}
                </span>
              )}
            </div>
          </div>
          {(meta?.arName || SURAH_NAMES_UR[idx]) && (
            <span className="font-arabic text-xl text-[var(--tx)] leading-none shrink-0">
              {meta?.arName || SURAH_NAMES_UR[idx]}
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFav(idx);
            }}
            className="w-11 h-11 flex items-center justify-center rounded-full text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
            aria-label={isFav ? 'Remove favourite' : 'Add favourite'}
          >
            <Heart className="w-5 h-5" fill={isFav ? 'currentColor' : 'none'} />
          </button>
        </motion.div>
      );
    };

    return (
      <div className="space-y-4">
        {topSearchBar}

        {/* Single-Line Responsive Quran Reading Progress Indicator (Visible Bar & Summary on Mobile & Desktop) */}
        <button
          type="button"
          onClick={() => {
            setModalCelebrationKey((k) => k + 1);
            setProgressModalOpen(true);
          }}
          aria-label={lang === 'ur' ? 'قرآنِ پاک خوانی کی پیشرفت دیکھیں' : 'View Quran reading progress'}
          className="relative w-full flex items-center justify-between gap-2 sm:gap-3 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-3 sm:px-4 py-2 text-start shadow-sm hover:border-[var(--pri)] active:scale-[0.99] transition-all min-h-[46px]"
        >
          <span className="flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 rounded-lg bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              <BookCheck className="w-4 h-4" />
            </span>
            <span className="text-xs sm:text-sm font-bold text-[var(--tx)] whitespace-nowrap">
              <span className="sm:hidden">{lang === 'ur' ? 'پیشرفت' : 'Progress'}</span>
              <span className="hidden sm:inline">
                {lang === 'ur' ? 'قرآن خوانی کی پیشرفت' : 'Quran Reading Progress'}
              </span>
            </span>
          </span>

          <span className="relative flex-1 min-w-[52px] max-w-[260px] flex items-center">
            <ConfettiBurst burstKey={inlineCelebrationKey} active={inlineCelebrating} />
            <motion.span
              key={`inline-bar-${inlineCelebrationKey}`}
              animate={
                shouldReduceMotion || !inlineCelebrating
                  ? { scale: 1 }
                  : { scale: [1, 1.05, 1] }
              }
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="block w-full h-2 rounded-full bg-[var(--bg)] border border-[var(--bd)] overflow-hidden origin-center"
              aria-hidden="true"
            >
              <motion.span
                className="block h-full rounded-full"
                initial={false}
                animate={{ width: `${completionPct}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  background: 'linear-gradient(90deg, var(--pri), var(--acc))',
                }}
              />
            </motion.span>
          </span>

          <span className="flex items-center gap-1 sm:gap-1.5 shrink-0 whitespace-nowrap">
            <span className="text-[11px] sm:text-xs font-extrabold tabular-nums text-[var(--pri)] whitespace-nowrap">
              {completedCount}/114 · {completionPct}%
            </span>
            {lang === 'ur' ? (
              <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
            )}
          </span>
        </button>

        {/* Dedicated Quran Reading Progress Pop-up Modal */}
        <QuranProgressModal
          open={progressModalOpen}
          onClose={() => setProgressModalOpen(false)}
          lang={lang}
          lastReadSurah={lastReadSurah}
          completedCount={completedCount}
          remainingCount={remainingCount}
          completionPct={completionPct}
          completedJuzCount={completedJuzCount}
          juzProgressList={juzProgressList}
          currentActiveJuz={currentActiveJuz}
          selectedJuzNum={selectedJuzNum}
          onSelectJuzNum={setSelectedJuzNum}
          hasFullOfflineQuran={hasFullOfflineQuran}
          downloadingAllQuran={downloadingAllQuran}
          onDownloadFullQuranOffline={downloadFullQuranOffline}
          onOpenSurah={openSurah}
          celebrationKey={modalCelebrationKey}
        />

        {/* Filter Segmented Rounded Pill Bar + Offline Cached Counter */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label={lang === 'ur' ? 'قرآن فہرست کے انداز' : 'Quran list views'}
            className="pill-bar-track inline-flex items-center p-1 gap-0.5 overflow-x-auto max-w-full no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={listFilter === 'all'}
              onClick={() => handleSwitchListFilter('all')}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 min-h-[36px] whitespace-nowrap shrink-0 ${
                listFilter === 'all'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              {lang === 'ur' ? 'سورتیں' : 'Surahs'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listFilter === 'juz'}
              onClick={() => handleSwitchListFilter('juz')}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 min-h-[36px] whitespace-nowrap shrink-0 ${
                listFilter === 'juz'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              {lang === 'ur' ? 'پارے' : 'Juz'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listFilter === 'fav'}
              onClick={() => handleSwitchListFilter('fav')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 min-h-[36px] whitespace-nowrap shrink-0 ${
                listFilter === 'fav'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              <span>{lang === 'ur' ? 'پسندیدہ' : 'Favourites'}</span>
              <Heart className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listFilter === 'bookmarks'}
              onClick={() => handleSwitchListFilter('bookmarks')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 min-h-[36px] whitespace-nowrap shrink-0 tabular-nums ${
                listFilter === 'bookmarks'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>
                {lang === 'ur' ? 'بک مارکس' : 'Bookmarks'} (
                {bookmarks.filter((b) => b.type === 'quran').length})
              </span>
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--bd)] bg-[var(--card)] text-xs font-semibold text-[var(--mut)] tabular-nums">
            <WifiOff className="w-3.5 h-3.5 text-[var(--pri)]" />
            <span>
              {hasFullOfflineQuran
                ? lang === 'ur'
                  ? '114 / 114 آف لائن دستیاب'
                  : '114 / 114 Available Offline'
                : lang === 'ur'
                  ? `${cachedSurahNumbers.size} / 114 آف لائن محفوظ`
                  : `${cachedSurahNumbers.size} / 114 Cached Offline`}
            </span>
          </span>
        </div>

        {/* Interactive 30-Juz Selector Strip (Visible in Juz View) */}
        {listFilter === 'juz' && (
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-3.5 space-y-3 shadow-sm">
            <div
              role="listbox"
              aria-label={lang === 'ur' ? 'تیس پارے منتخب کریں' : 'Select a Juz'}
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            >
              {juzProgressList.map((j) => {
                const isSelected = j.juz === activeJuzInfo.juz;
                return (
                  <button
                    key={j.juz}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      if (j.juz !== activeJuzInfo.juz) {
                        setListSlideDir(j.juz > activeJuzInfo.juz ? 1 : -1);
                        setSelectedJuzNum(j.juz);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 min-h-[36px] border transition-colors duration-200 tabular-nums ${
                      isSelected
                        ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                        : j.isCompleted
                          ? 'bg-[color-mix(in_srgb,var(--pri)_10%,var(--bg))] text-[var(--pri)] border-[var(--pri)]/35'
                          : 'bg-[var(--bg)] text-[var(--tx)] border-[var(--bd)] hover:border-[var(--pri)]/60'
                    }`}
                  >
                    <span>{lang === 'ur' ? `پارہ ${j.juz}` : `Juz ${j.juz}`}</span>
                    {j.isCompleted && <Check className="w-3 h-3 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2.5 flex-wrap pt-2 border-t border-[var(--bd)]">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-arabic text-lg text-[var(--pri)] leading-none">
                    {activeJuzInfo.ar}
                  </span>
                  <span className="text-sm font-bold text-[var(--tx)] tabular-nums">
                    {lang === 'ur'
                      ? `پارہ ${activeJuzInfo.juz}`
                      : `Juz ${activeJuzInfo.juz} · ${activeJuzInfo.en}`}
                  </span>
                </div>
                <div className="text-xs text-[var(--mut)] mt-0.5 tabular-nums">
                  {lang === 'ur'
                    ? `آیات ${activeJuzInfo.startSurah}:${activeJuzInfo.startAyah} تا ${activeJuzInfo.endSurah}:${activeJuzInfo.endAyah} · ${activeJuzInfo.surahNums.length} سورتیں`
                    : `Verses ${activeJuzInfo.startSurah}:${activeJuzInfo.startAyah} – ${activeJuzInfo.endSurah}:${activeJuzInfo.endAyah} · ${activeJuzInfo.surahNums.length} Surahs`}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  openSurah(
                    activeJuzInfo.startSurah - 1,
                    Math.max(0, activeJuzInfo.startAyah - 1)
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[38px] whitespace-nowrap shrink-0"
              >
                <span>
                  {lang === 'ur'
                    ? `پارہ ${activeJuzInfo.juz} پڑھیں`
                    : `Read Juz ${activeJuzInfo.juz}`}
                </span>
                {lang === 'ur' ? (
                  <ChevronLeft className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Animated View Switcher: Bookmarked Verses OR Surah / Juz Staggered List */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={viewKey}
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, x: slideSign * 18 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, x: -slideSign * 14 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
            }
          >
            {listFilter === 'bookmarks' ? (
              (() => {
                const quranBookmarks = bookmarks.filter((b) => b.type === 'quran');
                if (quranBookmarks.length === 0) {
                  return (
                    <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)]">
                      {lang === 'ur'
                        ? 'ابھی کوئی قرآنی آیت بک مارک نہیں کی گئی۔ کسی بھی سورت میں آیت پر بک مارک بٹن دبائیں۔'
                        : 'No Quran verses bookmarked yet. Tap the bookmark icon on any verse while reading.'}
                    </div>
                  );
                }
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap px-1">
                      <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                        {lang === 'ur'
                          ? `${quranBookmarks.length} محفوظ قرآنی آیات`
                          : `${quranBookmarks.length} bookmarked ${quranBookmarks.length === 1 ? 'verse' : 'verses'}`}
                      </span>
                      <button
                        type="button"
                        disabled={exportingBookmarksPdf}
                        onClick={() => void handleExportQuranBookmarksPdf()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--pri)]/45 bg-[var(--card)] text-xs font-bold text-[var(--pri)] hover:bg-[var(--pri)] hover:text-[var(--on)] disabled:opacity-50 transition-colors min-h-[38px] whitespace-nowrap"
                      >
                        <FileDown className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {exportingBookmarksPdf
                            ? lang === 'ur'
                              ? 'PDF بن رہی ہے…'
                              : 'Exporting PDF…'
                            : lang === 'ur'
                              ? 'PDF ڈاؤن لوڈ'
                              : 'Export PDF'}
                        </span>
                      </button>
                    </div>

                    {quranBookmarks.map((bm) => {
                      const isPending = pendingBookmarkIds.has(bm.id);
                      return (
                        <article
                          key={bm.id}
                          className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 shadow-sm space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 text-xs font-bold text-[var(--acc)] tabular-nums">
                              <span>{localizeRef(bm.reference, lang)}</span>
                              {isPending && (
                                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                  <CloudOff className="w-3.5 h-3.5" />
                                  {lang === 'ur' ? 'آف لائن قطار' : 'Queued offline'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  openSurah(bm.surahNumber - 1, Math.max(0, bm.ayahNumber - 1))
                                }
                                className="px-3.5 py-1.5 rounded-full bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[38px]"
                              >
                                {lang === 'ur' ? 'آیت کھولیں' : 'Open verse'}
                              </button>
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
                                className="w-9 h-9 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--pri)]"
                                aria-label={lang === 'ur' ? 'شیئر کریں' : 'Share'}
                              >
                                <Share2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleBookmark({
                                    id: bm.id,
                                    type: 'quran',
                                    title: bm.title,
                                    arabic: bm.arabic,
                                    translation: bm.translation,
                                    reference: bm.reference,
                                    surahNumber: bm.surahNumber,
                                    ayahNumber: bm.ayahNumber,
                                    bookId: '',
                                    hadithNumber: '',
                                  })
                                }
                                className="w-9 h-9 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-rose-500"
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
                        </article>
                      );
                    })}
                  </div>
                );
              })()
            ) : filtered.length === 0 ? (
              keywordMatches.length === 0 &&
              !searchingQuran && (
                <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-sm text-[var(--mut)]">
                  {listFilter === 'fav'
                    ? lang === 'ur'
                      ? 'ابھی کوئی پسندیدہ سورت نہیں۔'
                      : 'No favourite surahs yet.'
                    : lang === 'ur'
                      ? 'اس نام کی کوئی سورت نہیں ملی۔'
                      : 'No matching surahs found.'}
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {filtered.map((item, idx) => renderSurahCard(item, idx))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  // Surah Reader View
  const currentLangLabel =
    TRANSLATION_LANGS.find((l) => l.code === translationLang)?.label || translationLang;
  const currentQariObj = QARIS.find((q) => q.id === qariId);
  const currentQariShort = currentQariObj
    ? lang === 'ur'
      ? currentQariObj.ur
      : currentQariObj.en
    : qariId;
  const surahNumber = currentSurahIdx + 1;
  const currentSurahName = getSurahName(currentSurahIdx, lang);

  const shareVerse = (ayah: string, trans: string | undefined, idx: number) => {
    const arWithNum = `${ayah} ﴿${toArabicDigits(idx + 1)}﴾`;
    const ref = `${currentSurahName} (${surahNumber}:${idx + 1})`;
    shareArabicAndTranslation({
      title: ref,
      arabic: arWithNum,
      translation: trans,
      reference: ref,
      lang,
      onToast,
    });
  };

  const copyVerse = async (ayah: string, trans: string | undefined, idx: number) => {
    const arWithNum = `${ayah} ﴿${toArabicDigits(idx + 1)}﴾`;
    const ref = `${currentSurahName} (${surahNumber}:${idx + 1})`;
    const text = [arWithNum, trans?.trim(), `— ${ref}`].filter(Boolean).join('\n\n');
    await copyToClipboard(text);
    onToast(lang === 'ur' ? 'آیت کاپی ہو گئی' : 'Ayah copied');
  };

  const readerSearchNorm = normalizeArabicSearch(trimmedQuery).toLowerCase();
  const visibleVerseIndices = surahData
    ? surahData.ar
        .map((ayah, idx) => ({ ayah, trans: surahData.ur[idx] || '', idx }))
        .filter(({ ayah, trans, idx }) => {
          if (!trimmedQuery || hasValidVerseRef) return true;
          if (String(idx + 1) === trimmedQuery) return true;
          return (
            normalizeArabicSearch(ayah).toLowerCase().includes(readerSearchNorm) ||
            trans.toLowerCase().includes(qLower)
          );
        })
    : [];

  return (
    <div className="space-y-4">
      {topSearchBar}

      {/* Quick Surah Jump Pills when searching by Surah name inside Reader */}
      {trimmedQuery.length >= 2 && matchingSurahs.length > 0 && matchingSurahs.length <= 6 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {matchingSurahs.map(({ name, idx }) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (trimmedQuery.length >= 2) addSearchHistory(trimmedQuery);
                openSurah(idx);
                setSearchQuery('');
              }}
              className="px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] whitespace-nowrap min-h-[38px]"
            >
              {idx + 1}. {name}
            </button>
          ))}
        </div>
      )}

      {/* Compact Single-Row Reader Top Bar */}
      <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2.5 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              onBackToList();
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs sm:text-sm font-semibold min-h-[44px] shrink-0"
            aria-label={lang === 'ur' ? 'سورتوں کی فہرست' : 'Surah list'}
          >
            {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{lang === 'ur' ? 'فہرست' : 'Surahs'}</span>
          </button>

          <div className="min-w-0 px-1">
            <div className="font-bold text-sm sm:text-base text-[var(--tx)] truncate tabular-nums">
              {surahNumber}. {currentSurahName}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--mut)] truncate tabular-nums">
              <span>{currentLangLabel} · {currentQariShort}</span>
              <span className="text-[var(--pri)] font-semibold">
                · {lang === 'ur'
                  ? `پارہ ${QURAN_JUZ_DATA.find((j) => surahNumber >= j.startSurah && surahNumber <= j.endSurah)?.juz ?? 1}`
                  : `Juz ${QURAN_JUZ_DATA.find((j) => surahNumber >= j.startSurah && surahNumber <= j.endSurah)?.juz ?? 1}`}{' '}
                · {completionPct}%
              </span>
              {cachedSurahNumbers.has(surahNumber) && (
                <span className="text-[var(--pri)] font-semibold hidden sm:inline">
                  · {lang === 'ur' ? 'آف لائن دستیاب' : 'Offline ready'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => playFromVerse(0)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[44px]"
          >
            <Play className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {lang === 'ur' ? 'پوری سورت' : 'Play all'}
            </span>
          </button>

          {playingVerse !== null && (
            <button
              type="button"
              onClick={stopAudio}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold min-h-[44px]"
              aria-label={lang === 'ur' ? 'روکیں' : 'Stop audio'}
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{lang === 'ur' ? 'روکیں' : 'Stop'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOptionsOpen(true)}
            aria-label={lang === 'ur' ? 'سورت، زبان اور قاری کی سیٹنگز' : 'Reader options'}
            className="w-11 h-11 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)] hover:border-[var(--pri)] transition-colors shrink-0"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Offline Audio Pre-Cache Bar for Current Surah & Reciter */}
      {surahData && !loading && (
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="w-4 h-4 text-[var(--pri)] shrink-0" />
            <div className="min-w-0 text-xs tabular-nums">
              <span className="font-semibold text-[var(--tx)]">
                {downloadingSurahAudio && audioDownloadProgress
                  ? lang === 'ur'
                    ? `آڈیو محفوظ ہو رہی ہے: ${audioDownloadProgress.done} / ${audioDownloadProgress.total}`
                    : `Caching audio: ${audioDownloadProgress.done} / ${audioDownloadProgress.total}`
                  : surahAudioCachedCount >= surahData.ar.length
                    ? lang === 'ur'
                      ? `مکمل سورت کی تلاوت آف لائن دستیاب (${surahAudioCachedCount}/${surahData.ar.length})`
                      : `Full Surah audio ready offline (${surahAudioCachedCount}/${surahData.ar.length})`
                    : lang === 'ur'
                      ? `آف لائن آڈیو: ${surahAudioCachedCount} / ${surahData.ar.length} آیات محفوظ`
                      : `Offline audio: ${surahAudioCachedCount} / ${surahData.ar.length} ayahs cached`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {surahAudioCachedCount >= surahData.ar.length && !downloadingSurahAudio ? (
              <button
                type="button"
                onClick={clearCurrentSurahAudioOffline}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--mut)] hover:text-rose-500 hover:border-rose-500/40 min-h-[36px] whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'آڈیو ہٹائیں' : 'Clear Audio'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={downloadCurrentSurahAudioOffline}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold min-h-[36px] whitespace-nowrap transition-colors ${
                  downloadingSurahAudio
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    : 'border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_10%,var(--bg))] text-[var(--pri)] hover:bg-[var(--pri)] hover:text-[var(--on)]'
                }`}
              >
                {downloadingSurahAudio ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>{lang === 'ur' ? 'منسوخ کریں' : 'Cancel'}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'ur' ? 'سورت آڈیو آف لائن محفوظ کریں' : 'Save Audio Offline'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Offline Fallback Banner if needed */}
      {offlineFallbackNote && !loading && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-[var(--tx)]">
          {offlineFallbackNote}
        </div>
      )}

      {/* Ayahs Container */}
      <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-6 shadow-sm">
        {loading && (
          <div className="text-sm text-[var(--mut)] py-6 text-center">
            {lang === 'ur' ? 'لوڈ ہو رہا ہے…' : 'Loading…'}
          </div>
        )}
        {errorMsg && !loading && (
          <div className="text-sm text-[var(--mut)] py-6 text-center">{errorMsg}</div>
        )}
        {!loading && !errorMsg && surahData && (
          <div style={{ ['--fs' as string]: `${fontSize}px` }}>
            {surahData.b === 1 && !trimmedQuery && (
              <div className="font-arabic text-center py-3 mb-2 border-b border-[var(--bd)]">
                {BISMILLAH}
              </div>
            )}
            {visibleVerseIndices.length === 0 ? (
              <div className="py-6 text-center text-sm text-[var(--mut)]">
                {lang === 'ur'
                  ? 'اس سورت میں یہ لفظ نہیں ملا۔ اوپر تمام سورتوں کے نتائج دیکھیں۔'
                  : 'No matching verses in this Surah. See full Quran results above.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--bd)]">
                {visibleVerseIndices.map(({ ayah, trans: transText, idx }) => {
                  const isPlaying = playingVerse === idx;
                  const isHighlighted = highlightedVerse === idx;
                  return (
                    <div
                      key={idx}
                      ref={(el) => {
                        verseRefs.current[idx] = el;
                      }}
                      className={`py-4 px-2 rounded-xl transition-colors ${
                        isPlaying || isHighlighted
                          ? 'bg-[color-mix(in_srgb,var(--acc)_14%,transparent)]'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => playFromVerse(idx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[38px]"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>{lang === 'ur' ? 'سنیں' : 'Play'}</span>
                          </button>

                          {isPlaying && (
                            <button
                              type="button"
                              onClick={stopAudio}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-500/40 bg-rose-500/12 text-rose-600 dark:text-rose-400 text-xs font-semibold min-h-[38px]"
                            >
                              <Square className="w-3.5 h-3.5 fill-current" />
                              <span>{lang === 'ur' ? 'روکیں' : 'Stop'}</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {(() => {
                            const bmId = makeQuranBookmarkId(surahNumber, idx + 1);
                            const bookmarked = isBookmarked(bmId);
                            const queued = pendingBookmarkIds.has(bmId);
                            return (
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleBookmark({
                                    id: bmId,
                                    type: 'quran',
                                    title: `${currentSurahName} · ${surahNumber}:${idx + 1}`,
                                    arabic: ayah,
                                    translation: transText || '',
                                    reference: `${currentSurahName} (${surahNumber}:${idx + 1})`,
                                    surahNumber,
                                    ayahNumber: idx + 1,
                                    bookId: '',
                                    hadithNumber: '',
                                  })
                                }
                                aria-pressed={bookmarked}
                                aria-label={
                                  bookmarked
                                    ? lang === 'ur'
                                      ? 'بک مارک ہٹائیں'
                                      : 'Remove bookmark'
                                    : lang === 'ur'
                                      ? 'آیت بک مارک کریں'
                                      : 'Bookmark ayah'
                                }
                                title={
                                  queued
                                    ? lang === 'ur'
                                      ? 'آف لائن سنک کے لیے قطار میں'
                                      : 'Queued for offline sync'
                                    : bookmarked
                                      ? lang === 'ur'
                                        ? 'بک مارک شدہ'
                                        : 'Bookmarked'
                                      : lang === 'ur'
                                        ? 'بک مارک'
                                        : 'Bookmark'
                                }
                                className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                                  bookmarked
                                    ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)] text-[var(--acc)]'
                                    : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:text-[var(--pri)] hover:border-[var(--pri)]'
                                }`}
                              >
                                <Bookmark
                                  className="w-4 h-4"
                                  fill={bookmarked ? 'currentColor' : 'none'}
                                />
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => copyVerse(ayah, transText, idx)}
                            className="w-9 h-9 rounded-xl border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--pri)] hover:border-[var(--pri)] transition-colors"
                            aria-label={lang === 'ur' ? 'آیت کاپی کریں' : 'Copy ayah'}
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => shareVerse(ayah, transText, idx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] hover:text-[var(--pri)] transition-colors min-h-[36px]"
                            aria-label={lang === 'ur' ? 'آیت شیئر کریں' : 'Share ayah'}
                          >
                            <Share2 className="w-3.5 h-3.5 text-[var(--pri)]" />
                            <span>{lang === 'ur' ? 'شیئر' : 'Share'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="font-arabic text-[var(--tx)]">
                        {ayah}{' '}
                        <span className="text-[var(--acc)] text-[0.78em] whitespace-nowrap">
                          ﴿{toArabicDigits(idx + 1)}﴾
                        </span>
                      </div>
                      {transText && (
                        <div
                          className={`mt-2 text-[var(--mut)] ${
                            isTransRtl ? 'font-urdu' : 'font-urdu-ltr'
                          }`}
                        >
                          {transText}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* End-of-Surah Completion Action */}
                <div className="pt-4 mt-2 border-t border-[var(--bd)] flex items-center justify-between gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleMarkSurahCompleted(currentSurahIdx)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors min-h-[42px] ${
                      lastReadSurah !== null && currentSurahIdx <= lastReadSurah
                        ? 'border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_12%,var(--bg))] text-[var(--pri)]'
                        : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                    }`}
                  >
                    <Check className="w-4 h-4 text-[var(--pri)]" />
                    <span>
                      {lastReadSurah !== null && currentSurahIdx <= lastReadSurah
                        ? lang === 'ur'
                          ? 'سورت مکمل نشان زد ہے'
                          : 'Surah Completed'
                        : lang === 'ur'
                          ? 'اس سورت کو مکمل نشان زد کریں'
                          : 'Mark Surah Completed'}
                    </span>
                  </button>

                  {currentSurahIdx < 113 && (
                    <button
                      type="button"
                      onClick={() => openSurah(currentSurahIdx + 1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs sm:text-sm font-bold min-h-[42px]"
                    >
                      <span>
                        {lang === 'ur'
                          ? `اگلی سورت: ${getSurahName(currentSurahIdx + 1, lang)}`
                          : `Next: ${getSurahName(currentSurahIdx + 1, lang)}`}
                      </span>
                      {lang === 'ur' ? (
                        <ChevronLeft className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-[var(--mut)] leading-relaxed px-1">
        {lang === 'ur'
          ? 'مکمل قرآن (114 سورتیں) ترجمے کے ساتھ۔ پہلی بار انٹرنیٹ سے لوڈ ہوتا ہے، پھر آپ کے فون میں محفوظ ہو جاتا ہے۔'
          : 'Full Quran (114 surahs) with translation. Cached locally after first load and available offline.'}
      </p>

      {/* 3-Dot Reader Options Sheet (Surah, Translation Language, Qari, Trans Audio, Font Size) */}
      {optionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ur' ? 'قرآن ریڈر سیٹنگز' : 'Quran reader options'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setOptionsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--card)] border border-[var(--bd)] p-5 shadow-2xl space-y-5"
          >
            <div className="w-10 h-1 rounded-full bg-[var(--bd)] mx-auto sm:hidden" />

            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--bd)]">
              <div>
                <h3 className="text-base font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'سورت، زبان اور قاری سیٹنگز' : 'Surah, Language & Reciter'}
                </h3>
                <p className="text-xs text-[var(--mut)]">
                  {surahNumber}. {currentSurahName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOptionsOpen(false)}
                className="w-10 h-10 rounded-full border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-[var(--tx)]"
                aria-label={lang === 'ur' ? 'بند کریں' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Surah Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'سورت منتخب کریں' : 'Select Surah'}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentSurahIdx <= 0}
                  onClick={() => {
                    stopAudio();
                    const prevIdx = Math.max(0, currentSurahIdx - 1);
                    setCurrentSurahIdx(prevIdx);
                    onSelectSurah(prevIdx);
                  }}
                  className="px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold disabled:opacity-40 min-h-[44px]"
                  aria-label="Previous surah"
                >
                  {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
                <select
                  value={currentSurahIdx}
                  onChange={(e) => {
                    stopAudio();
                    const nextIdx = Number(e.target.value);
                    setCurrentSurahIdx(nextIdx);
                    onSelectSurah(nextIdx);
                  }}
                  className="flex-1 rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--tx)] min-h-[44px]"
                >
                  {SURAH_NAMES.map((_, idx) => (
                    <option key={idx} value={idx}>
                      {idx + 1}. {getSurahName(idx, lang)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={currentSurahIdx >= 113}
                  onClick={() => {
                    stopAudio();
                    const nextIdx = Math.min(113, currentSurahIdx + 1);
                    setCurrentSurahIdx(nextIdx);
                    onSelectSurah(nextIdx);
                  }}
                  className="px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold disabled:opacity-40 min-h-[44px]"
                  aria-label="Next surah"
                >
                  {lang === 'ur' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 2. Translation Language (Zuban) */}
            <div className="space-y-2 pt-3 border-t border-[var(--bd)]">
              <span className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'ترجمہ کی زبان منتخب کریں' : 'Translation language'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TRANSLATION_LANGS.map((l) => {
                  const active = translationLang === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => onChangeTranslationLang(l.code)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors min-h-[42px] ${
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

            {/* 3. Qari Selector */}
            <div className="space-y-2 pt-3 border-t border-[var(--bd)]">
              <label className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'قاری منتخب کریں' : 'Reciter (Qari)'}
              </label>
              <div className="space-y-1.5">
                {QARIS.map((q) => {
                  const active = qariId === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onChangeQari(q.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-start text-xs font-semibold transition-colors min-h-[44px] ${
                        active
                          ? 'bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] border-[var(--pri)] text-[var(--pri)]'
                          : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)] hover:border-[var(--pri)]'
                      }`}
                    >
                      <span>{lang === 'ur' ? q.ur : q.en}</span>
                      {active && (
                        <span className="text-[11px] font-bold">
                          {lang === 'ur' ? 'منتخب' : 'Selected'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Translation Audio */}
            <div className="space-y-2 pt-3 border-t border-[var(--bd)]">
              <label className="block text-xs font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'ترجمہ آڈیو' : 'Translation audio'}
              </label>
              <select
                value={transAudioId}
                onChange={(e) => onChangeTransAudio(e.target.value)}
                aria-label={lang === 'ur' ? 'ترجمہ آڈیو' : 'Translation audio'}
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--tx)] min-h-[44px]"
              >
                {TRANSLATION_AUDIO.map((t) => (
                  <option key={t.id} value={t.id}>
                    {lang === 'ur' ? t.ur : t.en}
                  </option>
                ))}
              </select>
            </div>

            {/* 5. Arabic Font Size */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--bd)]">
              <span className="text-xs font-semibold text-[var(--tx)]">
                {lang === 'ur' ? 'عربی متن کا سائز' : 'Arabic text size'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeFontSize(-2)}
                  className="px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm font-bold min-h-[42px] min-w-[44px]"
                  aria-label="Decrease font size"
                >
                  A−
                </button>
                <span className="text-xs font-bold text-[var(--mut)] tabular-nums min-w-[42px] text-center" dir="ltr">
                  {fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => onChangeFontSize(2)}
                  className="px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm font-bold min-h-[42px] min-w-[44px]"
                  aria-label="Increase font size"
                >
                  A+
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
