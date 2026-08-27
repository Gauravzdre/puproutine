const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));
}

test('app config has store identifiers and monotonic native build numbers', () => {
  const { expo } = readJson('app.json');

  assert.equal(expo.ios.bundleIdentifier, 'com.gauravzdre.puproutine');
  assert.equal(expo.android.package, 'com.gauravzdre.puproutine');
  assert.match(expo.ios.buildNumber, /^\d+$/);
  assert.equal(Number.isInteger(expo.android.versionCode), true);
  assert.ok(expo.android.versionCode >= 1);
});

test('app config declares minimal native permissions for a routine tracker', () => {
  const { expo } = readJson('app.json');

  assert.deepEqual(expo.android.permissions, []);
  assert.deepEqual(expo.ios.infoPlist.UIBackgroundModes, []);
});

test('eas config has development, preview, and production store build profiles', () => {
  const eas = readJson('eas.json');

  assert.equal(eas.build.development.developmentClient, true);
  assert.equal(eas.build.preview.distribution, 'internal');
  assert.equal(eas.build.production.android.buildType, 'app-bundle');
  assert.equal(eas.build.production.ios.autoIncrement, true);
});

test('store launch legal documents exist for review links', () => {
  assert.equal(fs.existsSync(path.join(root, 'docs/legal/privacy-policy.md')), true);
  assert.equal(fs.existsSync(path.join(root, 'docs/legal/terms-of-service.md')), true);
  assert.equal(fs.existsSync(path.join(root, 'docs/store/store-listing.md')), true);
});
