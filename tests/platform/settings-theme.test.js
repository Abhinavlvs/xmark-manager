import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsStore } from '../../src/platform/settings-store.js';
import { createHandlers } from '../../src/background/handlers.js';
import { createInstallHandler } from '../../src/background/on-installed.js';
import { MSG } from '../../src/platform/messages.js';
import { THEMES, THEME_DEFAULT, coerceTheme, isTheme } from '../../src/core/theme.js';
import { fakeArea } from '../../test-support/storage-area.js';

const KEY = 'xmark.settings';

test('the theme values are system, light and dark; system is the default', () => {
  assert.deepEqual([...THEMES], ['system', 'light', 'dark']);
  assert.equal(THEME_DEFAULT, 'system');
  for (const t of THEMES) assert.equal(coerceTheme(t), t);
  for (const bad of [undefined, null, '', 'Light', 'DARK', 'dim', 1, true, {}, ['dark']]) {
    assert.equal(coerceTheme(bad), 'system', String(bad));
    assert.equal(isTheme(bad), false, String(bad));
  }
});

test('nothing stored reads as system; a stored unknown theme reads as system', async () => {
  assert.equal((await createSettingsStore(fakeArea()).get()).theme, 'system');
  for (const bad of ['blue', 5, null, 'Dark']) {
    const s = createSettingsStore(fakeArea({ [KEY]: { saveSnippets: true, theme: bad } }));
    assert.equal((await s.get()).theme, 'system', String(bad));
  }
  const s = createSettingsStore(fakeArea({ [KEY]: { saveSnippets: true, theme: 'light' } }));
  assert.equal((await s.get()).theme, 'light');
});

test('set stores a known theme, ignores an unknown one and keeps the other settings', async () => {
  const area = fakeArea({ [KEY]: { saveSnippets: false, snippetLength: 60 } });
  const s = createSettingsStore(area);
  assert.deepEqual(await s.set({ theme: 'dark' }), {
    saveSnippets: false,
    snippetLength: 60,
    theme: 'dark',
  });
  assert.equal(area.data[KEY].theme, 'dark');
  assert.equal((await s.set({ theme: 'sepia' })).theme, 'dark');
  assert.equal((await s.set({ saveSnippets: true })).theme, 'dark');
  assert.equal((await s.set({ theme: 'system' })).theme, 'system');
});

test('clear (delete all local data) returns the theme to system', async () => {
  const s = createSettingsStore(fakeArea({ [KEY]: { theme: 'light' } }));
  await s.clear();
  assert.equal((await s.get()).theme, 'system');
});

test('the 0.1.0 update migration keeps a stored theme and does not invent one', async () => {
  const UPDATE = { reason: 'update', previousVersion: '0.1.0' };
  const empty = fakeArea();
  await createInstallHandler({ settings: createSettingsStore(empty) })(UPDATE);
  assert.deepEqual(empty.data[KEY], { saveSnippets: false, snippetLength: 280 });
  const themed = fakeArea({ [KEY]: { theme: 'light' } });
  const settings = createSettingsStore(themed);
  assert.equal(await createInstallHandler({ settings })(UPDATE), 'migrated');
  assert.deepEqual(themed.data[KEY], { theme: 'light', saveSnippets: false, snippetLength: 280 });
  assert.deepEqual(await settings.get(), {
    saveSnippets: false,
    snippetLength: 280,
    theme: 'light',
  });
});

function handlers(initial = {}) {
  const area = fakeArea(initial);
  const handle = createHandlers({ repo: {}, settings: createSettingsStore(area) });
  return { area, handle };
}

test('SET_SETTINGS from an extension page stores the theme; GET_SETTINGS returns it', async () => {
  const { handle } = handlers();
  const ext = { origin: 'extension' };
  for (const theme of THEMES) {
    const res = await handle({ type: MSG.SET_SETTINGS, payload: { theme } }, ext);
    assert.equal(res.ok, true);
    assert.equal(res.data.theme, theme);
    assert.equal((await handle({ type: MSG.GET_SETTINGS }, ext)).data.theme, theme);
  }
});

test('SET_SETTINGS refuses an unknown theme with bad_payload and changes nothing', async () => {
  const { handle, area } = handlers({ [KEY]: { theme: 'dark' } });
  for (const bad of ['sepia', '', 'Light', 1, null, true, {}, ['dark']]) {
    const res = await handle(
      { type: MSG.SET_SETTINGS, payload: { theme: bad } },
      { origin: 'extension' },
    );
    assert.deepEqual(res, { ok: false, error: 'bad_payload' }, String(bad));
  }
  assert.equal(area.data[KEY].theme, 'dark');
});

test('the reduced GET_SETTINGS answer for content scripts never carries the theme', async () => {
  const { handle } = handlers({ [KEY]: { saveSnippets: true, snippetLength: 90, theme: 'light' } });
  const res = await handle({ type: MSG.GET_SETTINGS }, { origin: 'content' });
  assert.deepEqual(res, { ok: true, data: { saveSnippets: true, snippetLength: 90 } });
});
