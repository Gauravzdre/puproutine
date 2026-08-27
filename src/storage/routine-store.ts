import { medicalRecords } from '../data/routine';
import type { IconName, MedicalRecord } from '../data/routine';

export type PersistedRoutineEvent = {
  id: string;
  time: string;
  title: string;
  icon: IconName;
  tone: 'primary' | 'blue' | 'orange' | 'red';
  category?: 'Meals' | 'Walks' | 'Potty' | 'Medicine' | 'Care';
  actor?: string;
  dateKey?: string;
  detail?: string;
  loggedAt?: number;
};

export type RoutineSnapshot = {
  selectedTheme: 'light' | 'dark';
  activeTab: string;
  activeFilter: string;
  activeTimelineDate: string;
  activeMedicalType: 'vaccination' | 'vet-visit' | 'medication' | 'note';
  activeSettingsPanel: string | null;
  notice: string;
  reminderDone: boolean;
  remindersEnabled: boolean;
  notificationsEnabled: boolean;
  counts: {
    meals: number;
    walks: number;
    potty: number;
  };
  events: PersistedRoutineEvent[];
  medicalRecords: MedicalRecord[];
};

export type RoutineDatabase = {
  execAsync(sql: string): Promise<unknown>;
  runAsync(sql: string, ...params: unknown[]): Promise<unknown>;
  getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null>;
};

export const routineSnapshotKey = 'routine_snapshot';

export const defaultRoutineSnapshot: RoutineSnapshot = {
  selectedTheme: 'light',
  activeTab: 'routine',
  activeFilter: 'All',
  activeTimelineDate: 'today',
  activeMedicalType: 'vaccination',
  activeSettingsPanel: null,
  notice: 'Ready when Bruno needs you.',
  reminderDone: false,
  remindersEnabled: true,
  notificationsEnabled: false,
  counts: { meals: 0, walks: 0, potty: 0 },
  events: [],
  medicalRecords,
};

export async function migrateRoutineDatabase(db: RoutineDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS app_state (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

export async function saveRoutineSnapshot(db: RoutineDatabase, snapshot: RoutineSnapshot) {
  await db.runAsync(
    `
      INSERT INTO app_state (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = CURRENT_TIMESTAMP
    `,
    routineSnapshotKey,
    JSON.stringify(snapshot)
  );
}

export async function loadRoutineSnapshot(db: RoutineDatabase): Promise<RoutineSnapshot> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_state WHERE key = ?',
    routineSnapshotKey
  );

  if (!row) return defaultRoutineSnapshot;

  try {
    return normalizeSnapshot(JSON.parse(row.value));
  } catch {
    return defaultRoutineSnapshot;
  }
}

function normalizeSnapshot(value: Partial<RoutineSnapshot>): RoutineSnapshot {
  const events = Array.isArray(value.events) ? value.events.filter((event) => !mockEventIds.has(event.id)) : [];
  const records = Array.isArray(value.medicalRecords)
    ? value.medicalRecords.filter((record) => !mockMedicalRecordIds.has(record.id))
    : [];

  return {
    ...defaultRoutineSnapshot,
    ...value,
    counts: {
      ...defaultRoutineSnapshot.counts,
      ...value.counts,
    },
    events,
    medicalRecords: records,
  };
}

const mockEventIds = new Set(['medicine', 'peed', 'walk', 'fed']);
const mockMedicalRecordIds = new Set(['rabies-2026', 'dhpp-2026', 'checkup-2026']);
