import { FALLBACK_SURAHS } from '../data/islamicData';
import type { SurahData, SurahOfflinePayload } from '../types/islam01';
import { getStore, IDB } from './storage';

export const QURAN_API_CACHE = 'islam01-quran-api-cache';
export const HADITH_API_CACHE = 'islam01-hadith-api-cache';
export const QURAN_AUDIO_CACHE = 'islam01-quran-audio-cache';
export const OFFLINE_CACHE_EVENT = 'islam01-offline-cache-updated';

export function notifyOfflineCacheUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OFFLINE_CACHE_EVENT));
  }
}

export async function readCacheJson<T>(url: string, cacheName?: string): Promise<T | undefined> {
  if (typeof caches === 'undefined') return undefined;
  try {
    let res: Response | undefined;
    if (cacheName) {
      const cache = await caches.open(cacheName);
      res = await cache.match(url);
    }
    if (!res) {
      res = await caches.match(url);
    }
    if (!res || !res.ok) return undefined;
    return (await res.json()) as T;
  } catch {
    return undefined;
  }
}

export async function putCacheJson(cacheName: string, url: string, data: unknown): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(cacheName);
    const body = JSON.stringify(data);
    await cache.put(
      url,
      new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'X-Islam01-Cached-At': String(Date.now()),
        },
      })
    );
  } catch {
    // Ignore Cache API quota errors gracefully
  }
}

export async function fetchJsonOfflineFirst<T>(
  url: string,
  options: {
    idbKey?: string;
    cacheName?: string;
    legacyLocalKey?: string;
    forceRefresh?: boolean;
  } = {}
): Promise<T> {
  const { idbKey, cacheName = HADITH_API_CACHE, legacyLocalKey, forceRefresh = false } = options;

  if (!forceRefresh) {
    if (idbKey) {
      const idbVal = await IDB.get<T>(idbKey);
      if (idbVal !== undefined) return idbVal;
    }

    const cacheVal = await readCacheJson<T>(url, cacheName);
    if (cacheVal !== undefined) {
      if (idbKey) {
        IDB.set(idbKey, cacheVal).catch(() => {});
      }
      return cacheVal;
    }

    if (legacyLocalKey) {
      const raw = getStore(legacyLocalKey);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as T;
          if (idbKey) IDB.set(idbKey, parsed).catch(() => {});
          void putCacheJson(cacheName, url, parsed);
          return parsed;
        } catch {
          // Proceed to network
        }
      }
    }
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as T;
    if (idbKey) {
      await IDB.set(idbKey, json).catch(() => {});
    }
    await putCacheJson(cacheName, url, json);
    notifyOfflineCacheUpdated();
    return json;
  } catch (err) {
    if (forceRefresh) {
      if (idbKey) {
        const idbVal = await IDB.get<T>(idbKey);
        if (idbVal !== undefined) return idbVal;
      }
      const cacheVal = await readCacheJson<T>(url, cacheName);
      if (cacheVal !== undefined) return cacheVal;
    }
    throw err;
  }
}

export async function sendUrlsToServiceWorkerCache(
  category: 'quran' | 'hadith' | 'audio',
  urls: string[]
): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || urls.length === 0) {
    return;
  }
  const sw =
    navigator.serviceWorker.controller ||
    (await navigator.serviceWorker.getRegistration().then((r) => r?.active || null).catch(() => null));
  if (!sw) return;
  try {
    sw.postMessage({ type: 'CACHE_CONTENT_URLS', category, urls });
  } catch {
    // Ignore SW postMessage failure
  }
}

export async function getCachedSurahSet(): Promise<{
  hasFullBundle: boolean;
  surahNumbers: Set<number>;
}> {
  const surahNumbers = new Set<number>();
  let hasFullBundle = false;

  try {
    const keys = await IDB.keys();
    for (const k of keys) {
      const ks = String(k);
      if (ks === 'quran') {
        hasFullBundle = true;
        for (let i = 1; i <= 114; i++) surahNumbers.add(i);
      } else if (ks.startsWith('q_surah:')) {
        const match = ks.match(/^q_surah:(\d+):/);
        if (match) surahNumbers.add(Number(match[1]));
      }
    }
  } catch {
    // Ignore IDB read issues
  }

  if (!hasFullBundle) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const m = key.match(/^q2(\d{1,3})/);
        if (m) {
          const sn = Number(m[1]);
          if (sn >= 1 && sn <= 114) surahNumbers.add(sn);
        }
      }
    } catch {
      // Ignore localStorage scan failures
    }

    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(QURAN_API_CACHE);
        const reqs = await cache.keys();
        for (const req of reqs) {
          const m = req.url.match(/\/v1\/surah\/(\d{1,3})\//);
          if (m) {
            const sn = Number(m[1]);
            if (sn >= 1 && sn <= 114) surahNumbers.add(sn);
          }
        }
      } catch {
        // Ignore Cache API errors
      }
    }
  }

  // Built-in fallback surahs are always readable offline
  for (const sn of Object.keys(FALLBACK_SURAHS)) {
    surahNumbers.add(Number(sn));
  }

  return { hasFullBundle, surahNumbers };
}

export async function getAnyCachedSurahData(
  surahNumber: number,
  preferredTranslationLang: string
): Promise<{ data: SurahData; isFallbackLang: boolean } | null> {
  // 1. Check full offline Quran bundle first
  const offlineQ = await IDB.get<SurahOfflinePayload>('quran');
  if (offlineQ && offlineQ['quran-uthmani']?.[surahNumber - 1]) {
    const arAyahs = offlineQ['quran-uthmani'][surahNumber - 1].ayahs || [];
    const urAyahs = offlineQ['ur.jalandhry']?.[surahNumber - 1]?.ayahs || [];
    const ar = arAyahs.map((a) => a.t);
    const ur = urAyahs.map((a) => (preferredTranslationLang === 'ar' ? '' : a.t));
    const nums = arAyahs.map((a) => a.n);
    if (surahNumber > 1 && surahNumber !== 9 && ar[0]) {
      const words = ar[0].split(' ');
      const firstClean = words[0].replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/\u0671/g, '\u0627');
      if (firstClean.startsWith('بسم')) ar[0] = words.slice(4).join(' ');
    }
    return {
      data: {
        ar,
        ur,
        nums,
        b: surahNumber > 1 && surahNumber !== 9 ? 1 : 0,
        sn: surahNumber,
      },
      isFallbackLang: !['ur', 'pa', 'ar'].includes(preferredTranslationLang),
    };
  }

  // 2. Scan IDB q_surah entries for this surahNumber
  try {
    const keys = await IDB.keys();
    for (const k of keys) {
      const ks = String(k);
      if (ks.startsWith(`q_surah:${surahNumber}:`)) {
        const val = await IDB.get<SurahData>(ks);
        if (val?.ar?.length) {
          return {
            data: { ...val, sn: surahNumber },
            isFallbackLang: !ks.endsWith(`:${preferredTranslationLang}`),
          };
        }
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export async function getCachedHadithBooksStatus(): Promise<{
  fullBookIds: Set<string>;
  partialBookIds: Set<string>;
}> {
  const fullBookIds = new Set<string>();
  const partialBookIds = new Set<string>();

  try {
    const keys = await IDB.keys();
    for (const k of keys) {
      const ks = String(k);
      if (ks.startsWith('hb:')) {
        fullBookIds.add(ks.slice(3));
      } else if (ks.startsWith('hj:')) {
        fullBookIds.add(ks.slice(3));
      } else if (ks.startsWith('hcache:')) {
        const m = ks.match(/^hcache:(?:ara|urd|eng)-([a-z0-9]+)(?:\/|\.)/i);
        if (m) partialBookIds.add(m[1]);
      }
    }
  } catch {
    // ignore
  }

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const m = key.match(/^j(?:ara|urd|eng)-([a-z0-9]+)(?:\/|\.)/i);
      if (m) partialBookIds.add(m[1]);
    }
  } catch {
    // ignore
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(HADITH_API_CACHE);
      const reqs = await cache.keys();
      for (const req of reqs) {
        const m = req.url.match(/\/editions\/(?:ara|urd|eng)-([a-z0-9]+)(?:\/|\.)/i);
        if (m) partialBookIds.add(m[1]);
      }
    } catch {
      // ignore
    }
  }

  return { fullBookIds, partialBookIds };
}

export async function getOfflineSectionIdsForBook(bookId: string): Promise<string[]> {
  const found = new Set<string>();
  try {
    const keys = await IDB.keys();
    const re = new RegExp(`^hcache:(?:ara|urd|eng)-${bookId}\\/sections\\/(\\d+)\\.json$`);
    for (const k of keys) {
      const m = String(k).match(re);
      if (m) found.add(m[1]);
    }
  } catch {
    // ignore
  }
  try {
    const reLs = new RegExp(`^j(?:ara|urd|eng)-${bookId}\\/sections\\/(\\d+)\\.json$`);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const m = key.match(reLs);
      if (m) found.add(m[1]);
    }
  } catch {
    // ignore
  }
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(HADITH_API_CACHE);
      const reqs = await cache.keys();
      const reUrl = new RegExp(`\\/editions\\/(?:ara|urd|eng)-${bookId}\\/sections\\/(\\d+)\\.json`);
      for (const req of reqs) {
        const m = req.url.match(reUrl);
        if (m) found.add(m[1]);
      }
    } catch {
      // ignore
    }
  }
  return Array.from(found).sort((a, b) => Number(a) - Number(b));
}

export async function cacheQuranAudioUrl(url: string): Promise<boolean> {
  if (!url || typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE);
    const existing = await cache.match(url);
    if (existing) return true;

    try {
      const res = await fetch(url);
      if (res.ok) {
        await cache.put(url, res.clone());
        return true;
      }
    } catch {
      // Fallback to opaque no-cors fetch if CDN does not send CORS headers
    }

    const opaque = await fetch(url, { mode: 'no-cors' });
    if (opaque.type === 'opaque' || opaque.ok) {
      await cache.put(url, opaque.clone());
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function resolvePlayableAudioSrc(url: string): Promise<{
  src: string;
  isObjectUrl: boolean;
  cached: boolean;
}> {
  if (!url) return { src: '', isObjectUrl: false, cached: false };

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(QURAN_AUDIO_CACHE);
      const cachedRes = (await cache.match(url)) || (await caches.match(url));
      if (cachedRes) {
        if (cachedRes.type !== 'opaque' && cachedRes.ok) {
          const blob = await cachedRes.blob();
          if (blob.size > 0) {
            return {
              src: URL.createObjectURL(blob),
              isObjectUrl: true,
              cached: true,
            };
          }
        }
        return { src: url, isObjectUrl: false, cached: true };
      }
    } catch {
      // Fall through to online check
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { src: '', isObjectUrl: false, cached: false };
  }

  // Warm cache in background while streaming online
  void cacheQuranAudioUrl(url).then((saved) => {
    if (saved) notifyOfflineCacheUpdated();
  });

  return { src: url, isObjectUrl: false, cached: false };
}

export async function getCachedSurahAudioCount(urls: string[]): Promise<number> {
  if (urls.length === 0 || typeof caches === 'undefined') return 0;
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE);
    const checks = await Promise.all(urls.map((u) => cache.match(u)));
    return checks.filter(Boolean).length;
  } catch {
    return 0;
  }
}

export async function cacheSurahAudioFiles(
  urls: string[],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<{ cached: number; total: number }> {
  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
  const total = uniqueUrls.length;
  if (total === 0) return { cached: 0, total: 0 };

  if (navigator.storage?.persist) {
    navigator.storage.persist().catch(() => {});
  }

  let cached = 0;
  let processed = 0;
  const uncachedForSw: string[] = [];

  for (let i = 0; i < uniqueUrls.length; i += 4) {
    if (signal?.aborted) break;
    const batch = uniqueUrls.slice(i, i + 4);
    await Promise.all(
      batch.map(async (url) => {
        if (signal?.aborted) return;
        const ok = await cacheQuranAudioUrl(url);
        if (ok) {
          cached++;
        } else {
          uncachedForSw.push(url);
        }
        processed++;
        onProgress?.(processed, total);
      })
    );
  }

  if (uncachedForSw.length > 0 && !signal?.aborted) {
    void sendUrlsToServiceWorkerCache('audio', uncachedForSw);
  }

  notifyOfflineCacheUpdated();
  return { cached, total };
}

export async function removeSurahAudioCache(urls: string[]): Promise<void> {
  if (urls.length === 0 || typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE);
    await Promise.all(urls.map((u) => cache.delete(u)));
    notifyOfflineCacheUpdated();
  } catch {
    // ignore
  }
}

