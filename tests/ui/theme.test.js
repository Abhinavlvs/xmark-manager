import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDom, fakeClient } from '../../test-support/dom.js';
import { MSG } from '../../src/platform/messages.js';
import { applyTheme, loadTheme } from '../../src/ui/theme.js';

test('light and dark set data-theme on the root; system removes it', () => {
  const { document } = makeDom();
  const root = document.documentElement;
  assert.equal(applyTheme(root, 'light'), 'light');
  assert.equal(root.getAttribute('data-theme'), 'light');
  assert.equal(applyTheme(root, 'dark'), 'dark');
  assert.equal(root.getAttribute('data-theme'), 'dark');
  assert.equal(applyTheme(root, 'system'), 'system');
  assert.equal(root.hasAttribute('data-theme'), false);
});

test('an unknown value is treated as system', () => {
  const { document } = makeDom();
  const root = document.documentElement;
  applyTheme(root, 'dark');
  for (const bad of ['sepia', undefined, null, 3]) {
    assert.equal(applyTheme(root, bad), 'system');
    assert.equal(root.hasAttribute('data-theme'), false);
  }
});

test('loadTheme applies the stored setting', async () => {
  const { document } = makeDom();
  const client = fakeClient({ [MSG.GET_SETTINGS]: { saveSnippets: true, theme: 'light' } });
  assert.equal(await loadTheme(client, document.documentElement), 'light');
  assert.equal(document.documentElement.getAttribute('data-theme'), 'light');
  assert.deepEqual(
    client.calls.map((c) => c.type),
    [MSG.GET_SETTINGS],
  );
});

test('loadTheme follows the device when the settings cannot be read', async () => {
  const { document } = makeDom();
  document.documentElement.setAttribute('data-theme', 'dark');
  const client = {
    request: async () => {
      throw new Error('unavailable');
    },
  };
  assert.equal(await loadTheme(client, document.documentElement), 'system');
  assert.equal(document.documentElement.hasAttribute('data-theme'), false);
});
