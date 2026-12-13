import type {
  AppAdminControls,
  CustomBook,
  CustomPage,
  DailyHadith,
  LiveConfig,
  SkinId,
} from '../types/islam01';

const SAFE_ARABIC_FONTS = new Set([
  'Scheherazade New',
  'IndoPak',
  'Amiri Quran',
  'Amiri',
  'Noto Naskh Arabic',
]);

const SAFE_SKINS = new Set<SkinId>(['emerald', 'sapphire', 'midnight', 'amethyst']);

const TRUSTED_OFFLINE_HOSTS = new Set([
  'api.alquran.cloud',
  'api.quran.com',
  'raw.githubusercontent.com',
  'cdn.jsdelivr.net',
  'cdn.islamic.network',
  'everyayah.com',
]);

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const REPO_PATTERN = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;

/**
 * Validates external URLs and allows only safe HTTP(S) destinations.
 * Blocks javascript:, data:, vbscript:, file:, and malformed schemes.
 */
export function sanitizeHttpUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  // Block control chars / whitespace injection
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isTrustedOfflineUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && TRUSTED_OFFLINE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export function sanitizeArabicFont(raw?: string | null): string {
  if (typeof raw === 'string' && SAFE_ARABIC_FONTS.has(raw)) {
    return raw;
  }
  return 'Scheherazade New';
}

export function clampFontSize(raw: number | string | null | undefined): number {
  const num = typeof raw === 'number' ? raw : parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(num)) return 28;
  return Math.min(48, Math.max(18, Math.round(num)));
}

export function clampHijriAdj(raw: number | string | null | undefined, fallback = 0): number {
  const num = typeof raw === 'number' ? raw : parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(3, Math.max(-3, Math.trunc(num)));
}

export function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function isValidGithubRepoSlug(repo: string): boolean {
  return REPO_PATTERN.test(repo.trim()) && !repo.includes('..');
}

export function sanitizeIdList(raw: unknown, maxItems: number): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!ID_PATTERN.test(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizeSurahFavourites(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const item of raw) {
    if (typeof item !== 'number' || !Number.isInteger(item)) continue;
    if (item < 0 || item > 113 || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= 114) break;
  }
  return out;
}

/**
 * Safely parses JSON while stripping prototype-pollution keys.
 */
export function safeJsonParse<T = unknown>(raw: string): T | null {
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return undefined;
      }
      return value;
    });
    return parsed as T;
  } catch {
    return null;
  }
}

export function sanitizeLiveConfig(raw: unknown): LiveConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  const out: LiveConfig = {};

  if (typeof obj.updated === 'string') {
    out.updated = sanitizeText(obj.updated, 64);
  }

  if (typeof obj.skin === 'string' && SAFE_SKINS.has(obj.skin as SkinId)) {
    out.skin = obj.skin;
  }

  if (obj.announce && typeof obj.announce === 'object' && !Array.isArray(obj.announce)) {
    const a = obj.announce as Record<string, unknown>;
    const safeLink = sanitizeHttpUrl(typeof a.link === 'string' ? a.link : '');
    out.announce = {
      on: Boolean(a.on),
      ur: sanitizeText(a.ur, 300),
      en: sanitizeText(a.en, 300),
      link: safeLink || '',
    };
  }

  if (obj.controls && typeof obj.controls === 'object' && !Array.isArray(obj.controls)) {
    const c = obj.controls as Record<string, unknown>;
    const cleanControls: AppAdminControls = {
      maintenanceMode: Boolean(c.maintenanceMode),
      maintenanceUr: sanitizeText(c.maintenanceUr, 500),
      maintenanceEn: sanitizeText(c.maintenanceEn, 500),
      forceDefaultSkin: Boolean(c.forceDefaultSkin),
      defaultLang: c.defaultLang === 'ur' || c.defaultLang === 'en' ? c.defaultLang : '',
      hijriOffset: clampHijriAdj(c.hijriOffset as number | string | undefined, 0),
      hidePrayer: Boolean(c.hidePrayer),
      hideQuran: Boolean(c.hideQuran),
      hideHadith: Boolean(c.hideHadith),
      hideIbadaat: Boolean(c.hideIbadaat),
      hideDuas: Boolean(c.hideDuas),
      hideQibla: Boolean(c.hideQibla),
      hideKids: Boolean(c.hideKids),
      hideTools: Boolean(c.hideTools),
      hideRamadanBanner: Boolean(c.hideRamadanBanner),
    };
    out.controls = cleanControls;
  }

  if (obj.prayerOff && typeof obj.prayerOff === 'object' && !Array.isArray(obj.prayerOff)) {
    const p = obj.prayerOff as Record<string, unknown>;
    const cleanOff: Record<string, number> = {};
    for (const key of ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
      const n = Number(p[key]);
      if (Number.isFinite(n)) {
        cleanOff[key] = Math.min(120, Math.max(-120, Math.trunc(n)));
      }
    }
    out.prayerOff = cleanOff;
  }

  if (Array.isArray(obj.daily)) {
    const list: DailyHadith[] = [];
    for (const entry of obj.daily.slice(0, 60)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const ar = sanitizeText(e.ar, 2500);
      const ur = sanitizeText(e.ur, 2500);
      const s = sanitizeText(e.s, 180);
      if (ar || ur) {
        list.push({ ar, ur, s });
      }
    }
    out.daily = list;
  }

  if (obj.profile && typeof obj.profile === 'object' && !Array.isArray(obj.profile)) {
    const pr = obj.profile as Record<string, unknown>;
    out.profile = {
      name: sanitizeText(pr.name, 80) || undefined,
      role: sanitizeText(pr.role, 120) || undefined,
      about_ur: sanitizeText(pr.about_ur, 2000) || undefined,
      about_en: sanitizeText(pr.about_en, 2000) || undefined,
      yt: sanitizeHttpUrl(typeof pr.yt === 'string' ? pr.yt : '') || undefined,
      linktree: sanitizeHttpUrl(typeof pr.linktree === 'string' ? pr.linktree : '') || undefined,
    };
  }

  if (Array.isArray(obj.tiles)) {
    out.tiles = obj.tiles
      .slice(0, 24)
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
      .map((t) => ({
        id: sanitizeText(t.id, 64),
        hide: Boolean(t.hide),
      }))
      .filter((t) => Boolean(t.id));
  }

  if (Array.isArray(obj.pages)) {
    const pages: CustomPage[] = [];
    for (const p of obj.pages.slice(0, 20)) {
      if (!p || typeof p !== 'object') continue;
      const rec = p as Record<string, unknown>;
      const id = sanitizeText(rec.id, 64).replace(/[^a-zA-Z0-9_-]/g, '');
      if (!id) continue;
      const blocks = Array.isArray(rec.blocks)
        ? rec.blocks
            .slice(0, 60)
            .filter((bl): bl is Record<string, unknown> => Boolean(bl && typeof bl === 'object'))
            .map((bl) => ({
              t: sanitizeText(bl.t, 160) || undefined,
              ar: sanitizeText(bl.ar, 4000) || undefined,
              ur: sanitizeText(bl.ur, 4000) || undefined,
              src: sanitizeText(bl.src, 240) || undefined,
            }))
        : undefined;
      pages.push({
        id,
        icon: sanitizeText(rec.icon, 32) || 'hadith',
        ur: sanitizeText(rec.ur, 80),
        en: sanitizeText(rec.en, 80),
        blocks,
      });
    }
    out.pages = pages;
  }

  if (Array.isArray(obj.books)) {
    const books: CustomBook[] = [];
    for (const b of obj.books.slice(0, 20)) {
      if (!b || typeof b !== 'object') continue;
      const rec = b as Record<string, unknown>;
      const id = sanitizeText(rec.id, 64).replace(/[^a-zA-Z0-9_-]/g, '');
      if (!id) continue;
      const chapters = Array.isArray(rec.chapters)
        ? rec.chapters
            .slice(0, 80)
            .filter((ch): ch is Record<string, unknown> => Boolean(ch && typeof ch === 'object'))
            .map((ch, idx) => ({
              id: Number.isInteger(Number(ch.id)) ? Number(ch.id) : idx + 1,
              ur: sanitizeText(ch.ur, 120) || undefined,
              en: sanitizeText(ch.en, 120) || undefined,
            }))
        : undefined;
      const hadith = Array.isArray(rec.hadith)
        ? rec.hadith
            .slice(0, 200)
            .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
            .map((it, idx) => ({
              n: Number.isFinite(Number(it.n)) ? Number(it.n) : idx + 1,
              c: Number.isFinite(Number(it.c)) ? Number(it.c) : 1,
              ar: sanitizeText(it.ar, 3000) || undefined,
              ur: sanitizeText(it.ur, 3000) || undefined,
              en: sanitizeText(it.en, 3000) || undefined,
              ref: sanitizeText(it.ref, 180) || undefined,
              grade: sanitizeText(it.grade, 80) || undefined,
            }))
        : undefined;
      books.push({
        id,
        ur: sanitizeText(rec.ur, 80),
        en: sanitizeText(rec.en, 80),
        ar: sanitizeText(rec.ar, 80) || undefined,
        color: /^#[0-9a-fA-F]{3,8}$/.test(String(rec.color || ''))
          ? String(rec.color)
          : undefined,
        chapters,
        hadith,
      });
    }
    out.books = books;
  }

  if (Array.isArray(obj.duas)) {
    out.duas = obj.duas
      .slice(0, 120)
      .filter((d): d is Record<string, unknown> => Boolean(d && typeof d === 'object'))
      .map((d) => ({
        cat: Number.isFinite(Number(d.cat)) ? Math.max(0, Math.trunc(Number(d.cat))) : 0,
        t: sanitizeText(d.t, 160) || undefined,
        ar: sanitizeText(d.ar, 2500) || undefined,
        ur: sanitizeText(d.ur, 2500) || undefined,
        src: sanitizeText(d.src, 180) || undefined,
      }));
  }

  if (Array.isArray(obj.duaCats)) {
    out.duaCats = obj.duaCats
      .slice(0, 24)
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
      .map((c) => ({
        ur: sanitizeText(c.ur, 80) || undefined,
        en: sanitizeText(c.en, 80) || undefined,
        icon: sanitizeText(c.icon, 32) || undefined,
      }));
  }

  return out;
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export function buildFirestoreAppConfigPayload(raw: LiveConfig, ownerUid: string) {
  const clean = sanitizeLiveConfig(raw);
  const nowIso = new Date().toISOString();
  const prayerKeys = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;
  const prayerOff: Record<string, number> = {};
  for (const key of prayerKeys) {
    const val = clean.prayerOff?.[key];
    prayerOff[key] = typeof val === 'number' && Number.isFinite(val) ? Math.trunc(val) : 0;
  }

  return stripUndefinedDeep({
    id: 'global',
    updatedByUid: sanitizeText(ownerUid, 128),
    updated: clean.updated || nowIso,
    skin: clean.skin && SAFE_SKINS.has(clean.skin as SkinId) ? clean.skin : '',
    announce: {
      on: Boolean(clean.announce?.on),
      ur: clean.announce?.ur || '',
      en: clean.announce?.en || '',
      link: clean.announce?.link || '',
    },
    controls: {
      maintenanceMode: Boolean(clean.controls?.maintenanceMode),
      maintenanceUr: clean.controls?.maintenanceUr || '',
      maintenanceEn: clean.controls?.maintenanceEn || '',
      forceDefaultSkin: Boolean(clean.controls?.forceDefaultSkin),
      defaultLang: clean.controls?.defaultLang || '',
      hijriOffset: clampHijriAdj(clean.controls?.hijriOffset, 0),
      hidePrayer: Boolean(clean.controls?.hidePrayer),
      hideQuran: Boolean(clean.controls?.hideQuran),
      hideHadith: Boolean(clean.controls?.hideHadith),
      hideIbadaat: Boolean(clean.controls?.hideIbadaat),
      hideDuas: Boolean(clean.controls?.hideDuas),
      hideQibla: Boolean(clean.controls?.hideQibla),
      hideKids: Boolean(clean.controls?.hideKids),
      hideTools: Boolean(clean.controls?.hideTools),
      hideRamadanBanner: Boolean(clean.controls?.hideRamadanBanner),
    },
    prayerOff,
    profile: {
      name: clean.profile?.name || '',
      role: clean.profile?.role || '',
      yt: clean.profile?.yt || '',
      linktree: clean.profile?.linktree || '',
      about_ur: clean.profile?.about_ur || '',
      about_en: clean.profile?.about_en || '',
    },
    daily: clean.daily || [],
    pages: clean.pages || [],
    books: clean.books || [],
    duas: clean.duas || [],
    duaCats: clean.duaCats || [],
    tiles: clean.tiles || [],
  });
}

export function generateRandomSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(Math.max(8, Math.min(32, byteLength)));
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashAdminPassword(password: string, saltHex: string): Promise<string> {
  const input = new TextEncoder().encode(`${saltHex}:${password}`);
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    const digest = await crypto.subtle.digest('SHA-256', input);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Secure WebCrypto SHA-256 is required to verify Admin password.');
}

export function summarizeConfigDiff(
  prev: LiveConfig,
  next: LiveConfig
): { changedSections: string[]; summary: string } {
  const cleanPrev = sanitizeLiveConfig(prev);
  const cleanNext = sanitizeLiveConfig(next);
  const changedSections: string[] = [];
  const details: string[] = [];

  const prevSkin = cleanPrev.skin || '';
  const nextSkin = cleanNext.skin || '';
  if (prevSkin !== nextSkin) {
    changedSections.push('skin');
    details.push(`Skin: ${prevSkin || 'emerald'} -> ${nextSkin || 'emerald'}`);
  }

  const pc = cleanPrev.controls || {};
  const nc = cleanNext.controls || {};
  const controlDiffs: string[] = [];
  const boolKeys: [keyof AppAdminControls, string][] = [
    ['maintenanceMode', 'Maintenance'],
    ['forceDefaultSkin', 'ForceSkin'],
    ['hidePrayer', 'HidePrayer'],
    ['hideQuran', 'HideQuran'],
    ['hideHadith', 'HideHadith'],
    ['hideIbadaat', 'HideIbadaat'],
    ['hideDuas', 'HideDuas'],
    ['hideQibla', 'HideQibla'],
    ['hideTools', 'HideTools'],
    ['hideKids', 'HideKids'],
    ['hideRamadanBanner', 'HideRamadanBanner'],
  ];
  for (const [k, label] of boolKeys) {
    if (Boolean(pc[k]) !== Boolean(nc[k])) {
      controlDiffs.push(`${label}:${Boolean(nc[k]) ? 'ON' : 'OFF'}`);
    }
  }
  if ((pc.defaultLang || '') !== (nc.defaultLang || '')) {
    controlDiffs.push(`DefaultLang:${nc.defaultLang || 'auto'}`);
  }
  if ((pc.hijriOffset ?? 0) !== (nc.hijriOffset ?? 0)) {
    controlDiffs.push(`HijriOffset:${nc.hijriOffset ?? 0}`);
  }
  if (
    (pc.maintenanceUr || '') !== (nc.maintenanceUr || '') ||
    (pc.maintenanceEn || '') !== (nc.maintenanceEn || '')
  ) {
    controlDiffs.push('MaintenanceNoticeUpdated');
  }
  if (controlDiffs.length > 0) {
    changedSections.push('controls');
    details.push(`Controls (${controlDiffs.slice(0, 6).join(', ')})`);
  }

  if (JSON.stringify(cleanPrev.announce || {}) !== JSON.stringify(cleanNext.announce || {})) {
    changedSections.push('announce');
    details.push(
      `Announce (${cleanNext.announce?.on ? 'Enabled' : 'Disabled'})`
    );
  }

  if (JSON.stringify(cleanPrev.prayerOff || {}) !== JSON.stringify(cleanNext.prayerOff || {})) {
    changedSections.push('prayerOff');
    details.push('Prayer offsets updated');
  }

  if (JSON.stringify(cleanPrev.daily || []) !== JSON.stringify(cleanNext.daily || [])) {
    changedSections.push('daily');
    details.push(`Daily Hadiths (${(cleanNext.daily || []).length} items)`);
  }

  if (JSON.stringify(cleanPrev.pages || []) !== JSON.stringify(cleanNext.pages || [])) {
    changedSections.push('pages');
    details.push(`Custom Pages (${(cleanNext.pages || []).length})`);
  }

  if (
    JSON.stringify(cleanPrev.duas || []) !== JSON.stringify(cleanNext.duas || []) ||
    JSON.stringify(cleanPrev.duaCats || []) !== JSON.stringify(cleanNext.duaCats || [])
  ) {
    changedSections.push('duas');
    details.push(`Duas (${(cleanNext.duas || []).length})`);
  }

  if (JSON.stringify(cleanPrev.books || []) !== JSON.stringify(cleanNext.books || [])) {
    changedSections.push('books');
    details.push(`Books (${(cleanNext.books || []).length})`);
  }

  if (JSON.stringify(cleanPrev.profile || {}) !== JSON.stringify(cleanNext.profile || {})) {
    changedSections.push('profile');
    details.push('Developer profile updated');
  }

  if (changedSections.length === 0) {
    changedSections.push('sync');
    details.push('Re-published live configuration snapshot');
  }

  return {
    changedSections: changedSections.slice(0, 16),
    summary: sanitizeText(details.join(' · '), 500) || 'Published live configuration update',
  };
}
