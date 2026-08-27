import * as SQLite from 'expo-sqlite';

export async function openRoutineDatabase() {
  return SQLite.openDatabaseAsync('puproutine.db');
}
