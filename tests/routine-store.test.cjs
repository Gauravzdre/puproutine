const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const ts = require(path.join(root, 'node_modules/.pnpm/typescript@6.0.3/node_modules/typescript'));
const originalLoad = Module._load;

Module._load = function loadWithExpoMocks(request, parent, isMain) {
  if (request === 'expo-sqlite') {
    return {
      openDatabaseAsync: async () => createFakeDb(),
    };
  }

  return originalLoad.call(this, request, parent, isMain);
};

Module._extensions['.ts'] = function compileTypeScript(module, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      strict: true,
    },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
};

const {
  defaultRoutineSnapshot,
  loadRoutineSnapshot,
  migrateRoutineDatabase,
  saveRoutineSnapshot,
} = require(path.join(root, 'src/storage/routine-store.ts'));

function createFakeDb(seedRows = []) {
  const state = {
    execSql: [],
    rows: new Map(seedRows.map((row) => [row.key, row.value])),
    writes: [],
  };

  return {
    state,
    async execAsync(sql) {
      state.execSql.push(sql);
    },
    async runAsync(sql, key, value) {
      state.writes.push({ sql, key, value });
      state.rows.set(key, value);
    },
    async getFirstAsync(sql, key) {
      return state.rows.has(key) ? { key, value: state.rows.get(key) } : null;
    },
  };
}

test('migrateRoutineDatabase creates the app state table', async () => {
  const db = createFakeDb();

  await migrateRoutineDatabase(db);

  assert.match(db.state.execSql.join('\n'), /CREATE TABLE IF NOT EXISTS app_state/);
});

test('saveRoutineSnapshot persists a serialized routine snapshot', async () => {
  const db = createFakeDb();
  const snapshot = {
    ...defaultRoutineSnapshot,
    selectedTheme: 'dark',
    activeTab: 'timeline',
    counts: { meals: 4, walks: 3, potty: 5 },
  };

  await saveRoutineSnapshot(db, snapshot);

  assert.equal(db.state.writes.length, 1);
  assert.equal(db.state.writes[0].key, 'routine_snapshot');
  assert.deepEqual(JSON.parse(db.state.writes[0].value), snapshot);
});

test('loadRoutineSnapshot returns saved data merged with defaults', async () => {
  const saved = {
    selectedTheme: 'dark',
    counts: { meals: 9, walks: 2, potty: 1 },
  };
  const db = createFakeDb([{ key: 'routine_snapshot', value: JSON.stringify(saved) }]);

  const snapshot = await loadRoutineSnapshot(db);

  assert.equal(snapshot.selectedTheme, 'dark');
  assert.equal(snapshot.activeTab, defaultRoutineSnapshot.activeTab);
  assert.deepEqual(snapshot.counts, saved.counts);
  assert.deepEqual(snapshot.medicalRecords, defaultRoutineSnapshot.medicalRecords);
});

test('loadRoutineSnapshot falls back to defaults when no snapshot exists', async () => {
  const db = createFakeDb();

  const snapshot = await loadRoutineSnapshot(db);

  assert.deepEqual(snapshot, defaultRoutineSnapshot);
});

test('saveRoutineSnapshot persists medical records', async () => {
  const db = createFakeDb();
  const record = {
    id: 'medical-test',
    type: 'vaccination',
    title: 'Bordetella vaccine',
    date: 'Apr 10, 2026',
    provider: 'City Vet',
    notes: 'Annual kennel cough vaccine.',
    nextDue: 'Apr 10, 2027',
    icon: 'needle',
    tone: 'primary',
  };
  const snapshot = {
    ...defaultRoutineSnapshot,
    activeTab: 'medical',
    medicalRecords: [record],
  };

  await saveRoutineSnapshot(db, snapshot);

  assert.deepEqual(JSON.parse(db.state.writes[0].value).medicalRecords, [record]);
});
