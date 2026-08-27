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
  buildDefaultHouseholdSeed,
  defaultDogId,
  defaultHouseholdId,
} = require(path.join(root, 'src/firebase/household-service.ts'));

test('defaultHouseholdId creates a Firestore-safe deterministic id from a uid', () => {
  assert.equal(defaultHouseholdId('user/abc@example.com'), 'solo_user_abc_example_com');
});

test('buildDefaultHouseholdSeed creates household, member, then dog writes', () => {
  const seed = buildDefaultHouseholdSeed({
    uid: 'uid-1',
    email: 'gaurav@example.com',
    displayName: 'Gaurav',
  });

  assert.deepEqual(
    seed.map((write) => write.path),
    [
      'households/solo_uid-1',
      'households/solo_uid-1/members/uid-1',
      'households/solo_uid-1/dogs/bruno',
    ]
  );
  assert.equal(seed[1].data.role, 'owner');
  assert.equal(seed[1].data.name, 'Gaurav');
  assert.equal(seed[2].data.name, 'Bruno');
  assert.equal(defaultDogId, 'bruno');
});
