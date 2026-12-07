import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// The composition roots are not loaded in tests (they need the browser API); pin their wiring.
const read = (path) => readFile(new URL(`../../src/${path}`, import.meta.url), 'utf8');

for (const [root, factory] of [['popup/popup.js', 'createApp(']]) {
  test(`${root} applies the stored Appearance to <html> before building the page`, async () => {
    const code = await read(root);
    assert.match(code, /import \{[^}]*\bloadTheme\b[^}]*\} from '\.\.\/ui\/theme\.js'/);
    const call = code.indexOf('loadTheme(client, document.documentElement)');
    assert.ok(call > 0, 'calls loadTheme on the document element');
    assert.ok(call < code.indexOf(factory), 'before the page is built');
  });
}

test('the options app reads the stored theme on start, before routing (no extra request)', async () => {
  const app = await read('options/app.js');
  const start = app.indexOf('themeState.load();');
  assert.ok(start > 0 && start < app.indexOf('router.start();'));
  assert.doesNotMatch(await read('options/options.js'), /loadTheme\(/);
});

test('the options page hands the Appearance section a way to apply a choice at once', async () => {
  const code = await read('options/options.js');
  assert.match(code, /applyTheme: \(theme\) => applyTheme\(document\.documentElement, theme\)/);
});

for (const page of ['popup/popup.html', 'options/options.html']) {
  test(`${page} loads theme.css first, so System needs no script and does not flash`, async () => {
    const html = await read(page);
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(sheets[0], '../ui/theme.css');
    assert.doesNotMatch(html, /data-theme/);
  });
}

test('the options page loads the Appearance styles', async () => {
  assert.match(await read('options/options.html'), /href="appearance\.css"/);
});
