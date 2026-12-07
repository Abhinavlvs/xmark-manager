import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent, resetContent, fire, tick } from '../../test-support/content.js';
import { setup } from '../../test-support/panel-setup.js';

afterEach(() => {
  globalThis.__xmark?.stop?.();
  resetContent();
});

const util = async () => (await loadContent(['dom-util.js'])).xmark;

test('X Default (white) is light; Dim and Lights out are dark', async () => {
  const { classifyBackground } = await util();
  assert.equal(classifyBackground('rgb(255, 255, 255)'), 'light');
  assert.equal(classifyBackground('rgb(21, 32, 43)'), 'dark'); // Dim #15202b
  assert.equal(classifyBackground('rgb(0, 0, 0)'), 'dark'); // Lights out #000000
});

test('the threshold sits where black and white text contrast equally (luminance 0.179)', async () => {
  const { classifyBackground } = await util();
  assert.equal(classifyBackground('rgb(119, 119, 119)'), 'light'); // L 0.184
  assert.equal(classifyBackground('rgb(116, 116, 116)'), 'dark'); // L 0.175
  assert.equal(classifyBackground('rgb(247, 249, 249)'), 'light');
  assert.equal(classifyBackground('rgb(22, 24, 28)'), 'dark');
});

test('rgba, the space syntax and alpha percentages are understood', async () => {
  const { classifyBackground } = await util();
  assert.equal(classifyBackground('rgba(255, 255, 255, 1)'), 'light');
  assert.equal(classifyBackground('rgba(255, 255, 255, 0.5)'), 'light');
  assert.equal(classifyBackground('rgb(255 255 255)'), 'light');
  assert.equal(classifyBackground('rgb(0 0 0 / 0.8)'), 'dark');
  assert.equal(classifyBackground('  RGB(0, 0, 0)  '), 'dark');
});

test('transparent and unreadable values cannot be judged (null)', async () => {
  const { classifyBackground } = await util();
  for (const value of [
    'rgba(0, 0, 0, 0)',
    'rgb(0 0 0 / 0)',
    'rgb(255 255 255 / 0%)',
    'transparent',
    '',
    'not a colour',
    'rgb(1, 2)',
    'rgb(a, b, c)',
    '#ffffff',
    'color(srgb 1 1 1)',
    null,
    undefined,
    42,
    {},
  ]) {
    assert.equal(classifyBackground(value), null, String(value));
  }
});

/** A fake document that records every property read on the computed style. */
function fakeDoc(background, { throws = false } = {}) {
  const reads = [];
  const targets = [];
  const body = { tag: 'body' };
  const doc = {
    body,
    defaultView: {
      getComputedStyle(el) {
        if (throws) throw new Error('nope');
        targets.push(el);
        return new Proxy(
          { backgroundColor: background },
          { get: (t, key) => (reads.push(key), t[key]) },
        );
      },
    },
  };
  return { doc, reads, targets, body };
}

test('pageTheme reads only the background colour of document.body', async () => {
  const { pageTheme } = await util();
  const light = fakeDoc('rgb(255, 255, 255)');
  assert.equal(pageTheme(light.doc), 'light');
  assert.deepEqual(light.reads, ['backgroundColor']);
  assert.deepEqual(light.targets, [light.body]);
  assert.equal(pageTheme(fakeDoc('rgb(21, 32, 43)').doc), 'dark');
});

test('pageTheme falls back to dark (the look before themes) when unsure or failing', async () => {
  const { pageTheme } = await util();
  assert.equal(pageTheme(fakeDoc('rgba(0, 0, 0, 0)').doc), 'dark');
  assert.equal(pageTheme(fakeDoc('weird').doc), 'dark');
  assert.equal(pageTheme(fakeDoc('', { throws: true }).doc), 'dark');
  assert.equal(pageTheme({ body: null, defaultView: null }), 'dark');
});

/** Stub the page's rendered background; returns a counter of probes. */
function stubBackground(window, initial) {
  const state = { color: initial, probes: 0 };
  window.getComputedStyle = () => {
    state.probes += 1;
    return { backgroundColor: state.color };
  };
  return state;
}

test('buttons follow X: light on a white page, probed once per batch, not once per post', async () => {
  let bg;
  const { api } = await setup({
    beforeStart: ({ window }) => (bg = stubBackground(window, 'rgb(255, 255, 255)')),
  });
  assert.equal(api(0).button.getAttribute('data-theme'), 'light');
  assert.equal(api(1).button.getAttribute('data-theme'), 'light');
  assert.equal(bg.probes, 1);
});

test('window focus re-checks the page and repaints every button', async () => {
  let bg;
  const { api, window } = await setup({
    beforeStart: ({ window: w }) => (bg = stubBackground(w, 'rgb(0, 0, 0)')),
  });
  assert.equal(api(0).button.getAttribute('data-theme'), 'dark');
  bg.color = 'rgb(255, 255, 255)';
  fire(window, window, 'focus', { bubbles: false });
  assert.equal(api(0).button.getAttribute('data-theme'), 'light');
  assert.equal(api(1).button.getAttribute('data-theme'), 'light');
});

test('stop removes the focus listener', async () => {
  let bg;
  const { api, window, xmark } = await setup({
    beforeStart: ({ window: w }) => (bg = stubBackground(w, 'rgb(0, 0, 0)')),
  });
  xmark.stop();
  bg.color = 'rgb(255, 255, 255)';
  const before = bg.probes;
  fire(window, window, 'focus', { bubbles: false });
  assert.equal(bg.probes, before);
  assert.equal(api(0).button.getAttribute('data-theme'), 'dark');
});

test('opening the panel re-checks: the panel and its button take the current look', async () => {
  let bg;
  const { open } = await setup({
    beforeStart: ({ window }) => (bg = stubBackground(window, 'rgb(0, 0, 0)')),
  });
  bg.color = 'rgb(255, 255, 255)';
  const a = await open();
  assert.equal(a.panel().getAttribute('data-theme'), 'light');
  assert.equal(a.button.getAttribute('data-theme'), 'light');
  fire(globalThis.window, a.button, 'click');
  await tick();
  bg.color = 'rgb(21, 32, 43)';
  const b = await open();
  assert.equal(b.panel().getAttribute('data-theme'), 'dark');
});

test('without a readable background the on-page UI stays dark', async () => {
  const { open } = await setup();
  const a = await open();
  assert.equal(a.button.getAttribute('data-theme'), 'dark');
  assert.equal(a.panel().getAttribute('data-theme'), 'dark');
});
