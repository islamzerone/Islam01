export type Lang = 'ur' | 'en';
export type ThemeMode = 'light' | 'dark';
export type SkinId = 'emerald' | 'sapphire' | 'midnight' | 'amethyst';
export type UxStyle = 'spatial';
export type AppExperienceMode = 'standard' | 'kids';

export type TabId =
  | 'home'
  | 'namaz'
  | 'ytc'
  | 'cpage'
  | 'qlist'
  | 'quran'
  | 'hbooks'
  | 'hadith'
  | 'ib'
  | 'guide'
  | 'mens'
  | 'womans'
  | 'more'
  | 'cal'
  | 'events'
  | 'qibla'
  | 'tasbeeh'
  | 'zakat'
  | 'profile'
  | 'about'
  | 'admin'
  | 'auth';

export interface HijriDate {
  d: number;
  m: number;
  y: number;
}

export interface SurahData {
  ar: string[];
  ur: string[];
  nums?: number[];
  b: number;
  sn?: number;
}

export interface SurahOfflinePayload {
  'quran-uthmani': { ayahs: { n: number; t: string }[] }[];
  'ur.jalandhry': { ayahs: { n: number; t: string }[] }[];
}

export interface HadithItem {
  n: string | number;
  cid?: string | number;
  ar: string;
  ur: string;
  lt?: string;
  g: string;
  bk: string;
  sec: string;
  ref: string;
  url: string;
}

export interface DailyHadith {
  ar: string;
  ur: string;
  s: string;
}

export type DuaCategoryKey =
  | 'morning'
  | 'evening'
  | 'sleep'
  | 'health'
  | 'guidance'
  | 'forgiveness';

export interface DailyDuaItem {
  id: string;
  category: DuaCategoryKey;
  titleUr: string;
  titleEn: string;
  ar: string;
  ur: string;
  en: string;
  source: string;
  quranVerse?: { surah: number; ayah: number };
}

export type BookmarkType = 'quran' | 'hadith';

export interface BookmarkItem {
  id: string;
  uid: string;
  type: BookmarkType;
  title: string;
  arabic: string;
  translation: string;
  reference: string;
  surahNumber: number;
  ayahNumber: number;
  bookId: string;
  hadithNumber: string;
  savedAtMs: number;
}

export interface BookmarkQueueOp {
  key: string;
  op: 'upsert' | 'delete';
  uid: string;
  bookmarkId: string;
  bookmark?: BookmarkItem;
  queuedAt: number;
}

export interface GuideCardItem {
  title: string;
  ar: string;
  body: string;
}

export interface DuaCategory {
  ur: string;
  en: string;
  icon: string;
  indices: number[];
}

export interface CustomPageBlock {
  t?: string;
  ar?: string;
  ur?: string;
  src?: string;
}

export interface CustomPage {
  id: string;
  ur?: string;
  en?: string;
  icon?: string;
  blocks?: CustomPageBlock[];
}

export interface CustomBook {
  id: string;
  ur?: string;
  en?: string;
  ar?: string;
  color?: string;
  chapters?: { id: number; ur?: string; en?: string }[];
  hadith?: {
    n: number;
    c: number;
    ar?: string;
    ur?: string;
    en?: string;
    ref?: string;
    grade?: string;
  }[];
}

export interface AppAdminControls {
  maintenanceMode?: boolean;
  maintenanceUr?: string;
  maintenanceEn?: string;
  forceDefaultSkin?: boolean;
  defaultLang?: '' | 'ur' | 'en';
  hijriOffset?: number;
  hidePrayer?: boolean;
  hideQuran?: boolean;
  hideHadith?: boolean;
  hideIbadaat?: boolean;
  hideDuas?: boolean;
  hideQibla?: boolean;
  hideKids?: boolean;
  hideTools?: boolean;
  hideRamadanBanner?: boolean;
}

export type AdminAuditAction =
  | 'publish_config'
  | 'update_security_gate'
  | 'import_json'
  | 'reset_config';

export interface AdminAuditLogEntry {
  id: string;
  configId: 'global';
  actorUid: string;
  actorEmail: string;
  action: AdminAuditAction;
  changedSections: string[];
  summary: string;
  createdAtMs: number;
}

export interface AdminSecurityGateDoc {
  id: 'adminGate';
  ownerUid: string;
  enabled: boolean;
  salt: string;
  passwordHash: string;
  hint: string;
  updatedAtMs: number;
}

export interface LiveConfig {
  updated?: string;
  announce?: {
    on?: boolean;
    ur?: string;
    en?: string;
    link?: string;
  };
  controls?: AppAdminControls;
  prayerOff?: Record<string, number>;
  skin?: string;
  books?: CustomBook[];
  pages?: CustomPage[];
  duas?: {
    cat: number;
    t?: string;
    ar?: string;
    ur?: string;
    src?: string;
  }[];
  duaCats?: { ur?: string; en?: string; icon?: string }[];
  daily?: DailyHadith[];
  tiles?: { id: string; hide?: boolean }[];
  profile?: {
    name?: string;
    role?: string;
    yt?: string;
    linktree?: string;
    about_ur?: string;
    about_en?: string;
  };
}
