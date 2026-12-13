import { HADITH_BOOKS, TRANSLATION_LANGS } from '../data/islamicData';
import type { CustomBook, HadithItem, Lang } from '../types/islam01';
import { localizeHadithSectionTitle } from './localize';
import { HADITH_API_CACHE } from './offlineContent';
import { getStore, IDB } from './storage';

interface RawApiHadith {
  hadithnumber: number | string;
  text: string;
  grades?: { grade?: string }[];
  reference?: { book: number; hadith: number };
}

interface OfflineHadithBundle {
  names: Record<string, string>;
  detail?: Record<string, { hadithnumber_last?: number }>;
  trLang?: 'urd' | 'eng';
  sec: Record<string, { ara: RawApiHadith[]; tr: RawApiHadith[] }>;
}

interface RawHdjJson {
  chapters?: {
    id: number;
    english?: string | { title?: string; text?: string };
    arabic?: string;
  }[];
  hadiths?: {
    id: number;
    idInBook?: number;
    chapterId: number;
    arabic?: string;
    english?: { narrator?: string; text?: string };
  }[];
}

export interface CachedCollectionSummary {
  bookId: string;
  titleAr: string;
  titleEn: string;
  titleUr: string;
  color: string;
  count: number;
  isFull: boolean;
}

export interface CachedHadithSearchEntry {
  key: string;
  bookId: string;
  bookTitleAr: string;
  bookTitleEn: string;
  bookTitleUr: string;
  bookColor: string;
  sectionId: string;
  sectionTitle: string;
  sectionTitleLocalized: string;
  hadithNumber: string;
  hadithTitle: string;
  item: HadithItem;
  titleNorm: string;
  textNorm: string;
  titleWords: string[];
  textWords: string[];
}

export interface CachedHadithSearchHit {
  entry: CachedHadithSearchEntry;
  score: number;
  matchedIn: 'title' | 'text' | 'both';
  matchedTokens: string[];
}

export interface CachedHadithIndex {
  entries: CachedHadithSearchEntry[];
  collections: CachedCollectionSummary[];
  totalHadiths: number;
}

/**
 * Normalizes Arabic, Urdu, and Latin text for accent/diacritic-insensitive fuzzy matching.
 */
export function normalizeFuzzyText(input: string): string {
  if (!input) return '';
  return input
    .toLowerCase()
    .normalize('NFKC')
    // Strip Arabic/Urdu diacritics & tatweel
    .replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    // Normalize Alef, Teh Marbuta, Yeh, Heh, Kaf variants
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u0649\u06CC\u06D2]/g, '\u064A')
    .replace(/[\u06C1\u06BE]/g, '\u0647')
    .replace(/\u06A9/g, '\u0643')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    // Replace punctuation with spaces
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeNormalized(norm: string): string[] {
  if (!norm) return [];
  return norm.split(' ').filter((w) => w.length > 0);
}

/**
 * Bounded Damerau-Levenshtein distance with early exit if threshold is exceeded.
 */
function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  if (la === 0) return lb <= maxDist ? lb : maxDist + 1;
  if (lb === 0) return la <= maxDist ? la : maxDist + 1;

  let prev2 = new Array<number>(lb + 1);
  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);

  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);

    for (let j = 1; j <= lb; j++) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let val = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        ca === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === cb
      ) {
        val = Math.min(val, prev2[j - 2] + 1);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev2;
    prev2 = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[lb];
}

/**
 * Checks if `query` appears as an ordered compact subsequence inside `target`
 * within a tight span (useful for missing vowels like "bkhri" -> "bukhari").
 */
function hasCompactSubsequence(query: string, target: string): boolean {
  if (query.length < 3 || target.length < query.length) return false;
  if (target.length > query.length * 2.2 + 2) return false;
  let qi = 0;
  let firstMatch = -1;
  let lastMatch = -1;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (target.charCodeAt(ti) === query.charCodeAt(qi)) {
      if (firstMatch === -1) firstMatch = ti;
      lastMatch = ti;
      qi++;
    }
  }
  if (qi < query.length) return false;
  return lastMatch - firstMatch <= query.length * 2 + 1;
}

function scoreTokenAgainstField(
  token: string,
  fieldNorm: string,
  fieldWords: string[]
): number {
  if (!fieldNorm || !token) return 0;

  // 1. Direct substring check
  if (fieldNorm.includes(token)) {
    // Exact whole word match gets highest score
    for (let i = 0; i < fieldWords.length; i++) {
      const w = fieldWords[i];
      if (w === token) return 1.0;
      if (w.startsWith(token)) return 0.9;
    }
    return 0.82;
  }

  // Short tokens (< 3 chars) don't fuzz-expand to avoid excessive noise
  if (token.length < 3) return 0;

  const maxDist = token.length >= 6 ? 2 : 1;
  let bestScore = 0;

  for (let i = 0; i < fieldWords.length; i++) {
    const word = fieldWords[i];
    if (Math.abs(word.length - token.length) > maxDist) {
      if (
        token.length >= 4 &&
        word.length >= token.length &&
        word.length <= token.length * 2 + 2 &&
        word.charCodeAt(0) === token.charCodeAt(0) &&
        hasCompactSubsequence(token, word)
      ) {
        bestScore = Math.max(bestScore, 0.52);
      }
      continue;
    }

    // Quick first/second char check when maxDist === 1
    if (
      maxDist === 1 &&
      word.length >= 2 &&
      token.length >= 2 &&
      word.charCodeAt(0) !== token.charCodeAt(0) &&
      word.charCodeAt(1) !== token.charCodeAt(1) &&
      word.charCodeAt(0) !== token.charCodeAt(1)
    ) {
      continue;
    }

    const dist = boundedEditDistance(token, word, maxDist);
    if (dist <= maxDist) {
      const sim = 1 - dist / Math.max(token.length, word.length);
      const weighted = sim * 0.78;
      if (weighted > bestScore) {
        bestScore = weighted;
        if (bestScore >= 0.72) break;
      }
    }
  }

  return bestScore;
}

export function scoreTextPairFuzzy(
  rawQuery: string,
  titleFields: string[],
  textFields: string[]
): { score: number; matchedIn: 'title' | 'text' | 'both' | null; matchedTokens: string[] } {
  const qNorm = normalizeFuzzyText(rawQuery);
  if (!qNorm) return { score: 0, matchedIn: null, matchedTokens: [] };

  const tokens = tokenizeNormalized(qNorm);
  if (tokens.length === 0) return { score: 0, matchedIn: null, matchedTokens: [] };

  const titleNorm = normalizeFuzzyText(titleFields.filter(Boolean).join(' '));
  const textNorm = normalizeFuzzyText(textFields.filter(Boolean).join(' '));
  const titleWords = tokenizeNormalized(titleNorm);
  const textWords = tokenizeNormalized(textNorm);

  let titleHitCount = 0;
  let textHitCount = 0;
  let totalScore = 0;
  const matchedTokens: string[] = [];

  if (titleNorm.includes(qNorm)) {
    totalScore += 150;
  }
  if (textNorm.includes(qNorm)) {
    totalScore += 105;
  }

  for (const token of tokens) {
    const tScore = scoreTokenAgainstField(token, titleNorm, titleWords);
    const bScore = scoreTokenAgainstField(token, textNorm, textWords);

    if (tScore > 0) titleHitCount++;
    if (bScore > 0) textHitCount++;
    if (tScore > 0 || bScore > 0) matchedTokens.push(token);

    // Titles carry higher relevance weight than body content
    totalScore += Math.max(tScore * 65, bScore * 45) + (tScore > 0 && bScore > 0 ? 12 : 0);
  }

  const coverage = matchedTokens.length / tokens.length;
  // Require strong token coverage for multi-word queries
  const minCoverage = tokens.length === 1 ? 1 : tokens.length === 2 ? 1 : 0.6;
  if (coverage < minCoverage || totalScore <= 0) {
    return { score: 0, matchedIn: null, matchedTokens: [] };
  }

  // Coverage bonus
  totalScore += coverage * 35;

  const matchedIn: 'title' | 'text' | 'both' =
    titleHitCount > 0 && textHitCount > 0
      ? 'both'
      : titleHitCount > 0
        ? 'title'
        : 'text';

  return { score: totalScore, matchedIn, matchedTokens };
}

export function searchCachedHadithsFuzzy(
  entries: CachedHadithSearchEntry[],
  rawQuery: string,
  options?: { bookIdFilter?: string; limit?: number }
): CachedHadithSearchHit[] {
  const qNorm = normalizeFuzzyText(rawQuery);
  if (!qNorm) return [];

  const tokens = tokenizeNormalized(qNorm);
  if (tokens.length === 0) return [];

  const bookIdFilter = options?.bookIdFilter;
  const limit = options?.limit ?? 80;
  const hits: CachedHadithSearchHit[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (bookIdFilter && bookIdFilter !== 'all' && entry.bookId !== bookIdFilter) continue;

    let titleHitCount = 0;
    let textHitCount = 0;
    let score = 0;
    const matchedTokens: string[] = [];

    if (entry.titleNorm.includes(qNorm)) score += 155;
    if (entry.textNorm.includes(qNorm)) score += 105;

    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      const tScore = scoreTokenAgainstField(tok, entry.titleNorm, entry.titleWords);
      const bScore = scoreTokenAgainstField(tok, entry.textNorm, entry.textWords);

      if (tScore > 0) titleHitCount++;
      if (bScore > 0) textHitCount++;
      if (tScore > 0 || bScore > 0) matchedTokens.push(tok);

      score += Math.max(tScore * 68, bScore * 46) + (tScore > 0 && bScore > 0 ? 14 : 0);
    }

    const coverage = matchedTokens.length / tokens.length;
    const minCoverage = tokens.length === 1 ? 1 : tokens.length === 2 ? 1 : 0.6;
    if (coverage < minCoverage || score <= 0) continue;

    score += coverage * 35;
    if (entry.hadithNumber === qNorm) {
      score += 180;
    }

    hits.push({
      entry,
      score,
      matchedIn:
        titleHitCount > 0 && textHitCount > 0
          ? 'both'
          : titleHitCount > 0
            ? 'title'
            : 'text',
      matchedTokens,
    });
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

/**
 * Loads and indexes all cached Hadith collections from IndexedDB, CacheStorage,
 * localStorage, and custom books.
 */
export async function loadCachedHadithCollectionsIndex(
  lang: Lang,
  translationLang: string,
  customBooks: CustomBook[] = []
): Promise<CachedHadithIndex> {
  const preferredHadithEdition =
    TRANSLATION_LANGS.find((l) => l.code === translationLang)?.hadithEdition || 'urd';

  const bookMetaMap = new Map<
    string,
    {
      id: string;
      ar: string;
      en: string;
      ur: string;
      color: string;
      sunnahSlug: string;
      source: 'api' | 'hdj' | 'custom';
      hdjPath?: string;
    }
  >();

  for (const b of HADITH_BOOKS) {
    bookMetaMap.set(b.id, b);
  }
  for (const cb of customBooks) {
    const id = `c_${cb.id}`;
    bookMetaMap.set(id, {
      id,
      ar: cb.ar || cb.ur || cb.en || 'کتاب',
      en: cb.en || cb.ur || 'Book',
      ur: cb.ur || cb.en || 'کتاب',
      color: cb.color || '#3e8e63',
      sunnahSlug: '',
      source: 'custom',
    });
  }

  const entriesByKey = new Map<string, CachedHadithSearchEntry>();
  const collectionCountMap = new Map<string, number>();
  const fullBooks = new Set<string>();

  const registerEntry = (
    bookId: string,
    hadithNumber: string | number,
    sectionId: string,
    sectionTitle: string,
    ar: string,
    tr: string,
    isLtr: boolean,
    grade: string,
    ref: string,
    url: string
  ) => {
    const numStr = String(hadithNumber ?? '').trim();
    if (!numStr && !ar && !tr) return;

    const meta = bookMetaMap.get(bookId) || {
      id: bookId,
      ar: bookId,
      en: bookId,
      ur: bookId,
      color: '#3e8e63',
      sunnahSlug: '',
      source: 'api' as const,
    };

    const key = `${bookId}:${numStr || entriesByKey.size}`;
    const existing = entriesByKey.get(key);
    // Keep whichever version has richer arabic + translation content
    if (existing) {
      const existingScore = (existing.item.ar ? 2 : 0) + (existing.item.ur ? 2 : 0);
      const nextScore = (ar ? 2 : 0) + (tr ? 2 : 0);
      if (existingScore >= nextScore) return;
    }

    const localizedSec = sectionTitle
      ? localizeHadithSectionTitle(sectionTitle, lang)
      : '';
    const displayBook = lang === 'ur' ? meta.ur : meta.en;
    const hadithTitle =
      lang === 'ur'
        ? `${displayBook} · حدیث ${numStr}`
        : `${displayBook} · Hadith ${numStr}`;

    const item: HadithItem = {
      n: numStr,
      cid: sectionId || undefined,
      ar,
      ur: tr,
      lt: isLtr ? 'en' : undefined,
      g: grade,
      bk: displayBook,
      sec: sectionTitle,
      ref,
      url,
    };

    const titleComposite = [
      meta.ar,
      meta.en,
      meta.ur,
      sectionTitle,
      localizedSec,
      hadithTitle,
      ref,
      numStr,
    ]
      .filter(Boolean)
      .join(' ');
    const textComposite = [ar, tr, grade].filter(Boolean).join(' ');

    const titleNorm = normalizeFuzzyText(titleComposite);
    const textNorm = normalizeFuzzyText(textComposite);

    if (!existing) {
      collectionCountMap.set(bookId, (collectionCountMap.get(bookId) || 0) + 1);
    }

    entriesByKey.set(key, {
      key,
      bookId,
      bookTitleAr: meta.ar,
      bookTitleEn: meta.en,
      bookTitleUr: meta.ur,
      bookColor: meta.color,
      sectionId,
      sectionTitle,
      sectionTitleLocalized: localizedSec,
      hadithNumber: numStr,
      hadithTitle,
      item,
      titleNorm,
      textNorm,
      titleWords: tokenizeNormalized(titleNorm),
      textWords: tokenizeNormalized(textNorm),
    });
  };

  // 1. Custom books (always available locally)
  for (const cb of customBooks) {
    const bookId = `c_${cb.id}`;
    fullBooks.add(bookId);
    const chMap = new Map<string, string>();
    (cb.chapters || []).forEach((c) => {
      chMap.set(
        String(c.id),
        (lang === 'ur' ? c.ur || c.en : c.en || c.ur) || `Section ${c.id}`
      );
    });
    const meta = bookMetaMap.get(bookId)!;
    (cb.hadith || []).forEach((h) => {
      const secTitle = chMap.get(String(h.c)) || '';
      registerEntry(
        bookId,
        h.n,
        String(h.c ?? ''),
        secTitle,
        h.ar || '',
        h.ur || h.en || '',
        !h.ur && Boolean(h.en),
        h.grade || '',
        h.ref || `${meta.en}, Hadith ${h.n}`,
        ''
      );
    });
  }

  // Read optional hinfo_v1 section titles from IDB or localStorage
  let infoMap: Record<
    string,
    { metadata?: { sections?: Record<string, string> } }
  > | null = null;
  try {
    infoMap = (await IDB.get('hinfo_v1')) || null;
    if (!infoMap) {
      const rawInfo = getStore('hinfo_v1');
      if (rawInfo) infoMap = JSON.parse(rawInfo);
    }
  } catch {
    infoMap = null;
  }

  // 2. Scan IndexedDB keys (hb:, hj:, hcache:)
  let idbKeys: IDBValidKey[] = [];
  try {
    idbKeys = await IDB.keys();
  } catch {
    idbKeys = [];
  }

  const hdjLoadedFromIdb = new Set<string>();
  const apiFullLoadedFromIdb = new Set<string>();

  // Helper bucket for partial section/file caches: bookId -> secKey -> edition -> { names, hadiths }
  const partialBuckets = new Map<
    string,
    Map<
      string,
      {
        sectionId: string;
        sectionTitle: string;
        ara: RawApiHadith[];
        trByEd: Record<string, RawApiHadith[]>;
      }
    >
  >();

  const ingestPartialJson = (
    edition: string,
    bookId: string,
    scopeKey: string,
    sectionId: string,
    payload: {
      metadata?: { section?: Record<string, string> };
      hadiths?: RawApiHadith[];
    } | null
  ) => {
    if (!payload?.hadiths || payload.hadiths.length === 0) return;
    if (apiFullLoadedFromIdb.has(bookId)) return;

    let bookMap = partialBuckets.get(bookId);
    if (!bookMap) {
      bookMap = new Map();
      partialBuckets.set(bookId, bookMap);
    }
    let bucket = bookMap.get(scopeKey);
    if (!bucket) {
      const metaSecTitle =
        (sectionId && payload.metadata?.section?.[sectionId]) ||
        (sectionId && infoMap?.[bookId]?.metadata?.sections?.[sectionId]) ||
        '';
      bucket = {
        sectionId,
        sectionTitle: metaSecTitle,
        ara: [],
        trByEd: {},
      };
      bookMap.set(scopeKey, bucket);
    } else if (!bucket.sectionTitle && sectionId) {
      bucket.sectionTitle =
        payload.metadata?.section?.[sectionId] ||
        infoMap?.[bookId]?.metadata?.sections?.[sectionId] ||
        '';
    }

    if (edition === 'ara') {
      if (bucket.ara.length === 0) bucket.ara = payload.hadiths;
    } else {
      if (!bucket.trByEd[edition]?.length) {
        bucket.trByEd[edition] = payload.hadiths;
      }
    }
  };

  // Load full IDB bundles (hb: and hj:) first
  for (const rawKey of idbKeys) {
    const ks = String(rawKey);
    if (ks.startsWith('hb:')) {
      const bookId = ks.slice(3);
      const bundle = await IDB.get<OfflineHadithBundle>(ks).catch(() => undefined);
      if (!bundle?.sec) continue;
      fullBooks.add(bookId);
      apiFullLoadedFromIdb.add(bookId);
      const meta = bookMetaMap.get(bookId);
      const isLtr = bundle.trLang === 'eng';

      for (const [secId, secData] of Object.entries(bundle.sec)) {
        const secTitle =
          bundle.names?.[secId] || infoMap?.[bookId]?.metadata?.sections?.[secId] || '';
        const trMap: Record<string, string> = {};
        (secData.tr || []).forEach((h) => {
          trMap[String(h.hadithnumber)] = h.text;
        });
        const araList = secData.ara?.length ? secData.ara : secData.tr || [];
        for (const h of araList) {
          const grade = (h.grades || [])
            .map((g) => g.grade)
            .filter(Boolean)
            .join(', ');
          const arText = secData.ara?.length ? h.text : '';
          const trText = secData.ara?.length ? trMap[String(h.hadithnumber)] || '' : h.text;
          registerEntry(
            bookId,
            h.hadithnumber,
            secId,
            secTitle,
            arText,
            trText,
            isLtr,
            grade,
            h.reference ? `Book ${h.reference.book}, Hadith ${h.reference.hadith}` : '',
            meta?.sunnahSlug ? `https://sunnah.com/${meta.sunnahSlug}:${h.hadithnumber}` : ''
          );
        }
      }
    } else if (ks.startsWith('hj:')) {
      const bookId = ks.slice(3);
      const json = await IDB.get<RawHdjJson>(ks).catch(() => undefined);
      if (!json?.hadiths) continue;
      fullBooks.add(bookId);
      hdjLoadedFromIdb.add(bookId);
      const meta = bookMetaMap.get(bookId);
      const chMap = new Map<number, string>();
      (json.chapters || []).forEach((c) => {
        const title =
          typeof c.english === 'string'
            ? c.english
            : c.english?.title || c.english?.text || c.arabic || '';
        chMap.set(c.id, title);
      });
      for (const h of json.hadiths) {
        const n = h.idInBook ?? h.id;
        const cName = chMap.get(h.chapterId) || '';
        registerEntry(
          bookId,
          n,
          String(h.chapterId),
          cName,
          h.arabic || '',
          `${h.english?.narrator || ''} ${h.english?.text || ''}`.trim(),
          true,
          '',
          `${cName ? `${cName}, ` : ''}Hadith ${n}`,
          meta?.sunnahSlug ? `https://sunnah.com/${meta.sunnahSlug}:${n}` : ''
        );
      }
    }
  }

  // Load IDB per-section / per-file caches (hcache:...)
  const hcacheRe =
    /^hcache:([a-z]{3})-([a-z0-9]+)(?:\/sections\/(\d+)|\/(\d+))?\.json$/i;
  for (const rawKey of idbKeys) {
    const ks = String(rawKey);
    const m = ks.match(hcacheRe);
    if (!m) continue;
    const [, edition, bookId, secId, singleNum] = m;
    if (apiFullLoadedFromIdb.has(bookId)) continue;
    const scopeKey = secId ? `sec:${secId}` : singleNum ? `num:${singleNum}` : 'whole';
    const payload = await IDB.get<{
      metadata?: { section?: Record<string, string> };
      hadiths?: RawApiHadith[];
    }>(ks).catch(() => undefined);
    if (payload) {
      ingestPartialJson(edition.toLowerCase(), bookId, scopeKey, secId || '', payload);
    }
  }

  // 3. Scan CacheStorage (HADITH_API_CACHE) for any hdj or api section files not yet loaded
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(HADITH_API_CACHE);
      const reqs = await cache.keys();
      const apiUrlRe =
        /\/editions\/([a-z]{3})-([a-z0-9]+)(?:\/sections\/(\d+)|\/(\d+))?\.json$/i;

      for (const req of reqs) {
        const apiMatch = req.url.match(apiUrlRe);
        if (apiMatch) {
          const [, edition, bookId, secId, singleNum] = apiMatch;
          if (apiFullLoadedFromIdb.has(bookId)) continue;
          const scopeKey = secId
            ? `sec:${secId}`
            : singleNum
              ? `num:${singleNum}`
              : 'whole';
          const existingBucket = partialBuckets.get(bookId)?.get(scopeKey);
          const alreadyHasEdition =
            edition === 'ara'
              ? Boolean(existingBucket?.ara.length)
              : Boolean(existingBucket?.trByEd[edition.toLowerCase()]?.length);
          if (alreadyHasEdition) continue;

          const res = await cache.match(req);
          if (res?.ok) {
            const payload = await res.json().catch(() => null);
            ingestPartialJson(edition.toLowerCase(), bookId, scopeKey, secId || '', payload);
          }
          continue;
        }

        // Check if this CacheStorage URL corresponds to an hdj book
        const hdjBook = HADITH_BOOKS.find(
          (b) =>
            b.source === 'hdj' &&
            b.hdjPath &&
            !hdjLoadedFromIdb.has(b.id) &&
            req.url.includes(`${b.hdjPath}.json`)
        );
        if (hdjBook) {
          const res = await cache.match(req);
          if (res?.ok) {
            const json = (await res.json().catch(() => null)) as RawHdjJson | null;
            if (json?.hadiths) {
              fullBooks.add(hdjBook.id);
              hdjLoadedFromIdb.add(hdjBook.id);
              const chMap = new Map<number, string>();
              (json.chapters || []).forEach((c) => {
                const title =
                  typeof c.english === 'string'
                    ? c.english
                    : c.english?.title || c.english?.text || c.arabic || '';
                chMap.set(c.id, title);
              });
              for (const h of json.hadiths) {
                const n = h.idInBook ?? h.id;
                const cName = chMap.get(h.chapterId) || '';
                registerEntry(
                  hdjBook.id,
                  n,
                  String(h.chapterId),
                  cName,
                  h.arabic || '',
                  `${h.english?.narrator || ''} ${h.english?.text || ''}`.trim(),
                  true,
                  '',
                  `${cName ? `${cName}, ` : ''}Hadith ${n}`,
                  hdjBook.sunnahSlug ? `https://sunnah.com/${hdjBook.sunnahSlug}:${n}` : ''
                );
              }
            }
          }
        }
      }
    } catch {
      // Ignore Cache API read errors
    }
  }

  // 4. Scan legacy localStorage keys (j<edition>-<bookId>...)
  try {
    const lsRe = /^j([a-z]{3})-([a-z0-9]+)(?:\/sections\/(\d+)|\/(\d+))?\.json$/i;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const m = key.match(lsRe);
      if (!m) continue;
      const [, edition, bookId, secId, singleNum] = m;
      if (apiFullLoadedFromIdb.has(bookId)) continue;
      const scopeKey = secId ? `sec:${secId}` : singleNum ? `num:${singleNum}` : 'whole';
      const existingBucket = partialBuckets.get(bookId)?.get(scopeKey);
      const alreadyHas =
        edition === 'ara'
          ? Boolean(existingBucket?.ara.length)
          : Boolean(existingBucket?.trByEd[edition.toLowerCase()]?.length);
      if (alreadyHas) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const payload = JSON.parse(raw);
        ingestPartialJson(edition.toLowerCase(), bookId, scopeKey, secId || '', payload);
      } catch {
        // Ignore malformed localStorage cache entry
      }
    }
  } catch {
    // Ignore localStorage scan issues
  }

  // 5. Materialize merged partial buckets into searchable entries
  for (const [bookId, scopes] of partialBuckets.entries()) {
    const meta = bookMetaMap.get(bookId);
    for (const bucket of scopes.values()) {
      // Pick best translation edition available in this bucket
      const edOrder = Array.from(new Set([preferredHadithEdition, 'urd', 'eng', ...Object.keys(bucket.trByEd)])).filter(Boolean);
      let chosenEd = '';
      let trList: RawApiHadith[] = [];
      for (const ed of edOrder) {
        if (bucket.trByEd[ed]?.length) {
          chosenEd = ed;
          trList = bucket.trByEd[ed];
          break;
        }
      }
      const trMap: Record<string, string> = {};
      trList.forEach((h) => {
        trMap[String(h.hadithnumber)] = h.text;
      });
      const isLtr = chosenEd ? !['urd', 'ara'].includes(chosenEd) : false;

      if (bucket.ara.length > 0) {
        for (const h of bucket.ara) {
          const grade = (h.grades || [])
            .map((g) => g.grade)
            .filter(Boolean)
            .join(', ');
          registerEntry(
            bookId,
            h.hadithnumber,
            bucket.sectionId,
            bucket.sectionTitle,
            h.text,
            trMap[String(h.hadithnumber)] || '',
            isLtr,
            grade,
            h.reference ? `Book ${h.reference.book}, Hadith ${h.reference.hadith}` : '',
            meta?.sunnahSlug ? `https://sunnah.com/${meta.sunnahSlug}:${h.hadithnumber}` : ''
          );
        }
      } else {
        for (const h of trList) {
          const grade = (h.grades || [])
            .map((g) => g.grade)
            .filter(Boolean)
            .join(', ');
          registerEntry(
            bookId,
            h.hadithnumber,
            bucket.sectionId,
            bucket.sectionTitle,
            '',
            h.text,
            isLtr,
            grade,
            h.reference ? `Book ${h.reference.book}, Hadith ${h.reference.hadith}` : '',
            meta?.sunnahSlug ? `https://sunnah.com/${meta.sunnahSlug}:${h.hadithnumber}` : ''
          );
        }
      }
    }
  }

  const collections: CachedCollectionSummary[] = [];
  for (const [bookId, count] of collectionCountMap.entries()) {
    if (count <= 0) continue;
    const meta = bookMetaMap.get(bookId);
    collections.push({
      bookId,
      titleAr: meta?.ar || bookId,
      titleEn: meta?.en || bookId,
      titleUr: meta?.ur || bookId,
      color: meta?.color || '#3e8e63',
      count,
      isFull: fullBooks.has(bookId),
    });
  }

  // Order collections consistently with HADITH_BOOKS first
  const orderMap = new Map<string, number>();
  HADITH_BOOKS.forEach((b, idx) => orderMap.set(b.id, idx));
  collections.sort((a, b) => (orderMap.get(a.bookId) ?? 999) - (orderMap.get(b.bookId) ?? 999));

  const entries = Array.from(entriesByKey.values());
  return {
    entries,
    collections,
    totalHadiths: entries.length,
  };
}
