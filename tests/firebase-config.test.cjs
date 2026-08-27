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

const { getFirebaseConfig } = require(path.join(root, 'src/firebase/config.ts'));

test('getFirebaseConfig maps Expo public env values to Firebase config', () => {
  const config = getFirebaseConfig({
    EXPO_PUBLIC_FIREBASE_API_KEY: 'api-key',
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'app.firebaseapp.com',
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'project-id',
    EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'app.firebasestorage.app',
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: 'sender-id',
    EXPO_PUBLIC_FIREBASE_APP_ID: 'app-id',
    EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID: 'measurement-id',
  });

  assert.deepEqual(config, {
    apiKey: 'api-key',
    authDomain: 'app.firebaseapp.com',
    projectId: 'project-id',
    storageBucket: 'app.firebasestorage.app',
    messagingSenderId: 'sender-id',
    appId: 'app-id',
    measurementId: 'measurement-id',
  });
});

test('getFirebaseConfig throws a clear error when required config is missing', () => {
  assert.throws(
    () =>
      getFirebaseConfig({
        EXPO_PUBLIC_FIREBASE_API_KEY: 'api-key',
      }),
    /Missing Firebase config: EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN/
  );
});
