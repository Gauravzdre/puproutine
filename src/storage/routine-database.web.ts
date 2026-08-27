import { routineSnapshotKey, type RoutineDatabase } from '@/storage/routine-store';

const storagePrefix = 'puproutine:';

export async function openRoutineDatabase(): Promise<RoutineDatabase> {
  return {
    async execAsync() {
      return undefined;
    },
    async runAsync(_sql: string, key: unknown, value: unknown) {
      if (key !== routineSnapshotKey || typeof value !== 'string') return undefined;
      getStorage()?.setItem(`${storagePrefix}${key}`, value);
      return undefined;
    },
    async getFirstAsync<T>(_sql: string, key: unknown) {
      if (key !== routineSnapshotKey) return null;
      const value = getStorage()?.getItem(`${storagePrefix}${key}`);
      return value ? ({ value } as T) : null;
    },
  };
}

function getStorage() {
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) return null;
  return globalThis.localStorage;
}
