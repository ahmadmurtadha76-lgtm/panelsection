import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  initializeFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalForceLongPolling: true },
  firebaseConfig.firestoreDatabaseId,
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function withTimeout<T>(promise: Promise<T>, ms: number, code: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = globalThis.setTimeout(() => {
      reject(new Error(code));
    }, ms);
    promise.then(
      (value) => {
        globalThis.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        globalThis.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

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
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface CloudPricelistData {
  DOL: { 1: number[][]; 2: number[][] };
  SD: { 1: number[][]; 2: number[][] };
  VSD: { 1: number[][]; 2: number[][] };
  SENSOR: {
    suction: Record<string, number>;
    discharge: Record<string, number>;
  };
  INV: {
    abb: Array<[number, string, number]>;
    cue: Array<[number, string, number]>;
  };
  updatedAt: string;
}

export interface CloudSettingsData {
  sales: Array<{ n: string; h: string }>;
  adm: string;
  sheetUrl: string;
  sheetToken: string;
  updatedAt: string;
}

export interface SaveCloudPayload {
  DOL: { 1: number[][]; 2: number[][] };
  SD: { 1: number[][]; 2: number[][] };
  VSD: { 1: number[][]; 2: number[][] };
  SENSOR: {
    suction: Record<string, number>;
    discharge: Record<string, number>;
  };
  INV: {
    abb: Array<[number, string, number]>;
    cue: Array<[number, string, number]>;
  };
  sales: Array<{ n: string; h: string }>;
  adm: string;
  sheetUrl: string;
  sheetToken: string;
}

const PRICELIST_PATH = 'pricelists/current';
const SETTINGS_PATH = 'app_settings/config';

function toIsoTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) return ts.toDate().toISOString();
  if (ts && typeof (ts as { toDate?: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return '';
}

function deserializePanelRows(list: unknown): number[][] {
  if (!Array.isArray(list)) return [];
  return list.map((item) => {
    if (Array.isArray(item)) {
      return [Number(item[0]) || 0, Number(item[1]) || 0, Number(item[2]) || 0];
    }
    if (item && typeof item === 'object') {
      const obj = item as { kw?: unknown; std?: unknown; prem?: unknown };
      return [Number(obj.kw) || 0, Number(obj.std) || 0, Number(obj.prem) || 0];
    }
    return [0, 0, 0];
  });
}

function deserializeInvRows(list: unknown): Array<[number, string, number]> {
  if (!Array.isArray(list)) return [];
  return list.map((item) => {
    if (Array.isArray(item)) {
      return [Number(item[0]) || 0, String(item[1] ?? ''), Number(item[2]) || 0];
    }
    if (item && typeof item === 'object') {
      const obj = item as { kw?: unknown; name?: unknown; price?: unknown };
      return [Number(obj.kw) || 0, String(obj.name ?? ''), Number(obj.price) || 0];
    }
    return [0, '', 0];
  });
}

function serializePanelRows(list: unknown): Array<{ kw: number; std: number; prem: number }> {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 100).map((row) => {
    const arr = Array.isArray(row) ? row : [];
    const kwVal = Math.round((Number(arr[0]) || 0) * 1000) / 1000;
    const stdVal = Math.max(0, Math.round(Number(arr[1]) || 0));
    const premVal = Math.max(0, Math.round(Number(arr[2]) || 0));
    return { kw: kwVal, std: stdVal, prem: premVal };
  });
}

function serializeInvRows(list: unknown): Array<{ kw: number; name: string; price: number }> {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 100).map((row) => {
    const arr = Array.isArray(row) ? row : [];
    const kwVal = Math.round((Number(arr[0]) || 0) * 1000) / 1000;
    const nameVal = String(arr[1] ?? '').trim().slice(0, 120);
    const priceVal = Math.max(0, Math.round(Number(arr[2]) || 0));
    return { kw: kwVal, name: nameVal, price: priceVal };
  });
}

function sanitizeSensorMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, 30);
  const out: Record<string, number> = {};
  for (const [key, val] of entries) {
    const cleanKey = String(key).trim().slice(0, 80);
    if (!cleanKey) continue;
    out[cleanKey] = Math.max(0, Math.round(Number(val) || 0));
  }
  return out;
}

function mapPricelistDoc(raw: Record<string, unknown>): CloudPricelistData | null {
  if (!raw || !raw.DOL || !raw.SD || !raw.VSD) return null;
  const dol = raw.DOL as Record<string, unknown>;
  const sd = raw.SD as Record<string, unknown>;
  const vsd = raw.VSD as Record<string, unknown>;
  const sen = (raw.SENSOR as Record<string, unknown>) || {};
  const inv = (raw.INV as Record<string, unknown>) || {};
  return {
    DOL: { 1: deserializePanelRows(dol['1']), 2: deserializePanelRows(dol['2']) },
    SD: { 1: deserializePanelRows(sd['1']), 2: deserializePanelRows(sd['2']) },
    VSD: { 1: deserializePanelRows(vsd['1']), 2: deserializePanelRows(vsd['2']) },
    SENSOR: {
      suction: sanitizeSensorMap(sen.suction),
      discharge: sanitizeSensorMap(sen.discharge),
    },
    INV: {
      abb: deserializeInvRows(inv.abb),
      cue: deserializeInvRows(inv.cue),
    },
    updatedAt: toIsoTimestamp(raw.updatedAt),
  };
}

function mapSettingsDoc(raw: Record<string, unknown>): CloudSettingsData {
  const salesRaw = Array.isArray(raw.sales) ? raw.sales : [];
  const sales = salesRaw
    .filter((item): item is { n: unknown; h: unknown } => !!item && typeof item === 'object')
    .slice(0, 100)
    .map((item) => ({
      n: String(item.n ?? '').trim(),
      h: String(item.h ?? ''),
    }))
    .filter((item) => item.n && item.h);
  return {
    sales,
    adm: typeof raw.adm === 'string' ? raw.adm : '',
    sheetUrl: typeof raw.sheetUrl === 'string' ? raw.sheetUrl : '',
    sheetToken: typeof raw.sheetToken === 'string' ? raw.sheetToken : '',
    updatedAt: toIsoTimestamp(raw.updatedAt),
  };
}

export async function loadCloudData(): Promise<{
  pricelist: CloudPricelistData | null;
  settings: CloudSettingsData | null;
}> {
  let pricelist: CloudPricelistData | null = null;
  let settings: CloudSettingsData | null = null;

  try {
    const snap = await withTimeout(
      getDoc(doc(db, 'pricelists', 'current')),
      10000,
      'FIRESTORE_READ_TIMEOUT',
    );
    if (snap.exists()) {
      pricelist = mapPricelistDoc(snap.data() as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, PRICELIST_PATH);
  }

  try {
    const snap = await withTimeout(
      getDoc(doc(db, 'app_settings', 'config')),
      10000,
      'FIRESTORE_READ_TIMEOUT',
    );
    if (snap.exists()) {
      settings = mapSettingsDoc(snap.data() as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, SETTINGS_PATH);
  }

  return { pricelist, settings };
}

export function subscribeCloudData(
  onPricelist: (data: CloudPricelistData) => void,
  onSettings: (data: CloudSettingsData) => void,
  onError?: (err: Error) => void,
): () => void {
  const unsubPrice = onSnapshot(
    doc(db, 'pricelists', 'current'),
    (snap) => {
      if (!snap.exists()) return;
      const mapped = mapPricelistDoc(snap.data() as Record<string, unknown>);
      if (mapped) onPricelist(mapped);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, PRICELIST_PATH);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );

  const unsubSettings = onSnapshot(
    doc(db, 'app_settings', 'config'),
    (snap) => {
      if (!snap.exists()) return;
      onSettings(mapSettingsDoc(snap.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, SETTINGS_PATH);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );

  return () => {
    unsubPrice();
    unsubSettings();
  };
}

export async function ensureAdminGoogleSignIn(forceSwitch = false): Promise<User> {
  await withTimeout(auth.authStateReady(), 5000, 'AUTH_INIT_TIMEOUT').catch(() => undefined);
  if (forceSwitch && auth.currentUser) {
    await signOut(auth);
  }
  if (auth.currentUser && auth.currentUser.emailVerified) {
    return auth.currentUser;
  }
  const res = await withTimeout(
    signInWithPopup(auth, googleProvider),
    45000,
    'AUTH_POPUP_TIMEOUT',
  );
  return res.user;
}

export async function signOutGoogleAdmin(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function saveCloudData(payload: SaveCloudPayload): Promise<{ savedAt: string }> {
  const user = await ensureAdminGoogleSignIn(false);

  const admClean = String(payload.adm || '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(admClean)) {
    throw new Error('Format hash password admin tidak valid.');
  }

  const pricelistDoc = {
    DOL: {
      '1': serializePanelRows(payload.DOL?.[1]),
      '2': serializePanelRows(payload.DOL?.[2]),
    },
    SD: {
      '1': serializePanelRows(payload.SD?.[1]),
      '2': serializePanelRows(payload.SD?.[2]),
    },
    VSD: {
      '1': serializePanelRows(payload.VSD?.[1]),
      '2': serializePanelRows(payload.VSD?.[2]),
    },
    SENSOR: {
      suction: sanitizeSensorMap(payload.SENSOR?.suction),
      discharge: sanitizeSensorMap(payload.SENSOR?.discharge),
    },
    INV: {
      abb: serializeInvRows(payload.INV?.abb),
      cue: serializeInvRows(payload.INV?.cue),
    },
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };

  const settingsDoc = {
    sales: (Array.isArray(payload.sales) ? payload.sales : [])
      .slice(0, 100)
      .map((item) => ({
        n: String(item.n || '').trim().slice(0, 60),
        h: String(item.h || '').toLowerCase().slice(0, 64),
      }))
      .filter((item) => item.n && /^[a-f0-9]{64}$/.test(item.h)),
    adm: admClean,
    sheetUrl: String(payload.sheetUrl || '').trim().slice(0, 500),
    sheetToken: String(payload.sheetToken || '').trim().slice(0, 200),
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };

  await Promise.all([
    (async () => {
      try {
        await withTimeout(
          setDoc(doc(db, 'pricelists', 'current'), pricelistDoc),
          20000,
          'FIRESTORE_WRITE_TIMEOUT',
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, PRICELIST_PATH);
      }
    })(),
    (async () => {
      try {
        await withTimeout(
          setDoc(doc(db, 'app_settings', 'config'), settingsDoc),
          20000,
          'FIRESTORE_WRITE_TIMEOUT',
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, SETTINGS_PATH);
      }
    })(),
  ]);

  return { savedAt: new Date().toISOString() };
}
