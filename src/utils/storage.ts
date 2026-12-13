export function getStore(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setStore(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearStore(): void {
  try {
    localStorage.clear();
  } catch {
    // Ignore
  }
}

const DB_NAME = 'islam01';
const STORE_NAME = 'kv';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function runTx<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const req = fn(tx.objectStore(STORE_NAME));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const IDB = {
  get: <T = unknown>(key: string): Promise<T | undefined> =>
    runTx<T>('readonly', (s) => s.get(key)).catch(() => undefined),
  set: (key: string, value: unknown): Promise<IDBValidKey> =>
    runTx('readwrite', (s) => s.put(value, key)),
  del: (key: string): Promise<void> =>
    runTx('readwrite', (s) => s.delete(key)).catch(() => undefined),
  keys: (): Promise<IDBValidKey[]> =>
    runTx('readonly', (s) => s.getAllKeys()).catch(() => []),
};
