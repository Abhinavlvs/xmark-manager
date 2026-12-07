import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../../src/ui/components.css', import.meta.url), 'utf8');

/** The declarations of the rule whose selector is exactly `selector`. */
function rule(selector) {
  const escaped = selector.replace(/[.[\]()'=:]/g, '\\$&');
  const match = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(match, `rule ${selector} exists`);
  return match[1];
}

test('a selected chip keeps its light fill and dark text while hovered', () => {
  const hovered = rule("button.chip[aria-pressed='true']:hover");
  assert.match(hovered, /background:\s*var\(--text\)/);
  assert.match(hovered, /color:\s*var\(--bg\)/);
});

test('the plain chip hover rule still exists and is the one the selected rule must beat', () => {
  assert.match(rule('button.chip:hover'), /background:\s*var\(--hover\)/);
});
