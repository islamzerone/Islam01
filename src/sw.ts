import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { RangeRequestsPlugin } from 'workbox-range-requests';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';

interface PrecacheEntry {
  url: string;
  revision: string | null;
}

interface SwWindowClient {
  id: string;
  postMessage(message: unknown, transfer?: Transferable[]): void;
}

interface SwExtendableEvent extends Event {
  waitUntil(f: Promise<unknown>): void;
}

interface SwSyncEvent extends SwExtendableEvent {
  tag: string;
}

interface SwMessageEvent extends SwExtendableEvent {
  data: unknown;
  ports: readonly MessagePort[];
}

interface SwScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  skipWaiting(): Promise<void>;
  clients: {
    matchAll(options?: { type?: string; includeUncontrolled?: boolean }): Promise<SwWindowClient[]>;
  };
  registration: {
    sync?: {
      register(tag: string): Promise<void>;
    };
  };
  addEventListener(type: 'install', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'message', listener: (event: SwMessageEvent) => void): void;
  addEventListener(type: 'sync', listener: (event: SwSyncEvent) => void): void;
}

declare global {
  interface Window {
    __WB_MANIFEST?: Array<PrecacheEntry | string>;
  }
}

const sw = self as unknown as SwScope;

const QURAN_API_CACHE = 'islam01-quran-api-cache';
const HADITH_API_CACHE = 'islam01-hadith-api-cache';
const QURAN_AUDIO_CACHE = 'islam01-quran-audio-cache';

const TRUSTED_OFFLINE_HOSTS = new Set([
  'api.alquran.cloud',
  'api.quran.com',
  'raw.githubusercontent.com',
  'cdn.jsdelivr.net',
  'cdn.islamic.network',
  'everyayah.com',
]);

function isTrustedHttpsCacheUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && TRUSTED_OFFLINE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

// Precache Vite build assets and clean old caches
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);
clientsClaim();

sw.addEventListener('install', (event) => {
  event.waitUntil(sw.skipWaiting());
});

// Offline-resilient SPA navigation fallback to precached index.html
registerRoute(
  ({ request, url }) =>
    request.mode === 'navigate' &&
    !url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/__/'),
  async (context) => {
    try {
      const res = await new NetworkFirst({
        cacheName: 'islam01-pages-cache',
        networkTimeoutSeconds: 4,
        plugins: [new CacheableResponsePlugin({ statuses: [200] })],
      }).handle(context);
      if (res) return res;
    } catch {
      // Serve precached app shell below
    }
    const fallback =
      (await matchPrecache('index.html')) ||
      (await matchPrecache('/index.html')) ||
      (await caches.match('/index.html')) ||
      (await caches.match('/'));
    if (fallback) return fallback;
    return Response.error();
  }
);

// Runtime caching for Google Fonts
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

// Dedicated high-capacity StaleWhileRevalidate caches for Quran Surahs & Hadith Collections
registerRoute(
  ({ url }) => url.hostname === 'api.alquran.cloud' || url.hostname === 'api.quran.com',
  new StaleWhileRevalidate({
    cacheName: QURAN_API_CACHE,
    plugins: [
      new ExpirationPlugin({ maxEntries: 1200, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

registerRoute(
  ({ url }) =>
    url.hostname === 'raw.githubusercontent.com' || url.hostname === 'cdn.jsdelivr.net',
  new StaleWhileRevalidate({
    cacheName: HADITH_API_CACHE,
    plugins: [
      new ExpirationPlugin({ maxEntries: 2500, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

// Dedicated CacheFirst + RangeRequests route for pre-cached Quran reciter & translation audio
registerRoute(
  ({ request, url }) =>
    request.destination === 'audio' ||
    url.hostname === 'cdn.islamic.network' ||
    url.hostname === 'everyayah.com' ||
    /\.(mp3|m4a|ogg|aac|opus)(\?.*)?$/i.test(url.pathname),
  new CacheFirst({
    cacheName: QURAN_AUDIO_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new RangeRequestsPlugin(),
      new ExpirationPlugin({
        maxEntries: 3500,
        maxAgeSeconds: 60 * 60 * 24 * 365,
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// ---------------------------------------------------------------------------
// Service Worker IndexedDB Offline Bookmark Queue & Background Sync
// ---------------------------------------------------------------------------

const QUEUE_DB_NAME = 'islam01-bookmark-queue';
const QUEUE_DB_VERSION = 1;
const QUEUE_STORE = 'queue';
const BOOKMARKS_STORE = 'bookmarks';
const SYNC_TAG = 'islam01-bookmark-sync';

interface QueuedOpRecord {
  key: string;
  op: 'upsert' | 'delete';
  uid: string;
  bookmarkId: string;
  bookmark?: unknown;
  queuedAt: number;
}

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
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
}

async function getAllQueueOps(): Promise<QueuedOpRecord[]> {
  const db = await openQueueDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readonly');
    const req = tx.objectStore(QUEUE_STORE).getAll();
    tx.oncomplete = () => resolve((req.result as QueuedOpRecord[]) || []);
    tx.onerror = () => reject(tx.error);
  });
}

async function putQueueOp(op: QueuedOpRecord): Promise<void> {
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    tx.objectStore(QUEUE_STORE).put(op);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteQueueOp(key: string): Promise<void> {
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    tx.objectStore(QUEUE_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function broadcastToClients(message: unknown): Promise<void> {
  const windowClients = await sw.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  });
  for (const client of windowClients) {
    client.postMessage(message);
  }
}

async function broadcastQueueState(): Promise<QueuedOpRecord[]> {
  const ops = await getAllQueueOps().catch(() => []);
  await broadcastToClients({ type: 'BOOKMARK_QUEUE_UPDATED', ops });
  return ops;
}

async function preCacheContentUrls(
  category: 'quran' | 'hadith' | 'audio',
  urls: string[]
): Promise<{ cached: number; total: number }> {
  const cacheName =
    category === 'quran'
      ? QURAN_API_CACHE
      : category === 'audio'
        ? QURAN_AUDIO_CACHE
        : HADITH_API_CACHE;
  const cache = await caches.open(cacheName);
  let cached = 0;

  for (let i = 0; i < urls.length; i += 4) {
    const batch = urls.slice(i, i + 4);
    await Promise.allSettled(
      batch.map(async (url) => {
        const existing = await cache.match(url);
        if (existing) {
          cached++;
          return;
        }
        try {
          const res = await fetch(url);
          if (res.ok) {
            await cache.put(url, res.clone());
            cached++;
            return;
          }
        } catch {
          // Retry opaque no-cors fetch for audio CDNs without CORS headers
        }
        if (category === 'audio') {
          const opaqueRes = await fetch(url, { mode: 'no-cors' });
          if (opaqueRes.type === 'opaque' || opaqueRes.ok) {
            await cache.put(url, opaqueRes.clone());
            cached++;
          }
        }
      })
    );
  }

  return { cached, total: urls.length };
}

sw.addEventListener('message', (event) => {
  const data = event.data as
    | {
        type?: string;
        payload?: QueuedOpRecord;
        key?: string;
        uid?: string;
        category?: 'quran' | 'hadith' | 'audio';
        urls?: string[];
      }
    | undefined;
  if (!data?.type) return;

  if (data.type === 'SKIP_WAITING') {
    event.waitUntil(sw.skipWaiting());
    return;
  }

  if (data.type === 'CACHE_CONTENT_URLS' && Array.isArray(data.urls)) {
    const category =
      data.category === 'quran'
        ? 'quran'
        : data.category === 'audio'
          ? 'audio'
          : 'hadith';
    const urls = data.urls.filter(isTrustedHttpsCacheUrl).slice(0, 600);
    event.waitUntil(
      (async () => {
        const result = await preCacheContentUrls(category, urls);
        await broadcastToClients({ type: 'OFFLINE_CONTENT_UPDATED', category, ...result });
        event.ports[0]?.postMessage({ ok: true, ...result });
      })()
    );
    return;
  }

  if (data.type === 'GET_OFFLINE_CACHE_STATS') {
    event.waitUntil(
      (async () => {
        const [qCache, hCache, aCache] = await Promise.all([
          caches.open(QURAN_API_CACHE),
          caches.open(HADITH_API_CACHE),
          caches.open(QURAN_AUDIO_CACHE),
        ]);
        const [qKeys, hKeys, aKeys] = await Promise.all([
          qCache.keys(),
          hCache.keys(),
          aCache.keys(),
        ]);
        event.ports[0]?.postMessage({
          quranEntries: qKeys.length,
          hadithEntries: hKeys.length,
          audioEntries: aKeys.length,
        });
      })()
    );
    return;
  }

  if (data.type === 'ENQUEUE_BOOKMARK_OP' && data.payload) {
    const op = data.payload;
    if (
      typeof op.key !== 'string' ||
      op.key.length > 260 ||
      typeof op.uid !== 'string' ||
      op.uid.length > 128 ||
      typeof op.bookmarkId !== 'string' ||
      op.bookmarkId.length > 128 ||
      (op.op !== 'upsert' && op.op !== 'delete')
    ) {
      return;
    }
    event.waitUntil(
      (async () => {
        await putQueueOp(op);
        if (sw.registration.sync) {
          try {
            await sw.registration.sync.register(SYNC_TAG);
          } catch {
            // Background Sync API unavailable in this browser; online listener handles flush
          }
        }
        const ops = await broadcastQueueState();
        event.ports[0]?.postMessage({ ok: true, ops });
      })()
    );
    return;
  }

  if (data.type === 'DEQUEUE_BOOKMARK_OP' && data.key) {
    const key = data.key;
    event.waitUntil(
      (async () => {
        await deleteQueueOp(key);
        const ops = await broadcastQueueState();
        event.ports[0]?.postMessage({ ok: true, ops });
      })()
    );
    return;
  }

  if (data.type === 'GET_BOOKMARK_QUEUE') {
    const uid = data.uid;
    event.waitUntil(
      (async () => {
        const all = await getAllQueueOps().catch(() => []);
        const filtered = uid ? all.filter((item) => item.uid === uid) : all;
        event.ports[0]?.postMessage({ ops: filtered });
      })()
    );
    return;
  }

  if (data.type === 'REQUEST_FLUSH_BOOKMARK_QUEUE') {
    event.waitUntil(broadcastToClients({ type: 'FLUSH_BOOKMARK_QUEUE' }));
  }
});

sw.addEventListener('sync', (event) => {
  if (event.tag !== SYNC_TAG) return;
  event.waitUntil(
    (async () => {
      const ops = await getAllQueueOps().catch(() => []);
      if (ops.length > 0) {
        await broadcastToClients({ type: 'FLUSH_BOOKMARK_QUEUE' });
      }
    })()
  );
});
