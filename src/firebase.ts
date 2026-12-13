import { getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  AdminAuditAction,
  AdminAuditLogEntry,
  AdminSecurityGateDoc,
  LiveConfig,
} from './types/islam01';
import {
  buildFirestoreAppConfigPayload,
  generateRandomSaltHex,
  hashAdminPassword,
  sanitizeLiveConfig,
  sanitizeText,
} from './utils/security';

export const OWNER_ADMIN_EMAIL = 'aa8208215@gmail.com';

export function isVerifiedOwnerAdmin(user: User | null | undefined): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.trim().toLowerCase() === OWNER_ADMIN_EMAIL
  );
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function saveGlobalAppConfig(config: LiveConfig): Promise<LiveConfig> {
  const currentUser = auth.currentUser;
  if (!isVerifiedOwnerAdmin(currentUser) || !currentUser) {
    throw new Error('Unauthorized: Owner Admin account required.');
  }
  const path = 'appConfig/global';
  const ref = doc(db, 'appConfig', 'global');
  const nextUpdated = new Date().toISOString();
  const payload = buildFirestoreAppConfigPayload({ ...config, updated: nextUpdated }, currentUser.uid);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _id, ...updateFields } = payload;
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
    return sanitizeLiveConfig(payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeGlobalAppConfig(
  onUpdate: (cfg: LiveConfig) => void
): () => void {
  const path = 'appConfig/global';
  const ref = doc(db, 'appConfig', 'global');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const clean = sanitizeLiveConfig(snap.data());
      onUpdate(clean);
    },
    (error) => {
      const code = (error as { code?: string })?.code || '';
      if (code === 'unavailable' || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function fetchAdminSecurityGate(): Promise<AdminSecurityGateDoc | null> {
  const currentUser = auth.currentUser;
  if (!isVerifiedOwnerAdmin(currentUser) || !currentUser) {
    throw new Error('Unauthorized: Owner Admin account required.');
  }
  const path = 'adminSecurity/adminGate';
  const ref = doc(db, 'adminSecurity', 'adminGate');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    const updatedAtTs = d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : Date.now();
    return {
      id: 'adminGate',
      ownerUid: typeof d.ownerUid === 'string' ? d.ownerUid : currentUser.uid,
      enabled: Boolean(d.enabled),
      salt: typeof d.salt === 'string' ? d.salt : '',
      passwordHash: typeof d.passwordHash === 'string' ? d.passwordHash : '',
      hint: typeof d.hint === 'string' ? d.hint : '',
      updatedAtMs: updatedAtTs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function verifyAdminGatePassword(
  password: string,
  gate: AdminSecurityGateDoc
): Promise<boolean> {
  if (!gate.enabled) return true;
  if (!gate.salt || !gate.passwordHash) return false;
  const computed = await hashAdminPassword(password, gate.salt);
  return computed === gate.passwordHash.toLowerCase();
}

export async function saveAdminSecurityGate(
  password: string,
  hint: string,
  enabled = true
): Promise<AdminSecurityGateDoc> {
  const currentUser = auth.currentUser;
  if (!isVerifiedOwnerAdmin(currentUser) || !currentUser) {
    throw new Error('Unauthorized: Owner Admin account required.');
  }
  const trimmedPw = password.trim();
  if (trimmedPw.length < 6 || trimmedPw.length > 128) {
    throw new Error('Admin password must be between 6 and 128 characters.');
  }
  const salt = generateRandomSaltHex(16);
  const passwordHash = await hashAdminPassword(trimmedPw, salt);
  const safeHint = sanitizeText(hint, 120);
  const path = 'adminSecurity/adminGate';
  const ref = doc(db, 'adminSecurity', 'adminGate');

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        id: 'adminGate',
        ownerUid: currentUser.uid,
        enabled,
        salt,
        passwordHash,
        hint: safeHint,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        enabled,
        salt,
        passwordHash,
        hint: safeHint,
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: 'adminGate',
      ownerUid: currentUser.uid,
      enabled,
      salt,
      passwordHash,
      hint: safeHint,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordAdminAuditLog(entry: {
  action: AdminAuditAction;
  changedSections: string[];
  summary: string;
  fallbackConfig?: LiveConfig;
}): Promise<AdminAuditLogEntry> {
  const currentUser = auth.currentUser;
  if (!isVerifiedOwnerAdmin(currentUser) || !currentUser) {
    throw new Error('Unauthorized: Owner Admin account required.');
  }

  // Master Gate: guarantee parent /appConfig/global exists before creating /auditLogs/{logId}
  const globalRef = doc(db, 'appConfig', 'global');
  try {
    const parentSnap = await getDoc(globalRef);
    if (!parentSnap.exists()) {
      const payload = buildFirestoreAppConfigPayload(entry.fallbackConfig || {}, currentUser.uid);
      await setDoc(globalRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appConfig/global');
  }

  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `appConfig/global/auditLogs/${logId}`;
  const ref = doc(db, 'appConfig', 'global', 'auditLogs', logId);
  const safeSections = entry.changedSections
    .map((s) => sanitizeText(s, 32))
    .filter(Boolean)
    .slice(0, 16);
  const safeSummary = sanitizeText(entry.summary, 500) || 'Admin configuration updated';
  const safeEmail = sanitizeText(currentUser.email || OWNER_ADMIN_EMAIL, 160);

  try {
    await setDoc(ref, {
      id: logId,
      configId: 'global',
      actorUid: currentUser.uid,
      actorEmail: safeEmail,
      action: entry.action,
      changedSections: safeSections,
      summary: safeSummary,
      createdAt: serverTimestamp(),
    });
    return {
      id: logId,
      configId: 'global',
      actorUid: currentUser.uid,
      actorEmail: safeEmail,
      action: entry.action,
      changedSections: safeSections,
      summary: safeSummary,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAdminAuditLogs(maxCount = 40): Promise<AdminAuditLogEntry[]> {
  const currentUser = auth.currentUser;
  if (!isVerifiedOwnerAdmin(currentUser) || !currentUser) {
    throw new Error('Unauthorized: Owner Admin account required.');
  }
  const path = 'appConfig/global/auditLogs';
  const safeMax = Math.min(100, Math.max(1, maxCount));
  const q = query(
    collection(db, 'appConfig', 'global', 'auditLogs'),
    where('configId', '==', 'global'),
    limit(Math.max(100, safeMax))
  );
  try {
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const ts = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        return {
          id: typeof d.id === 'string' ? d.id : docSnap.id,
          configId: 'global' as const,
          actorUid: typeof d.actorUid === 'string' ? d.actorUid : '',
          actorEmail: typeof d.actorEmail === 'string' ? d.actorEmail : OWNER_ADMIN_EMAIL,
          action: (typeof d.action === 'string' ? d.action : 'publish_config') as AdminAuditAction,
          changedSections: Array.isArray(d.changedSections)
            ? d.changedSections.filter((x): x is string => typeof x === 'string')
            : [],
          summary: typeof d.summary === 'string' ? d.summary : '',
          createdAtMs: ts,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, safeMax);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAdminAuditLogs(
  onLogs: (logs: AdminAuditLogEntry[]) => void,
  maxCount = 40
): () => void {
  const currentUser = auth.currentUser;
  if (!isVerifiedOwnerAdmin(currentUser) || !currentUser) {
    return () => {};
  }
  const path = 'appConfig/global/auditLogs';
  const safeMax = Math.min(100, Math.max(1, maxCount));
  const q = query(
    collection(db, 'appConfig', 'global', 'auditLogs'),
    where('configId', '==', 'global'),
    limit(Math.max(100, safeMax))
  );
  return onSnapshot(
    q,
    (snap) => {
      const logs: AdminAuditLogEntry[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          const ts = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
          return {
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            configId: 'global' as const,
            actorUid: typeof d.actorUid === 'string' ? d.actorUid : '',
            actorEmail: typeof d.actorEmail === 'string' ? d.actorEmail : OWNER_ADMIN_EMAIL,
            action: (typeof d.action === 'string' ? d.action : 'publish_config') as AdminAuditAction,
            changedSections: Array.isArray(d.changedSections)
              ? d.changedSections.filter((x): x is string => typeof x === 'string')
              : [],
            summary: typeof d.summary === 'string' ? d.summary : '',
            createdAtMs: ts,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
        .slice(0, safeMax);
      onLogs(logs);
    },
    (error) => {
      const code = (error as { code?: string })?.code || '';
      if (code === 'unavailable' || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
