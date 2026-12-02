import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { contrast, over, parseColor } from '../../test-support/contrast.js';

const css = await readFile(new URL('../../src/ui/theme.css', import.meta.url), 'utf8');

/** Custom properties declared in the first `{...}` after `marker` (no nested braces inside). */
function tokens(marker) {
  const start = css.indexOf(marker);
  assert.ok(start >= 0, `${marker} exists`);
  const open = css.indexOf('{', start + marker.length - 1);
  const body = css.slice(open + 1, css.indexOf('}', open));
  const out = {};
  for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    out[name] = value.trim();
  }
  return out;
}

const DARK = tokens(':root {');
const LIGHT_SYSTEM = tokens(":root:not([data-theme='dark']) {");
const LIGHT_FORCED = tokens(":root[data-theme='light'] {");
const THEMES = { dark: DARK, light: LIGHT_FORCED };
const COLOR_TOKENS = Object.keys(DARK).filter((k) => /^(#|rgb)/.test(DARK[k]));

test('the System light block (prefers-color-scheme) and the forced Light block are identical', () => {
  assert.deepEqual(LIGHT_SYSTEM, LIGHT_FORCED);
  assert.match(
    css,
    /@media \(prefers-color-scheme: light\) \{\s*:root:not\(\[data-theme='dark'\]\)/,
  );
});

test('both themes define every colour token, and light redefines all of them', () => {
  assert.ok(COLOR_TOKENS.length >= 20);
  for (const name of [...COLOR_TOKENS, '--select-arrow']) {
    assert.ok(LIGHT_FORCED[name], `light defines ${name}`);
  }
  for (const theme of Object.values(THEMES)) {
    for (const name of COLOR_TOKENS) parseColor(theme[name]);
  }
});

test('the light palette is modelled on X light: page, surface, border, text and muted', () => {
  assert.equal(LIGHT_FORCED['--bg'], '#ffffff');
  assert.equal(LIGHT_FORCED['--surface'], '#f7f9f9');
  assert.equal(LIGHT_FORCED['--border'], '#cfd9de');
  assert.equal(LIGHT_FORCED['--text'], '#0f1419');
  assert.equal(LIGHT_FORCED['--muted'], '#536471');
  assert.equal(DARK['--bg'], '#000000');
  assert.equal(DARK['--text'], '#e7e9ea');
});

/** Every text and control colour pair the UI draws, with its WCAG AA minimum. */
function pairs(t) {
  const c = (name) => t[`--${name}`];
  const pages = { bg: c('bg'), surface: c('surface') };
  const out = [];
  const text = (label, fg, bg) => out.push({ label, fg, bg, min: 4.5 });
  const ui = (label, fg, bg) => out.push({ label, fg, bg, min: 3 });
  for (const [where, page] of Object.entries(pages)) {
    const hovered = over(c('hover'), page);
    text(`text on ${where}`, c('text'), page);
    text(`text on hovered ${where}`, c('text'), hovered);
    text(`muted on ${where}`, c('muted'), page);
    text(`accent (links, tags) on ${where}`, c('accent'), page);
    text(`accent on accent-soft over ${where}`, c('accent'), over(c('accent-soft'), page));
    text(`danger on ${where}`, c('danger'), page);
    text(`danger on danger-soft over ${where}`, c('danger'), over(c('danger-soft'), page));
    text(`success on ${where}`, c('success'), page);
    text(`success on success-soft over ${where}`, c('success'), over(c('success-soft'), page));
    text(`disabled text on ${where}`, c('disabled-text'), page);
    // Selected chip: inverted colours; hovered it is drawn at opacity 0.9 over the page.
    text(`selected chip on ${where}`, c('bg'), c('text'));
    text(`hovered selected chip on ${where}`, over(c('bg'), page, 0.9), over(c('text'), page, 0.9));
    text(`chip count (opacity 0.7) on ${where}`, over(c('text'), page, 0.7), page);
    ui(`focus ring on ${where}`, c('accent'), page);
    ui(`switch track (off) on ${where}`, c('muted'), page);
  }
  text('muted (inactive tab) on hovered bg', c('muted'), over(c('hover'), c('bg')));
  text('selected chip count', over(c('bg'), c('text'), 0.7), c('text'));
  text('on-accent on primary button / snackbar', c('on-accent'), c('accent-strong'));
  text('on-accent on hovered primary / snackbar button', c('on-accent'), c('accent-strong-hover'));
  text('on-accent on danger button', c('on-accent'), c('danger-strong'));
  text('on-accent on hovered danger button', c('on-accent'), c('danger-strong-hover'));
  text('disabled button label', c('disabled-text'), c('disabled-bg'));
  ui('snackbar focus ring', c('on-accent'), c('accent-strong'));
  ui('switch knob on the off track', c('knob'), c('muted'));
  ui('switch knob on the on track', c('knob'), c('accent-strong'));
  return out;
}

for (const [name, theme] of Object.entries(THEMES)) {
  test(`${name} theme: every text pair is at least 4.5:1 and every control at least 3:1`, () => {
    const failures = pairs(theme)
      .map((p) => ({ ...p, ratio: contrast(p.fg, p.bg) }))
      .filter((p) => p.ratio < p.min)
      .map((p) => `${p.label}: ${p.ratio.toFixed(2)} < ${p.min}`);
    assert.deepEqual(failures, []);
  });
}

test('the contrast helper matches known WCAG values', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(2), '21.00');
  assert.equal(contrast('#1d9bf0', '#ffffff').toFixed(2), '3.00');
  assert.equal(contrast('#777777', '#777777'), 1);
  assert.throws(() => parseColor('blue'));
});
