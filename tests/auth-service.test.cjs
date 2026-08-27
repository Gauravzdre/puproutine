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

const { firebaseAuthErrorMessage, canRequestPasswordReset } = require(path.join(root, 'src/firebase/auth-service.ts'));

test('firebaseAuthErrorMessage returns friendly copy for common email auth errors', () => {
  assert.equal(
    firebaseAuthErrorMessage({ code: 'auth/invalid-credential' }),
    'That email or password did not match.'
  );
  assert.equal(
    firebaseAuthErrorMessage({ code: 'auth/email-already-in-use' }),
    'That email already has a PupRoutine account.'
  );
});

test('firebaseAuthErrorMessage falls back to a generic retry message', () => {
  assert.equal(firebaseAuthErrorMessage(new Error('network')), 'Firebase could not finish that request. Try again.');
});

test('firebaseAuthErrorMessage explains recent login requirements for account deletion', () => {
  assert.equal(
    firebaseAuthErrorMessage({ code: 'auth/requires-recent-login' }),
    'Sign in again before deleting this account.'
  );
});

test('canRequestPasswordReset requires a valid-looking email address', () => {
  assert.equal(canRequestPasswordReset('gaurav@example.com'), true);
  assert.equal(canRequestPasswordReset('missing-at-symbol'), false);
  assert.equal(canRequestPasswordReset(''), false);
});
