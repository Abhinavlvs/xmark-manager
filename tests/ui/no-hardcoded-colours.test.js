import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Colours live in two places only: the token blocks of src/ui/theme.css (lines that declare a
// custom property) and the PALETTES object of src/content/styles.js. Everything else uses them,
// so light and dark can never drift apart.
const SRC = fileURLToPath(new URL('../../src/', import.meta.url));
const THEME = 'ui/theme.css';
const CONTENT_STYLES = 'content/styles.js';

const COLOUR = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|(?<![\w-])(white|black)(?![\w-])/i;
const JS_COLOUR = /['"`]#[0-9a-f]{3,8}['"`]|\brgba?\(|\bhsla?\(/i;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.(css|js|html)$/.test(path)) yield path;
  }
}

const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Lines that are allowed to hold a colour value in `file`. */
function allowed(file, line) {
  // Masks use only the alpha channel, so their colour is theme-neutral.
  if (/mask-image:/.test(line)) return true;
  if (file === THEME) return /^\s*--[\w-]+\s*:/.test(line);
  return false;
}

function withoutPalettes(text) {
  const start = text.indexOf('const PALETTES = {');
  assert.ok(start >= 0, 'content styles declare PALETTES');
  const end = text.indexOf('\n  };', start);
  return text.slice(0, start) + text.slice(end + 5);
}

test('no hard-coded colour outside the token blocks and the content palettes', async () => {
  const offenders = [];
  for await (const path of walk(SRC)) {
    const file = relative(SRC, path);
    let text = stripComments(await readFile(path, 'utf8'));
    if (file === CONTENT_STYLES) text = withoutPalettes(text);
    const pattern = file.endsWith('.js') && file !== CONTENT_STYLES ? JS_COLOUR : COLOUR;
    text.split('\n').forEach((line, i) => {
      if (pattern.test(line) && !allowed(file, line))
        offenders.push(`${file}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(offenders, []);
});

test('the scanner catches the kinds of colour it bans (fixtures)', () => {
  for (const line of [
    '  color: #fff;',
    'box-shadow: 0 0 1px rgba(0, 0, 0, 0.5);',
    'color: white;',
  ]) {
    assert.ok(COLOUR.test(line) && !allowed('ui/components.css', line), line);
  }
  assert.ok(JS_COLOUR.test("fill: '#1d9bf0'"));
  assert.equal(COLOUR.test('white-space: nowrap;'), false);
  assert.equal(JS_COLOUR.test("href: '#folders'"), false);
  assert.ok(allowed(THEME, '  --bg: #000000;'));
  assert.equal(allowed(THEME, '  color: #fff;'), false);
});
