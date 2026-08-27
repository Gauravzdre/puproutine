const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const ts = require(path.join(root, 'node_modules/.pnpm/typescript@6.0.3/node_modules/typescript'));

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
  buildEventWrite,
  mergeRoutineEvents,
  routineEventFromCloudData,
  unsyncedLocalEvents,
} = require(path.join(root, 'src/firebase/event-sync.ts'));

test('buildEventWrite maps a routine event to the dog events subcollection', () => {
  const write = buildEventWrite({
    householdId: 'solo_uid-1',
    dogId: 'bruno',
    actorUid: 'uid-1',
    actorName: 'Gaurav',
    nowMs: 123456,
    event: {
      id: 'walked-123',
      time: 'Now',
      title: 'You walked Bruno',
      icon: 'walk',
      tone: 'blue',
    },
  });

  assert.equal(write.path, 'households/solo_uid-1/dogs/bruno/events/walked-123');
  assert.deepEqual(write.data, {
    actorUid: 'uid-1',
    actorName: 'Gaurav',
    createdAtMs: 123456,
    icon: 'walk',
    id: 'walked-123',
    source: 'puproutine-app',
    timeLabel: 'Now',
    title: 'You walked Bruno',
    tone: 'blue',
  });
});

test('routineEventFromCloudData maps valid cloud data back to app timeline events', () => {
  const event = routineEventFromCloudData({
    id: 'medicine-1',
    timeLabel: '7:00 PM',
    title: 'Medicine given',
    icon: 'pill',
    tone: 'red',
    createdAtMs: 3000,
  });

  assert.deepEqual(event, {
    id: 'medicine-1',
    time: '7:00 PM',
    title: 'Medicine given',
    icon: 'pill',
    tone: 'red',
  });
});

test('mergeRoutineEvents deduplicates cloud and local events with newest first', () => {
  const merged = mergeRoutineEvents({
    cloudEvents: [
      { event: { id: 'walk', time: 'Now', title: 'Walked', icon: 'walk', tone: 'blue' }, createdAtMs: 3000 },
      { event: { id: 'fed', time: '8:10 AM', title: 'Fed', icon: 'silverware-fork-knife', tone: 'primary' }, createdAtMs: 1000 },
    ],
    localEvents: [
      { id: 'walk', time: 'Now', title: 'Walked locally', icon: 'walk', tone: 'blue' },
      { id: 'potty', time: 'Now', title: 'Potty', icon: 'water', tone: 'orange' },
    ],
  });

  assert.deepEqual(
    merged.map((event) => event.id),
    ['walk', 'fed', 'potty']
  );
  assert.equal(merged[0].title, 'Walked');
});

test('unsyncedLocalEvents returns only local events missing from cloud', () => {
  const missing = unsyncedLocalEvents({
    cloudEvents: [
      { event: { id: 'walk', time: 'Now', title: 'Walked', icon: 'walk', tone: 'blue' }, createdAtMs: 3000 },
    ],
    localEvents: [
      { id: 'walk', time: 'Now', title: 'Walked', icon: 'walk', tone: 'blue' },
      { id: 'potty', time: 'Now', title: 'Potty', icon: 'water', tone: 'orange' },
    ],
  });

  assert.deepEqual(
    missing.map((event) => event.id),
    ['potty']
  );
});
