import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsStore } from '../../src/platform/settings-store.js';
import { fakeArea } from '../../test-support/storage-area.js';

test('nothing stored: snippets are on at 140 (the defaults of a fresh install)', async () => {
  assert.deepEqual(await createSettingsStore(fakeArea()).get(), {
    saveSnippets: true,
    snippetLength: 140,
    theme: 'system',
  });
});

test('a stored value with a junk toggle reads as off; a junk length as 140', async () => {
  for (const bad of ['x', 5, null, { saveSnippets: 'yes' }, { saveSnippets: 1 }, {}]) {
    const s = createSettingsStore(fakeArea({ 'xmark.settings': bad }));
    assert.deepEqual(
      await s.get(),
      { saveSnippets: false, snippetLength: 140, theme: 'system' },
      String(bad),
    );
  }
});

test('set accepts only a boolean saveSnippets (and a numeric snippetLength) and returns new settings', async () => {
  const s = createSettingsStore(fakeArea());
  const off = { saveSnippets: false, snippetLength: 140, theme: 'system' };
  assert.deepEqual(await s.set({ saveSnippets: false, token: 'x' }), off);
  assert.deepEqual(await s.get(), off);
  assert.deepEqual(await s.set({ saveSnippets: 'yes' }), off);
  assert.deepEqual(await s.set(null), off);
});

test('clear removes stored settings so defaults return', async () => {
  const area = fakeArea({ 'xmark.settings': { saveSnippets: false, snippetLength: 60 } });
  const s = createSettingsStore(area);
  await s.clear();
  assert.deepEqual(await s.get(), { saveSnippets: true, snippetLength: 140, theme: 'system' });
  assert.equal('xmark.settings' in area.data, false);
});

test('set and clear are serialized: a clear issued after a set always wins', async () => {
  const data = {};
  const slow =
    (fn) =>
    async (...a) => {
      await new Promise((r) => setTimeout(r, 5));
      return fn(...a);
    };
  const area = {
    get: slow(async (k) => (k in data ? { [k]: structuredClone(data[k]) } : {})),
    set: slow(async (o) => void Object.assign(data, structuredClone(o))),
    remove: slow(async (k) => void [].concat(k).forEach((x) => delete data[x])),
  };
  const store = createSettingsStore(area);
  await Promise.all([store.set({ saveSnippets: false }), store.clear()]);
  assert.deepEqual(await store.get(), { saveSnippets: true, snippetLength: 140, theme: 'system' });
});

test('a failing write is reported as storage_full or storage_error', async () => {
  const area = {
    get: async () => ({}),
    set: async () => Promise.reject(Object.assign(new Error('x'), { name: 'QuotaExceededError' })),
    remove: async () => {},
  };
  await assert.rejects(
    createSettingsStore(area).set({ saveSnippets: true }),
    (e) => e.code === 'storage_full',
  );
  // the queue stays usable after a failure
  area.set = async () => {};
  assert.deepEqual(await createSettingsStore(area).set({ saveSnippets: true }), {
    saveSnippets: true,
    snippetLength: 140,
    theme: 'system',
  });
});

test('upgrade hands the raw stored value to the transform and writes at most once', async () => {
  const area = fakeArea({ 'xmark.settings': { saveSnippets: true } });
  const s = createSettingsStore(area);
  const seen = [];
  assert.equal(await s.upgrade((raw) => (seen.push(raw), { ...raw, snippetLength: 280 })), true);
  assert.deepEqual(seen, [{ saveSnippets: true }]);
  assert.equal(area.sets, 1);
  assert.deepEqual(area.data['xmark.settings'], { saveSnippets: true, snippetLength: 280 });
  assert.equal(await s.upgrade(() => null), false);
  assert.equal(area.sets, 1, 'null means no write');
  const empty = fakeArea();
  await createSettingsStore(empty).upgrade((raw) => (seen.push(raw), null));
  assert.equal(seen.at(-1), undefined, 'absent is undefined');
});

test('upgrade is serialized with set and clear', async () => {
  const area = fakeArea();
  const s = createSettingsStore(area);
  await Promise.all([
    s.upgrade(() => ({ saveSnippets: false, snippetLength: 280 })),
    s.set({ snippetLength: 60 }),
  ]);
  assert.deepEqual(await s.get(), { saveSnippets: false, snippetLength: 60, theme: 'system' });
  await Promise.all([
    s.clear(),
    s.upgrade((raw) => (raw === undefined ? { saveSnippets: false } : null)),
  ]);
  assert.deepEqual(area.data['xmark.settings'], { saveSnippets: false });
});

test('a failing upgrade write is reported as a storage error and the queue stays usable', async () => {
  const area = fakeArea({}, { failSet: new Error('x'), failOnce: true });
  const s = createSettingsStore(area);
  await assert.rejects(
    s.upgrade(() => ({ saveSnippets: false })),
    (e) => e.code === 'storage_error',
  );
  assert.deepEqual(await s.get(), { saveSnippets: true, snippetLength: 140, theme: 'system' });
});
