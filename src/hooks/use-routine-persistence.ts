import { useEffect, useRef, useState } from 'react';

import {
  defaultRoutineSnapshot,
  loadRoutineSnapshot,
  migrateRoutineDatabase,
  saveRoutineSnapshot,
  type RoutineDatabase,
  type RoutineSnapshot,
} from '@/storage/routine-store';
import { openRoutineDatabase } from '@/storage/routine-database';

export function useRoutinePersistence() {
  const dbRef = useRef<RoutineDatabase | null>(null);
  const hasLoadedRef = useRef(false);
  const [snapshot, setSnapshot] = useState<RoutineSnapshot>(defaultRoutineSnapshot);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const db = await openRoutineDatabase();
      await migrateRoutineDatabase(db);
      const savedSnapshot = await loadRoutineSnapshot(db);

      if (cancelled) return;

      dbRef.current = db;
      hasLoadedRef.current = true;
      setSnapshot(savedSnapshot);
      setReady(true);
    }

    load().catch((error) => {
      console.warn('Failed to load routine persistence', error);
      if (!cancelled) setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedRef.current || !dbRef.current) return;

    saveRoutineSnapshot(dbRef.current, snapshot).catch((error) => {
      console.warn('Failed to save routine persistence', error);
    });
  }, [snapshot]);

  return { ready, snapshot, setSnapshot };
}
