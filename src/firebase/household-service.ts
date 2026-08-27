import { doc, setDoc, type Firestore } from 'firebase/firestore';
import type { User } from 'firebase/auth';

import { householdPaths } from './firestore-paths';

export const defaultDogId = 'bruno';

export type HouseholdSeedUser = Pick<User, 'uid' | 'email' | 'displayName'>;

export type FirestoreWrite = {
  path: string;
  data: Record<string, unknown>;
};

export function defaultHouseholdId(uid: string) {
  return `solo_${uid.replace(/[^A-Za-z0-9_-]/g, '_')}`;
}

export function buildDefaultHouseholdSeed(user: HouseholdSeedUser): FirestoreWrite[] {
  const householdId = defaultHouseholdId(user.uid);
  const paths = householdPaths(householdId, defaultDogId);
  const name = user.displayName || user.email?.split('@')[0] || 'You';

  return [
    {
      path: paths.household,
      data: {
        createdBy: user.uid,
        name: 'PupRoutine Household',
        primaryDogId: defaultDogId,
      },
    },
    {
      path: `${paths.members}/${user.uid}`,
      data: {
        email: user.email || null,
        name,
        role: 'owner',
      },
    },
    {
      path: paths.dog,
      data: {
        name: 'Bruno',
        status: 'All good!',
      },
    },
  ];
}

export async function ensureDefaultHousehold(user: HouseholdSeedUser, db?: Firestore) {
  const targetDb = db ?? (await import('./client')).firestore;
  const writes = buildDefaultHouseholdSeed(user);

  for (const write of writes) {
    await setDoc(doc(targetDb, write.path), write.data, { merge: true });
  }

  return {
    dogId: defaultDogId,
    householdId: defaultHouseholdId(user.uid),
  };
}
