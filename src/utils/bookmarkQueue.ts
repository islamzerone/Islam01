import type { BookmarkItem, BookmarkQueueOp } from '../types/islam01';

const QUEUE_DB_NAME = 'islam01-bookmark-queue';
const QUEUE_DB_VERSION = 1;
const QUEUE_STORE = 'queue';
const BOOKMARKS_STORE = 'bookmarks';

interface StoredBookmarkRecord {
  key: string;
  uid: string;
  bookmark: BookmarkItem;
}

function sanitizeIdPart(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

function shortHash(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash).toString(36);
}

export function makeQuranBookmarkId(surahNumber: number, ayahNumber: number): string {
  const s = Math.max(1, Math.min(114, Math.floor(surahNumber)));
  const a = Math.max(1, Math.min(300, Math.floor(ayahNumber)));
  return `quran_${s}_${a}`;
}

export function makeHadithBookmarkId(
  bookId: string,
  hadithNumber: string | number,
  fallbackSeed = ''
): string {
  const safeBook = sanitizeIdPart(bookId) || 'hadith';
  const safeNum = sanitizeIdPart(String(hadithNumber));
  const suffix = safeNum || `h_${shortHash(fallbackSeed || bookId)}`;
  return `hadith_${safeBook}_${suffix}`.slice(0, 128);
}

export function sanitizeBookmarkPayload(
  raw: Omit<BookmarkItem, 'uid' | 'savedAtMs'> & { savedAtMs?: number },
  uid: string
): BookmarkItem {
  const safeUid = sanitizeIdPart(uid) || 'guest';
  const safeId = sanitizeIdPart(raw.id).slice(0, 128) || `bm_${shortHash(raw.arabic)}`;
  const surahNumber =
    raw.type === 'quran'
      ? Math.max(1, Math.min(114, Math.floor(Number(raw.surahNumber) || 1)))
      : 0;
  const ayahNumber =
    raw.type === 'quran'
      ? Math.max(1, Math.min(300, Math.floor(Number(raw.ayahNumber) || 1)))
      : 0;

  return {
    id: safeId,
    uid: safeUid,
    type: raw.type === 'hadith' ? 'hadith' : 'quran',
    title: (raw.title || 'Bookmark').trim().slice(0, 160) || 'Bookmark',
    arabic: (raw.arabic || '...').trim().slice(0, 4000) || '...',
    translation: (raw.translation || '').trim().slice(0, 4000),
    reference: (raw.reference || raw.title || 'Islam01').trim().slice(0, 240) || 'Islam01',
    surahNumber,
    ayahNumber,
    bookId: (raw.bookId || '').trim().slice(0, 80),
    hadithNumber: String(raw.hadithNumber ?? '').trim().slice(0, 32),
    savedAtMs: raw.savedAtMs ?? Date.now(),
  };
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openQueueDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(QUEUE_DB_NAME, QUEUE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(BOOKMARKS_STORE)) {
        db.createObjectStore(BOOKMARKS_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function getLocalBookmarksForScope(scopeUid: string): Promise<BookmarkItem[]> {
  try {
    const db = await openQueueDb();
    const records = await new Promise<StoredBookmarkRecord[]>((resolve, reject) => {
      const tx = db.transaction(BOOKMARKS_STORE, 'readonly');
      const req = tx.objectStore(BOOKMARKS_STORE).getAll();
      tx.oncomplete = () => resolve((req.result as StoredBookmarkRecord[]) || []);
      tx.onerror = () => reject(tx.error);
    });
    return records
      .filter((r) => r.uid === scopeUid)
      .map((r) => r.bookmark)
      .sort((a, b) => b.savedAtMs - a.savedAtMs);
  } catch {
    return [];
  }
}

export async function putLocalBookmark(scopeUid: string, bookmark: BookmarkItem): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BOOKMARKS_STORE, 'readwrite');
      tx.objectStore(BOOKMARKS_STORE).put({
        key: `${scopeUid}:${bookmark.id}`,
        uid: scopeUid,
        bookmark,
      } satisfies StoredBookmarkRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage failures
  }
}

export async function deleteLocalBookmark(scopeUid: string, bookmarkId: string): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BOOKMARKS_STORE, 'readwrite');
      tx.objectStore(BOOKMARKS_STORE).delete(`${scopeUid}:${bookmarkId}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function replaceLocalBookmarksForScope(
  scopeUid: string,
  items: BookmarkItem[]
): Promise<void> {
  try {
    const db = await openQueueDb();
    const existing = await new Promise<StoredBookmarkRecord[]>((resolve, reject) => {
      const tx = db.transaction(BOOKMARKS_STORE, 'readonly');
      const req = tx.objectStore(BOOKMARKS_STORE).getAll();
      tx.oncomplete = () => resolve((req.result as StoredBookmarkRecord[]) || []);
      tx.onerror = () => reject(tx.error);
    });

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BOOKMARKS_STORE, 'readwrite');
      const store = tx.objectStore(BOOKMARKS_STORE);
      for (const rec of existing) {
        if (rec.uid === scopeUid) store.delete(rec.key);
      }
      for (const bm of items) {
        store.put({
          key: `${scopeUid}:${bm.id}`,
          uid: scopeUid,
          bookmark: bm,
        } satisfies StoredBookmarkRecord);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function getQueuedOpsForUser(uid: string): Promise<BookmarkQueueOp[]> {
  try {
    const db = await openQueueDb();
    const all = await new Promise<BookmarkQueueOp[]>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const req = tx.objectStore(QUEUE_STORE).getAll();
      tx.oncomplete = () => resolve((req.result as BookmarkQueueOp[]) || []);
      tx.onerror = () => reject(tx.error);
    });
    return all
      .filter((op) => op.uid === uid)
      .sort((a, b) => a.queuedAt - b.queuedAt);
  } catch {
    return [];
  }
}

async function getActiveServiceWorker(): Promise<ServiceWorker | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  if (navigator.serviceWorker.controller) return navigator.serviceWorker.controller;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    return reg?.active || reg?.waiting || reg?.installing || null;
  } catch {
    return null;
  }
}

function sendSwMessageWithAck<T>(sw: ServiceWorker, message: unknown): Promise<T | null> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 1200);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      resolve(event.data as T);
    };
    try {
      sw.postMessage(message, [channel.port2]);
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
}

export async function enqueueBookmarkOp(op: BookmarkQueueOp): Promise<void> {
  // Always persist in shared IndexedDB first so no action is lost even before SW claims control
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      tx.objectStore(QUEUE_STORE).put(op);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }

  // Hand off to Service Worker so Background Sync registration & client broadcast run in SW
  const sw = await getActiveServiceWorker();
  if (sw) {
    await sendSwMessageWithAck(sw, { type: 'ENQUEUE_BOOKMARK_OP', payload: op });
  }
}

export async function dequeueBookmarkOp(key: string): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      tx.objectStore(QUEUE_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }

  const sw = await getActiveServiceWorker();
  if (sw) {
    await sendSwMessageWithAck(sw, { type: 'DEQUEUE_BOOKMARK_OP', key });
  }
}
