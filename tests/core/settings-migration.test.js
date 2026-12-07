import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGACY_SETTINGS,
  DEFAULTS_CHANGED_IN,
  compareVersions,
  needsLegacyDefaults,
  withLegacyDefaults,
} from '../../src/core/settings-migration.js';

test('the legacy settings are the 0.1.0 behaviour: snippets off, 280 characters', () => {
  assert.deepEqual(LEGACY_SETTINGS, { saveSnippets: false, snippetLength: 280 });
  assert.equal(Object.isFrozen(LEGACY_SETTINGS), true);
  assert.equal(DEFAULTS_CHANGED_IN, '0.1.1');
});

test('compareVersions orders dotted numeric versions', () => {
  const table = [
    ['0.1.0', '0.1.1', -1],
    ['0.1.1', '0.1.1', 0],
    ['0.1.2', '0.1.1', 1],
    ['0.1', '0.1.0', 0],
    ['0.9.9', '0.10.0', -1],
    ['1.0.0', '0.1.1', 1],
  ];
  for (const [a, b, want] of table) assert.equal(compareVersions(a, b), want, `${a} vs ${b}`);
});

test('only an update from a version before 0.1.1 needs the legacy defaults', () => {
  const yes = [
    { reason: 'update', previousVersion: '0.1.0' },
    { reason: 'update', previousVersion: '0.0.9' },
    // unknown previous version: keep the old, more private behaviour
    { reason: 'update' },
    { reason: 'update', previousVersion: '' },
    { reason: 'update', previousVersion: 'beta' },
    { reason: 'update', previousVersion: 7 },
  ];
  const no = [
    { reason: 'install' },
    { reason: 'install', previousVersion: '0.1.0' },
    { reason: 'update', previousVersion: '0.1.1' },
    { reason: 'update', previousVersion: '0.2.0' },
    { reason: 'browser_update' },
    { reason: 'chrome_update' },
    { reason: 'shared_module_update' },
    undefined,
    null,
    'update',
    {},
  ];
  for (const d of yes) assert.equal(needsLegacyDefaults(d), true, JSON.stringify(d));
  for (const d of no) assert.equal(needsLegacyDefaults(d), false, JSON.stringify(d));
});

test('nothing stored: the legacy settings are written', () => {
  assert.deepEqual(withLegacyDefaults(undefined), { saveSnippets: false, snippetLength: 280 });
});

test('stored settings without a length get 280 and keep their toggle', () => {
  assert.deepEqual(withLegacyDefaults({ saveSnippets: true }), {
    saveSnippets: true,
    snippetLength: 280,
  });
  assert.deepEqual(withLegacyDefaults({ saveSnippets: false }), {
    saveSnippets: false,
    snippetLength: 280,
  });
});

test('explicit stored values are never overwritten', () => {
  for (const kept of [
    { saveSnippets: true, snippetLength: 60 },
    { saveSnippets: false, snippetLength: 280 },
    { saveSnippets: true, snippetLength: 280 },
    { saveSnippets: false, snippetLength: 35 },
  ]) {
    assert.equal(withLegacyDefaults(kept), null, JSON.stringify(kept));
  }
});

test('a stored value that is not a valid boolean or number takes the legacy value', () => {
  assert.deepEqual(withLegacyDefaults({ saveSnippets: 'yes', snippetLength: 60 }), {
    saveSnippets: false,
    snippetLength: 60,
  });
  assert.deepEqual(withLegacyDefaults({ saveSnippets: true, snippetLength: NaN }), {
    saveSnippets: true,
    snippetLength: 280,
  });
  for (const junk of [null, 'x', 5, []]) {
    assert.deepEqual(withLegacyDefaults(junk), { saveSnippets: false, snippetLength: 280 });
  }
});

test('the input is not mutated and unknown keys are kept', () => {
  const raw = Object.freeze({ saveSnippets: true, other: 1 });
  assert.deepEqual(withLegacyDefaults(raw), { saveSnippets: true, other: 1, snippetLength: 280 });
});
