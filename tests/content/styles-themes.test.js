import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent, resetContent } from '../../test-support/content.js';
import { contrast } from '../../test-support/contrast.js';

afterEach(() => resetContent());

const load = async () => (await loadContent(['dom-util.js', 'styles.js'])).xmark;

test('there are exactly two palettes with the same names', async () => {
  const { palettes } = await load();
  assert.deepEqual(Object.keys(palettes), ['dark', 'light']);
  assert.deepEqual(Object.keys(palettes.light), Object.keys(palettes.dark));
});

test('the light palette follows X Default and the dark one X Lights out', async () => {
  const { palettes } = await load();
  assert.equal(palettes.light.page, '#ffffff');
  assert.equal(palettes.light.text, '#0f1419');
  assert.equal(palettes.light.icon, '#536471');
  assert.equal(palettes.light.border, '#cfd9de');
  assert.equal(palettes.dark.page, '#000000');
  assert.equal(palettes.dark.text, '#e7e9ea');
  assert.equal(palettes.dark.icon, '#71767b');
});

test('button and panel styles carry both sets: dark by default, light under data-theme', async () => {
  const { styles, panelStyles, palettes } = await load();
  for (const [css, sel] of [
    [styles, '.xm-btn'],
    [panelStyles, '.xm-panel'],
  ]) {
    const dark = css.match(new RegExp(`\\${sel} \\{ (--xm-[^}]*)\\}`))[1];
    const light = css.match(new RegExp(`\\${sel}\\[data-theme="light"\\] \\{ ([^}]*)\\}`))[1];
    for (const [name, value] of Object.entries(palettes.dark)) {
      assert.ok(dark.includes(`--xm-${name}: ${value};`), `${sel} dark ${name}`);
    }
    for (const [name, value] of Object.entries(palettes.light)) {
      assert.ok(light.includes(`--xm-${name}: ${value};`), `${sel} light ${name}`);
    }
  }
});

test('every colour in the rules comes from a palette variable', async () => {
  const { styles, panelStyles } = await load();
  for (const css of [styles, panelStyles]) {
    const rules = css.replace(/[^\n]*\{ --xm-[^}]*\}/g, '');
    assert.doesNotMatch(rules, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  }
  assert.match(styles, /\.xm-badge-dot \{ fill: var\(--xm-icon-active\)/);
  assert.match(styles, /\.xm-badge-tick \{ fill: none; stroke: var\(--xm-on-fill\)/);
  assert.match(panelStyles, /\.xm-primary \{[^}]*background: var\(--xm-fill\)/);
  assert.match(panelStyles, /\.xm-hint \{[^}]*color: var\(--xm-muted\)/);
});

test('both palettes meet WCAG AA on their page (and the dark icon also on Dim)', async () => {
  const { palettes } = await load();
  const DIM = '#15202b';
  for (const [name, p] of Object.entries(palettes)) {
    const checks = [
      ['text', p.text, p.page, 4.5],
      ['muted (labels, hint)', p.muted, p.page, 4.5],
      ['danger', p.danger, p.page, 4.5],
      ['success', p.success, p.page, 4.5],
      ['Save label', p['on-fill'], p.fill, 4.5],
      ['hovered Save label', p['on-fill'], p['fill-hover'], 4.5],
      ['disabled Save label', p['disabled-text'], p['disabled-bg'], 4.5],
      ['XM icon', p.icon, p.page, 3],
      ['XM icon active (X blue)', p['icon-active'], p.page, 3],
      ['focus ring', p.focus, p.page, 3],
    ];
    if (name === 'dark') checks.push(['XM icon on Dim', p.icon, DIM, 3]);
    for (const [label, fg, bg, min] of checks) {
      const ratio = contrast(fg, bg);
      assert.ok(ratio >= min, `${name} ${label}: ${ratio.toFixed(2)} < ${min}`);
    }
  }
});
