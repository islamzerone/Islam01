import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { AppExperienceMode, BookmarkItem, BookmarkQueueOp, Lang } from '../types/islam01';
import {
  deleteLocalBookmark,
  dequeueBookmarkOp,
  enqueueBookmarkOp,
  getLocalBookmarksForScope,
  getQueuedOpsForUser,
  putLocalBookmark,
  replaceLocalBookmarksForScope,
  sanitizeBookmarkPayload,
} from '../utils/bookmarkQueue';

export type BookmarkDraft = Omit<BookmarkItem, 'uid' | 'savedAtMs'>;

function isNetworkLikeError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    (typeof navigator !== 'undefined' && !navigator.onLine) ||
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('failed to get document because the client is offline')
  );
}

export function useBookmarks(options: {
  authReady: boolean;
  user: User | null;
  lang: Lang;
  appMode: AppExperienceMode;
  favourites: number[];
  favoriteDuaIds: string[];
  qaidaCompletedLessons: string[];
  onToast: (msg: string) => void;
}) {
  const {
    authReady,
    user,
    lang,
    appMode,
    favourites,
    favoriteDuaIds,
    qaidaCompletedLessons,
    onToast,
  } = options;

  const canUseCloud = Boolean(user && user.emailVerified);
  const scopeUid = user ? user.uid : 'guest';

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [pendingOps, setPendingOps] = useState<BookmarkQueueOp[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);

  const flushingRef = useRef(false);
  const pendingOpsRef = useRef<BookmarkQueueOp[]>([]);
  pendingOpsRef.current = pendingOps;

  const refreshLocalAndQueue = useCallback(async () => {
    const [localList, queueList] = await Promise.all([
      getLocalBookmarksForScope(scopeUid),
      user ? getQueuedOpsForUser(user.uid) : Promise.resolve([]),
    ]);
    setBookmarks(localList);
    setPendingOps(queueList);
  }, [scopeUid, user]);

  useEffect(() => {
    void refreshLocalAndQueue();
  }, [refreshLocalAndQueue]);

  const ensureParentUserDoc = useCallback(
    async (fbUser: User) => {
      const userRef = doc(db, 'users', fbUser.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const cleanName =
          (fbUser.displayName || fbUser.email?.split('@')[0] || 'Muslim User')
            .trim()
            .slice(0, 80) || 'Muslim User';
        await setDoc(userRef, {
          uid: fbUser.uid,
          displayName: cleanName,
          preferredLang: lang,
          appMode,
          favourites: favourites.slice(0, 114),
          favoriteDuaIds: favoriteDuaIds.slice(0, 60),
          qaidaCompletedLessons: qaidaCompletedLessons.slice(0, 30),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    },
    [appMode, favoriteDuaIds, favourites, lang, qaidaCompletedLessons]
  );

  const writeBookmarkToFirestore = useCallback(
    async (fbUser: User, item: BookmarkItem) => {
      const path = `users/${fbUser.uid}/bookmarks/${item.id}`;
      try {
        await ensureParentUserDoc(fbUser);
        const ref = doc(db, 'users', fbUser.uid, 'bookmarks', item.id);
        await setDoc(ref, {
          id: item.id,
          uid: fbUser.uid,
          type: item.type,
          title: item.title,
          arabic: item.arabic,
          translation: item.translation,
          reference: item.reference,
          surahNumber: item.surahNumber,
          ayahNumber: item.ayahNumber,
          bookId: item.bookId,
          hadithNumber: item.hadithNumber,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        if (isNetworkLikeError(err)) throw err;
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [ensureParentUserDoc]
  );

  const deleteBookmarkFromFirestore = useCallback(async (fbUser: User, bookmarkId: string) => {
    const path = `users/${fbUser.uid}/bookmarks/${bookmarkId}`;
    try {
      const ref = doc(db, 'users', fbUser.uid, 'bookmarks', bookmarkId);
      await deleteDoc(ref);
    } catch (err) {
      if (isNetworkLikeError(err)) throw err;
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }, []);

  const flushQueue = useCallback(
    async (silentIfEmpty = true) => {
      if (!user || !user.emailVerified || flushingRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      const ops = await getQueuedOpsForUser(user.uid);
      if (ops.length === 0) {
        setPendingOps([]);
        return;
      }

      flushingRef.current = true;
      setSyncingQueue(true);
      let syncedCount = 0;

      try {
        for (const op of ops) {
          if (typeof navigator !== 'undefined' && !navigator.onLine) break;
          try {
            if (op.op === 'upsert' && op.bookmark) {
              const sanitized = sanitizeBookmarkPayload(op.bookmark, user.uid);
              await writeBookmarkToFirestore(user, sanitized);
            } else if (op.op === 'delete') {
              await deleteBookmarkFromFirestore(user, op.bookmarkId);
            }
            await dequeueBookmarkOp(op.key);
            syncedCount++;
          } catch (err) {
            if (isNetworkLikeError(err)) {
              break;
            }
          }
        }
        const remaining = await getQueuedOpsForUser(user.uid);
        setPendingOps(remaining);
        if (syncedCount > 0 || !silentIfEmpty) {
          onToast(
            lang === 'ur'
              ? `${syncedCount} آف لائن بک مارکس کلاؤڈ پر محفوظ ہو گئے`
              : `Synced ${syncedCount} offline bookmark${syncedCount === 1 ? '' : 's'} to cloud`
          );
        }
      } finally {
        flushingRef.current = false;
        setSyncingQueue(false);
      }
    },
    [deleteBookmarkFromFirestore, lang, onToast, user, writeBookmarkToFirestore]
  );

  // Listen to Firestore bookmarks subcollection when signed in & verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const colPath = `users/${user.uid}/bookmarks`;
    const q = query(
      collection(db, 'users', user.uid, 'bookmarks'),
      where('uid', '==', user.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const cloudItems: BookmarkItem[] = snap.docs.map((d) => {
          const data = d.data();
          const updatedAtMs =
            typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : Date.now();
          return sanitizeBookmarkPayload(
            {
              id: String(data.id || d.id),
              type: data.type === 'hadith' ? 'hadith' : 'quran',
              title: String(data.title || ''),
              arabic: String(data.arabic || ''),
              translation: String(data.translation || ''),
              reference: String(data.reference || ''),
              surahNumber: Number(data.surahNumber) || 0,
              ayahNumber: Number(data.ayahNumber) || 0,
              bookId: String(data.bookId || ''),
              hadithNumber: String(data.hadithNumber || ''),
              savedAtMs: updatedAtMs,
            },
            user.uid
          );
        });

        // Overlay any un-synced local offline queue ops so offline saves stay visible
        const queued = pendingOpsRef.current;
        const map = new Map<string, BookmarkItem>();
        for (const item of cloudItems) {
          map.set(item.id, item);
        }
        for (const op of queued) {
          if (op.op === 'upsert' && op.bookmark) {
            map.set(op.bookmarkId, op.bookmark);
          } else if (op.op === 'delete') {
            map.delete(op.bookmarkId);
          }
        }
        const merged = Array.from(map.values()).sort((a, b) => b.savedAtMs - a.savedAtMs);
        setBookmarks(merged);
        void replaceLocalBookmarksForScope(user.uid, merged);
      },
      (err) => {
        if (!isNetworkLikeError(err)) {
          handleFirestoreError(err, OperationType.LIST, colPath);
        }
      }
    );

    return () => unsub();
  }, [authReady, user]);

  // Trigger automatic flush when coming online, receiving SW sync message, or signing in
  useEffect(() => {
    if (authReady && canUseCloud && navigator.onLine) {
      void flushQueue(true);
    }

    const handleOnline = () => {
      void flushQueue(true);
    };

    const handleSwMessage = (event: MessageEvent) => {
      const msg = event.data as { type?: string } | undefined;
      if (!msg?.type) return;
      if (msg.type === 'FLUSH_BOOKMARK_QUEUE') {
        void flushQueue(true);
      } else if (msg.type === 'BOOKMARK_QUEUE_UPDATED' && user) {
        void getQueuedOpsForUser(user.uid).then(setPendingOps);
      }
    };

    window.addEventListener('online', handleOnline);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [authReady, canUseCloud, flushQueue, user]);

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);
  const pendingIds = useMemo(() => new Set(pendingOps.map((op) => op.bookmarkId)), [pendingOps]);

  const isBookmarked = useCallback((id: string) => bookmarkedIds.has(id), [bookmarkedIds]);

  const toggleBookmark = useCallback(
    async (draft: BookmarkDraft) => {
      const item = sanitizeBookmarkPayload(draft, scopeUid);
      const exists = bookmarkedIds.has(item.id);
      const opKey = `${scopeUid}:${item.id}`;

      if (exists) {
        setBookmarks((prev) => prev.filter((b) => b.id !== item.id));
        await deleteLocalBookmark(scopeUid, item.id);

        if (user && canUseCloud) {
          const offlineNow = typeof navigator !== 'undefined' && !navigator.onLine;
          if (offlineNow) {
            const qOp: BookmarkQueueOp = {
              key: opKey,
              op: 'delete',
              uid: user.uid,
              bookmarkId: item.id,
              queuedAt: Date.now(),
            };
            await enqueueBookmarkOp(qOp);
            setPendingOps(await getQueuedOpsForUser(user.uid));
            onToast(
              lang === 'ur'
                ? 'آف لائن ہٹایا گیا — انٹرنیٹ آنے پر سنک ہو جائے گا'
                : 'Removed offline — will sync when online'
            );
            return;
          }
          try {
            await deleteBookmarkFromFirestore(user, item.id);
            await dequeueBookmarkOp(opKey);
            setPendingOps(await getQueuedOpsForUser(user.uid));
          } catch (err) {
            if (isNetworkLikeError(err)) {
              await enqueueBookmarkOp({
                key: opKey,
                op: 'delete',
                uid: user.uid,
                bookmarkId: item.id,
                queuedAt: Date.now(),
              });
              setPendingOps(await getQueuedOpsForUser(user.uid));
              onToast(
                lang === 'ur'
                  ? 'آف لائن قطار میں شامل — انٹرنیٹ بحال ہونے پر سنک ہو گا'
                  : 'Queued offline — will sync when connection restores'
              );
              return;
            }
          }
        }
        onToast(lang === 'ur' ? 'بک مارک ہٹا دیا گیا' : 'Bookmark removed');
        return;
      }

      // Add bookmark
      setBookmarks((prev) => [item, ...prev.filter((b) => b.id !== item.id)]);
      await putLocalBookmark(scopeUid, item);

      if (user && canUseCloud) {
        const offlineNow = typeof navigator !== 'undefined' && !navigator.onLine;
        if (offlineNow) {
          const qOp: BookmarkQueueOp = {
            key: opKey,
            op: 'upsert',
            uid: user.uid,
            bookmarkId: item.id,
            bookmark: item,
            queuedAt: Date.now(),
          };
          await enqueueBookmarkOp(qOp);
          setPendingOps(await getQueuedOpsForUser(user.uid));
          onToast(
            lang === 'ur'
              ? 'آف لائن محفوظ — انٹرنیٹ بحال ہونے پر خودکار سنک ہو گا'
              : 'Saved offline — queued to sync when online'
          );
          return;
        }
        try {
          await writeBookmarkToFirestore(user, item);
          await dequeueBookmarkOp(opKey);
          setPendingOps(await getQueuedOpsForUser(user.uid));
          onToast(lang === 'ur' ? 'کلاؤڈ میں بک مارک محفوظ ہو گیا' : 'Bookmarked & saved to cloud');
          return;
        } catch (err) {
          if (isNetworkLikeError(err)) {
            await enqueueBookmarkOp({
              key: opKey,
              op: 'upsert',
              uid: user.uid,
              bookmarkId: item.id,
              bookmark: item,
              queuedAt: Date.now(),
            });
            setPendingOps(await getQueuedOpsForUser(user.uid));
            onToast(
              lang === 'ur'
                ? 'آف لائن محفوظ — انٹرنیٹ بحال ہونے پر سنک ہو گا'
                : 'Saved offline — will sync automatically when online'
            );
            return;
          }
        }
      }

      onToast(
        user && !user.emailVerified
          ? lang === 'ur'
            ? 'ڈیوائس پر محفوظ — کلاؤڈ سنک کے لیے ای میل تصدیق کریں'
            : 'Saved locally — verify email to sync to cloud'
          : lang === 'ur'
            ? 'بک مارک محفوظ ہو گیا'
            : 'Bookmark saved'
      );
    },
    [
      bookmarkedIds,
      canUseCloud,
      deleteBookmarkFromFirestore,
      lang,
      onToast,
      scopeUid,
      user,
      writeBookmarkToFirestore,
    ]
  );

  return {
    bookmarks,
    pendingOpsCount: pendingOps.length,
    pendingIds,
    syncingQueue,
    isBookmarked,
    toggleBookmark,
    flushQueue,
  };
}
