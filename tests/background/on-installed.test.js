import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createInstallHandler } from '../../src/background/on-installed.js';
import { createSettingsStore } from '../../src/platform/settings-store.js';
import { fakeArea } from '../../test-support/storage-area.js';

const KEY = 'xmark.settings';
const setup = (initial = {}, opts = {}) => {
  const area = fakeArea(initial, opts);
  const settings = createSettingsStore(area);
  return { area, settings, onInstalled: createInstallHandler({ settings }) };
};
const UPDATE = { reason: 'update', previousVersion: '0.1.0' };

test('fresh install: nothing is written and the new defaults apply (on, 140)', async () => {
  const t = setup();
  assert.equal(await t.onInstalled({ reason: 'install' }), 'skipped');
  assert.equal(t.area.sets, 0);
  assert.equal(KEY in t.area.data, false);
  assert.deepEqual(await t.settings.get(), {
    saveSnippets: true,
    snippetLength: 140,
    theme: 'system',
  });
});

test('update from 0.1.0 with nothing stored keeps snippets OFF at 280', async () => {
  const t = setup();
  assert.equal(await t.onInstalled(UPDATE), 'migrated');
  assert.deepEqual(t.area.data[KEY], { saveSnippets: false, snippetLength: 280 });
  assert.deepEqual(await t.settings.get(), {
    saveSnippets: false,
    snippetLength: 280,
    theme: 'system',
  });
});

test('update: stored toggle values are untouched', async () => {
  for (const stored of [
    { saveSnippets: true, snippetLength: 60 },
    { saveSnippets: false, snippetLength: 200 },
  ]) {
    const t = setup({ [KEY]: stored });
    assert.equal(await t.onInstalled(UPDATE), 'unchanged');
    assert.equal(t.area.sets, 0);
    assert.deepEqual(t.area.data[KEY], stored);
  }
});

test('update: stored settings without a length get 280 and keep their toggle', async () => {
  for (const saveSnippets of [true, false]) {
    const t = setup({ [KEY]: { saveSnippets } });
    assert.equal(await t.onInstalled(UPDATE), 'migrated');
    assert.equal(t.area.sets, 1, 'one write');
    assert.deepEqual(t.area.data[KEY], { saveSnippets, snippetLength: 280 });
  }
});

test('a later update (from 0.1.1 or newer) never touches settings', async () => {
  const t = setup();
  assert.equal(await t.onInstalled({ reason: 'update', previousVersion: '0.1.1' }), 'skipped');
  assert.equal(await t.onInstalled({ reason: 'browser_update' }), 'skipped');
  assert.equal(t.area.sets, 0);
  assert.deepEqual(await t.settings.get(), {
    saveSnippets: true,
    snippetLength: 140,
    theme: 'system',
  });
});

test('the migration runs in the settings queue: a set issued after it is kept', async () => {
  const t = setup();
  const migrated = t.onInstalled(UPDATE);
  const set = t.settings.set({ saveSnippets: true });
  await Promise.all([migrated, set]);
  assert.deepEqual(t.area.data[KEY], { saveSnippets: true, snippetLength: 280, theme: 'system' });
});

test('a failing read or write never throws and never logs', async () => {
  const spies = ['log', 'warn', 'error', 'info', 'debug'].map((m) => mock.method(console, m));
  try {
    const failing = setup({}, { failSet: new Error('https://x.com/secret/status/1') });
    assert.equal(await failing.onInstalled(UPDATE), 'failed');
    const area = {
      get: async () => Promise.reject(new Error('read failed')),
      set: async () => {},
      remove: async () => {},
    };
    const unreadable = createInstallHandler({ settings: createSettingsStore(area) });
    assert.equal(await unreadable(UPDATE), 'failed');
    const broken = createInstallHandler({
      settings: {
        upgrade: () => {
          throw new Error('sync');
        },
      },
    });
    assert.equal(await broken(UPDATE), 'failed');
    // The queue stays usable afterwards.
    failing.area.state.failSet = null;
    assert.equal(await failing.onInstalled(UPDATE), 'migrated');
  } finally {
    for (const s of spies) {
      assert.equal(s.mock.callCount(), 0, 'nothing is logged');
      s.mock.restore();
    }
  }
});

test('junk details are ignored without throwing', async () => {
  const t = setup();
  for (const d of [undefined, null, 'update', 42, {}]) {
    assert.equal(await t.onInstalled(d), 'skipped');
  }
  assert.equal(t.area.sets, 0);
});
