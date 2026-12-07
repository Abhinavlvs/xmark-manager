import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDom, fakeClient, click, settle, textOf } from '../../../test-support/dom.js';
import { MSG } from '../../../src/platform/messages.js';
import { createThemeState } from '../../../src/options/theme-state.js';
import { createThemeToggle } from '../../../src/options/components/theme-toggle.js';
import { createAppearanceSection } from '../../../src/options/sections/appearance.js';

/** A fake matchMedia('(prefers-color-scheme: light)') the test can flip. */
function fakeMedia(matches = false) {
  const listeners = [];
  return {
    matches,
    addEventListener: (type, fn) => type === 'change' && listeners.push(fn),
    flip(next) {
      this.matches = next;
      listeners.forEach((fn) => fn());
    },
  };
}

async function setup({ theme = 'system', light = false, setFails = false } = {}) {
  const ctx = makeDom();
  const announced = [];
  const applied = [];
  const client = fakeClient({
    [MSG.GET_SETTINGS]: { saveSnippets: true, theme },
    [MSG.SET_SETTINGS]: (p) => {
      if (setFails) throw new Error('storage_error');
      return { theme: p.theme };
    },
  });
  const media = fakeMedia(light);
  const themeState = createThemeState({ client, applyTheme: (t) => applied.push(t), media });
  const announce = (t) => announced.push(t);
  const toggle = createThemeToggle(ctx.dom, { themeState, announce });
  const appearance = createAppearanceSection(ctx.dom, { announce, themeState });
  ctx.document.body.append(toggle.alert, toggle.element, appearance.element);
  await themeState.load();
  const button = toggle.element;
  const icon = () => button.querySelector('svg path').getAttribute('d');
  const checked = () =>
    [...appearance.element.querySelectorAll('input[type="radio"]')].find((r) => r.checked)?.value;
  return { ...ctx, client, media, themeState, toggle, button, icon, checked, announced, applied };
}

const { createIcon } = await import('../../../src/ui/icons.js');
const pathOf = (doc, name) => createIcon(doc, name).querySelector('path').getAttribute('d');

test('a native button (Enter and Space activate it) with the target size class and a label', async () => {
  const { button } = await setup({ theme: 'dark' });
  assert.equal(button.tagName, 'BUTTON');
  assert.equal(button.getAttribute('type'), 'button');
  assert.equal(button.hasAttribute('tabindex'), false);
  assert.ok(button.classList.contains('btn') && button.classList.contains('theme-toggle'));
  assert.equal(button.getAttribute('aria-label'), 'Switch to light theme');
  assert.equal(button.getAttribute('title'), 'Switch to light theme');
  assert.equal(button.querySelector('svg').getAttribute('aria-hidden'), 'true');
});

test('dark shows a moon; light shows a sun; the label names the other theme', async () => {
  const dark = await setup({ theme: 'dark' });
  assert.equal(dark.icon(), pathOf(dark.document, 'moon'));
  const light = await setup({ theme: 'light' });
  assert.equal(light.icon(), pathOf(light.document, 'sun'));
  assert.equal(light.button.getAttribute('aria-label'), 'Switch to dark theme');
});

test('with System the icon follows the device and changes when the device does', async () => {
  const t = await setup({ theme: 'system', light: true });
  assert.equal(t.icon(), pathOf(t.document, 'sun'));
  t.media.flip(false);
  assert.equal(t.icon(), pathOf(t.document, 'moon'));
  assert.equal(t.button.getAttribute('aria-label'), 'Switch to light theme');
  assert.equal(t.checked(), 'system');
});

test('a click saves the opposite explicit choice, applies it and announces it', async () => {
  const t = await setup({ theme: 'dark' });
  click(t.window, t.button);
  await settle();
  assert.deepEqual(t.client.calls.at(-1), { type: MSG.SET_SETTINGS, payload: { theme: 'light' } });
  assert.deepEqual(t.applied, ['dark', 'light']);
  assert.deepEqual(t.announced, ['Theme set to Light.']);
  assert.equal(t.icon(), pathOf(t.document, 'sun'));
  click(t.window, t.button);
  await settle();
  assert.deepEqual(t.announced.at(-1), 'Theme set to Dark.');
  assert.equal(t.checked(), 'dark');
});

test('from System (device dark) a click picks Light and the radios follow', async () => {
  const t = await setup({ theme: 'system', light: false });
  click(t.window, t.button);
  await settle();
  assert.equal(t.checked(), 'light');
  assert.equal(t.themeState.get().choice, 'light');
});

test('choosing a radio repaints the toggle at once', async () => {
  const t = await setup({ theme: 'dark' });
  const radio = t.document.querySelector('#theme-light');
  radio.checked = true;
  radio.dispatchEvent(new t.window.Event('change', { bubbles: true }));
  assert.equal(t.icon(), pathOf(t.document, 'sun'));
  await settle();
  assert.deepEqual(t.announced, ['Appearance set to Light.']);
});

test('a failed save rolls the toggle, the radios and the page back and shows an alert', async () => {
  const t = await setup({ theme: 'dark', setFails: true });
  click(t.window, t.button);
  await settle();
  assert.equal(t.icon(), pathOf(t.document, 'moon'));
  assert.equal(t.checked(), 'dark');
  assert.deepEqual(t.applied, ['dark', 'light', 'dark']);
  assert.deepEqual(t.announced, []);
  const alert = t.toggle.alert;
  assert.equal(alert.getAttribute('role'), 'alert');
  assert.equal(alert.hidden, false);
  assert.match(textOf(alert), /Could not save the theme/);
});

test('the label and tooltip say nothing about x.com (the on-page UI follows X)', async () => {
  const { button } = await setup({ theme: 'light' });
  assert.doesNotMatch(button.getAttribute('title'), /x\.com|\bX\b/);
});

test('theme state: an unreadable setting resolves false and stays on System', async () => {
  const state = createThemeState({
    client: {
      request: async () => {
        throw new Error('unavailable');
      },
    },
  });
  assert.equal(await state.load(), false);
  assert.deepEqual(state.get(), { choice: 'system', effective: 'dark' });
  assert.equal(await state.choose('system'), 'same');
});
