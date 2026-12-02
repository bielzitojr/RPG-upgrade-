import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  CharacterId,
  DropKind,
  GameSavePayload,
  ReturnPoint,
  SaveSlotId,
  SavedGameSlot,
  ZoneId,
} from './game/types';
import { sanitizeZoneId } from './game/forestZones';
import {
  sanitizeEquippedSkills,
  sanitizeUnlockedSkills,
} from './game/bielSkills';
import { sanitizeUpgrades } from './game/upgrades';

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

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const googleProvider = new GoogleAuthProvider();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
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

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function onFirebaseAuthChange(
  callback: (user: User | null) => void,
): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

async function ensureUserAccount(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(userRef, {
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }
}

export async function listCloudSaves(uid: string): Promise<SavedGameSlot[]> {
  const savesPath = `users/${uid}/saves`;
  try {
    const q = query(collection(db, 'users', uid, 'saves'), where('ownerId', '==', uid));
    const snapshot = await getDocs(q);
    const results: SavedGameSlot[] = [];
    snapshot.forEach((docSnap) => {
      const d = docSnap.data();
      const updatedTs = d.updatedAt as Timestamp | undefined;
        const unlockedSkills = sanitizeUnlockedSkills(d.unlockedSkills);
        results.push({
        slotId: (d.slotId || docSnap.id) as SaveSlotId,
        slotName: String(d.slotName || 'Jogo Salvo'),
        character: d.character as CharacterId,
        zone: sanitizeZoneId(d.zone),
        x: Number(d.x ?? -10),
        z: Number(d.z ?? 10),
        yaw: Number(d.yaw ?? 0),
        hp: Number(d.hp ?? 100),
        maxHp: Number(d.maxHp ?? 100),
        speed: Number(d.speed ?? 6),
        damage: Number(d.damage ?? 20),
        fireRate: Number(d.fireRate ?? 2),
        maxCarry: Number(d.maxCarry ?? 5),
        gold: Number(d.gold ?? 0),
        carriedDrops: Array.isArray(d.carriedDrops)
          ? (d.carriedDrops as DropKind[])
          : [],
        upgrades: sanitizeUpgrades(d.upgrades as Record<string, unknown> | undefined),
        unlockedSkills,
        equippedSkills: sanitizeEquippedSkills(d.equippedSkills, unlockedSkills),
        zone1BossDefeated: Boolean(d.zone1BossDefeated),
        zone2BossDefeated: Boolean(d.zone2BossDefeated),
        zone3BossDefeated: Boolean(d.zone3BossDefeated),
        zone2Unlocked: Boolean(d.zone2Unlocked),
        zone3Unlocked: Boolean(d.zone3Unlocked),
        zone4Unlocked: Boolean(d.zone4Unlocked),
        returnPoint: (d.returnPoint === 'cidade' ? 'cidade' : 'clareira') as ReturnPoint,
        totalKills: Number(d.totalKills ?? 0),
        totalGoldEarned: Number(d.totalGoldEarned ?? 0),
        source: 'cloud',
        updatedAtMs: updatedTs ? updatedTs.toMillis() : Date.now(),
      });
    });
    results.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, savesPath);
  }
}

export async function saveGameToCloud(
  uid: string,
  save: GameSavePayload,
): Promise<void> {
  await ensureUserAccount(uid);

  const savePath = `users/${uid}/saves/${save.slotId}`;
  const saveRef = doc(db, 'users', uid, 'saves', save.slotId);

  let existingSnap;
  try {
    existingSnap = await getDoc(saveRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }

  const unlockedSkills = sanitizeUnlockedSkills(save.unlockedSkills);
  const equippedSkills = sanitizeEquippedSkills(save.equippedSkills, unlockedSkills);

  const mutableFields = {
    slotName: save.slotName.trim().slice(0, 40) || 'Jogo Salvo',
    character: save.character,
    zone: sanitizeZoneId(save.zone),
    x: Math.max(-145, Math.min(145, Number(save.x))),
    z: Math.max(-385, Math.min(40, Number(save.z))),
    yaw: Math.max(-10, Math.min(10, Number(save.yaw))),
    hp: Math.max(1, Math.min(100000, Number(save.hp))),
    maxHp: Math.max(10, Math.min(100000, Number(save.maxHp))),
    speed: Math.max(1, Math.min(100, Number(save.speed))),
    damage: Math.max(1, Math.min(100000, Number(save.damage))),
    fireRate: Math.max(0.1, Math.min(50, Number(save.fireRate))),
    maxCarry: Math.max(1, Math.min(200, Math.round(save.maxCarry))),
    gold: Math.max(0, Math.min(100000000, Math.round(save.gold))),
    carriedDrops: [...save.carriedDrops].slice(0, Math.round(save.maxCarry)),
    upgrades: sanitizeUpgrades(save.upgrades),
    unlockedSkills,
    equippedSkills,
    zone1BossDefeated: Boolean(save.zone1BossDefeated),
    zone2BossDefeated: Boolean(save.zone2BossDefeated),
    zone3BossDefeated: Boolean(save.zone3BossDefeated),
    zone2Unlocked: Boolean(save.zone2Unlocked),
    zone3Unlocked: Boolean(save.zone3Unlocked),
    zone4Unlocked: Boolean(save.zone4Unlocked),
    returnPoint: (save.returnPoint === 'cidade' ? 'cidade' : 'clareira') as ReturnPoint,
    totalKills: Math.max(0, Math.min(10000000, Math.round(save.totalKills))),
    totalGoldEarned: Math.max(
      0,
      Math.min(1000000000, Math.round(save.totalGoldEarned)),
    ),
    updatedAt: serverTimestamp(),
  };

  if (existingSnap.exists()) {
    try {
      await updateDoc(saveRef, mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, savePath);
    }
  } else {
    try {
      await setDoc(saveRef, {
        ownerId: uid,
        slotId: save.slotId,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, savePath);
    }
  }
}

export async function deleteCloudSave(
  uid: string,
  slotId: SaveSlotId,
): Promise<void> {
  const savePath = `users/${uid}/saves/${slotId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'saves', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, savePath);
  }
}
