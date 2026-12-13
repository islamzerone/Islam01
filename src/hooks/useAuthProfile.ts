import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type { AppExperienceMode, Lang } from '../types/islam01';
import { getStore, setStore } from '../utils/storage';
import { sanitizeIdList, sanitizeSurahFavourites, sanitizeText } from '../utils/security';

function isTransientFirestoreNetworkError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    (typeof navigator !== 'undefined' && !navigator.onLine) ||
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    msg.includes('client is offline')
  );
}

export interface CloudProfileSyncPayload {
  preferredLang: Lang;
  appMode: AppExperienceMode;
  favourites: number[];
  favoriteDuaIds: string[];
  learnedDuaIds: string[];
  qaidaCompletedLessons: string[];
}

export function useAuthProfile(options: {
  lang: Lang;
  favourites: number[];
  favoriteDuaIds: string[];
  learnedDuaIds?: string[];
  onApplyCloudState: (patch: Partial<CloudProfileSyncPayload>) => void;
}) {
  const { lang, favourites, favoriteDuaIds, onApplyCloudState } = options;
  const learnedDuaIds = options.learnedDuaIds ?? [];

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => getStore('guest_mode') === '1');
  const [entryChosen, setEntryChosen] = useState<boolean>(
    () => getStore('entry_chosen') === '1'
  );
  const [appMode, setAppModeState] = useState<AppExperienceMode>(() =>
    getStore('app_mode') === 'kids' ? 'kids' : 'standard'
  );
  const [qaidaCompletedLessons, setQaidaCompletedLessonsState] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(getStore('qaida_done') || '[]');
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [emailPasswordDisabledNotice, setEmailPasswordDisabledNotice] = useState(false);

  const setAppMode = useCallback((mode: AppExperienceMode) => {
    setAppModeState(mode);
    setStore('app_mode', mode);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        setIsGuest(false);
        setStore('guest_mode', '');
        setEntryChosen(true);
        setStore('entry_chosen', '1');
      }
    });
    return () => unsub();
  }, []);

  // Real-time Firestore profile sync when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);

    const ensureInitialDoc = async () => {
      try {
        const snap = await getDoc(ref);
        if (!snap.exists() && user.emailVerified) {
          const cleanName =
            sanitizeText(user.displayName || user.email?.split('@')[0] || 'Muslim User', 80) ||
            'Muslim User';
          await setDoc(ref, {
            uid: user.uid,
            displayName: cleanName,
            preferredLang: lang === 'en' ? 'en' : 'ur',
            appMode: appMode === 'kids' ? 'kids' : 'standard',
            favourites: sanitizeSurahFavourites(favourites),
            favoriteDuaIds: sanitizeIdList(favoriteDuaIds, 60),
            learnedDuaIds: sanitizeIdList(learnedDuaIds, 60),
            qaidaCompletedLessons: sanitizeIdList(qaidaCompletedLessons, 30),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        if (isTransientFirestoreNetworkError(err)) return;
        handleFirestoreError(err, OperationType.GET, path);
      }
    };

    void ensureInitialDoc();

    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const patch: Partial<CloudProfileSyncPayload> = {};
        if (data.preferredLang === 'ur' || data.preferredLang === 'en') {
          patch.preferredLang = data.preferredLang;
        }
        if (data.appMode === 'standard' || data.appMode === 'kids') {
          setAppModeState(data.appMode);
          setStore('app_mode', data.appMode);
          patch.appMode = data.appMode;
        }
        if (Array.isArray(data.favourites)) {
          patch.favourites = data.favourites.filter((x): x is number => typeof x === 'number');
        }
        if (Array.isArray(data.favoriteDuaIds)) {
          patch.favoriteDuaIds = data.favoriteDuaIds.filter(
            (x): x is string => typeof x === 'string'
          );
        }
        if (Array.isArray(data.learnedDuaIds)) {
          patch.learnedDuaIds = data.learnedDuaIds
            .filter((x): x is string => typeof x === 'string')
            .slice(0, 60);
        }
        if (Array.isArray(data.qaidaCompletedLessons)) {
          const clean = data.qaidaCompletedLessons
            .filter((x): x is string => typeof x === 'string')
            .slice(0, 30);
          setQaidaCompletedLessonsState(clean);
          setStore('qaida_done', JSON.stringify(clean));
          patch.qaidaCompletedLessons = clean;
        }
        onApplyCloudState(patch);
      },
      (err) => {
        if (isTransientFirestoreNetworkError(err)) return;
        handleFirestoreError(err, OperationType.GET, path);
      }
    );

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, user?.emailVerified]);

  const syncToFirestore = useCallback(
    async (partial: Partial<CloudProfileSyncPayload> & { displayName?: string }) => {
      if (!user || !user.emailVerified) return;
      const path = `users/${user.uid}`;
      const ref = doc(db, 'users', user.uid);
      const nextPayload = {
        displayName:
          sanitizeText(
            partial.displayName ?? user.displayName ?? user.email?.split('@')[0] ?? 'Muslim User',
            80
          ) || 'Muslim User',
        preferredLang: (partial.preferredLang ?? lang) === 'en' ? 'en' : 'ur',
        appMode: (partial.appMode ?? appMode) === 'kids' ? 'kids' : 'standard',
        favourites: sanitizeSurahFavourites(partial.favourites ?? favourites),
        favoriteDuaIds: sanitizeIdList(partial.favoriteDuaIds ?? favoriteDuaIds, 60),
        learnedDuaIds: sanitizeIdList(partial.learnedDuaIds ?? learnedDuaIds, 60),
        qaidaCompletedLessons: sanitizeIdList(
          partial.qaidaCompletedLessons ?? qaidaCompletedLessons,
          30
        ),
        updatedAt: serverTimestamp(),
      };
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            uid: user.uid,
            ...nextPayload,
            createdAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, nextPayload);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user, lang, appMode, favourites, favoriteDuaIds, learnedDuaIds, qaidaCompletedLessons]
  );

  const toggleQaidaLessonComplete = useCallback(
    (lessonId: string) => {
      setQaidaCompletedLessonsState((prev) => {
        const exists = prev.includes(lessonId);
        const next = (exists ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]).slice(
          0,
          30
        );
        setStore('qaida_done', JSON.stringify(next));
        void syncToFirestore({ qaidaCompletedLessons: next });
        return next;
      });
    },
    [syncToFirestore]
  );

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      setEmailPasswordDisabledNotice(true);
      return lang === 'ur'
        ? 'ای میل / پاس ورڈ لاگ ان فی الحال Firebase Console میں فعال نہیں ہے۔ براہ کرم Google سے لاگ ان کریں یا نیچے دی گئی ہدایات کے مطابق اسے فعال کریں۔'
        : 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In or enable Email/Password in Authentication settings.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return lang === 'ur'
        ? 'ای میل یا پاس ورڈ غلط ہے۔ دوبارہ چیک کریں۔'
        : 'Incorrect email or password. Please try again.';
    }
    if (code === 'auth/user-not-found') {
      return lang === 'ur'
        ? 'اس ای میل پر کوئی اکاؤنٹ نہیں ملا۔ نیا اکاؤنٹ بنائیں۔'
        : 'No account found with this email. Please sign up first.';
    }
    if (code === 'auth/email-already-in-use') {
      return lang === 'ur'
        ? 'یہ ای میل پہلے سے استعمال میں ہے۔ براہ کرم لاگ ان کریں۔'
        : 'This email is already registered. Please sign in instead.';
    }
    if (code === 'auth/weak-password') {
      return lang === 'ur'
        ? 'پاس ورڈ کم از کم ۶ حروف کا ہونا چاہیے۔'
        : 'Password must be at least 6 characters long.';
    }
    if (code === 'auth/invalid-email') {
      return lang === 'ur' ? 'درست ای میل درج کریں۔' : 'Please enter a valid email address.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return lang === 'ur' ? 'لاگ ان ونڈو بند کر دی گئی۔' : 'Sign-in window was closed.';
    }
    return err instanceof Error ? err.message : 'Authentication failed.';
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthLoading(true);
    setEmailPasswordDisabledNotice(false);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setIsGuest(false);
      setStore('guest_mode', '');
      setEntryChosen(true);
      setStore('entry_chosen', '1');
    } catch (err) {
      throw new Error(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const signUpWithEmail = async (displayName: string, email: string, password: string) => {
    setAuthLoading(true);
    setEmailPasswordDisabledNotice(false);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = displayName.trim().slice(0, 80) || 'Muslim User';
      await updateProfile(cred.user, { displayName: cleanName });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // non-fatal
      }
      setIsGuest(false);
      setStore('guest_mode', '');
      setEntryChosen(true);
      setStore('entry_chosen', '1');
      return cred.user;
    } catch (err) {
      throw new Error(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setAuthLoading(true);
    setEmailPasswordDisabledNotice(false);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsGuest(false);
      setStore('guest_mode', '');
      setEntryChosen(true);
      setStore('entry_chosen', '1');
    } catch (err) {
      throw new Error(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const updated = auth.currentUser;
    setUser(updated);
    return updated.emailVerified;
  };

  const enterGuestMode = useCallback(
    (mode: AppExperienceMode = 'standard') => {
      setIsGuest(true);
      setStore('guest_mode', '1');
      setEntryChosen(true);
      setStore('entry_chosen', '1');
      setAppMode(mode);
    },
    [setAppMode]
  );

  const switchAppMode = useCallback(
    (mode: AppExperienceMode) => {
      setAppMode(mode);
      setEntryChosen(true);
      setStore('entry_chosen', '1');
      void syncToFirestore({ appMode: mode });
    },
    [setAppMode, syncToFirestore]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setIsGuest(false);
    setStore('guest_mode', '');
    setEntryChosen(false);
    setStore('entry_chosen', '');
    setStore('adm', '');
    try {
      localStorage.removeItem('ghtk');
    } catch {
      // ignore storage failure
    }
    setAppMode('standard');
  }, [setAppMode]);

  return {
    authReady,
    user,
    isGuest,
    entryChosen,
    appMode,
    authLoading,
    emailPasswordDisabledNotice,
    qaidaCompletedLessons,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resetPassword,
    resendVerification,
    refreshVerification,
    enterGuestMode,
    switchAppMode,
    syncToFirestore,
    toggleQaidaLessonComplete,
    logout,
  };
}
