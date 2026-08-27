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

const { householdPaths } = require(path.join(root, 'src/firebase/firestore-paths.ts'));

test('householdPaths returns stable collection paths for one household and dog', () => {
  assert.deepEqual(householdPaths('household-1', 'dog-1'), {
    household: 'households/household-1',
    members: 'households/household-1/members',
    dogs: 'households/household-1/dogs',
    dog: 'households/household-1/dogs/dog-1',
    events: 'households/household-1/dogs/dog-1/events',
    reminders: 'households/household-1/dogs/dog-1/reminders',
  });
});
