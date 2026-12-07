import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { THEME_PROBE, PRIVACY_FACTS } from '../src/options/privacy-copy.js';

// The page-colour read on x.com is disclosed wherever the extension's reads are described.
const read = async (p) =>
  (await readFile(new URL(`../${p}`, import.meta.url), 'utf8'))
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ');

test('the options page and both policies state the same page-colour sentence', async () => {
  assert.ok(PRIVACY_FACTS.some((f) => f.label === 'Page colour' && f.text === THEME_PROBE));
  for (const file of ['PRIVACY.md', 'docs/PRIVACY_POLICY_TEXT.md']) {
    const text = await read(file);
    assert.ok(text.includes(THEME_PROBE), `${file} lacks the page-colour sentence`);
    assert.ok(text.includes('Last updated: 2026-12-02'), `${file} last updated`);
  }
  assert.match(THEME_PROBE, /background colour/);
  assert.match(THEME_PROBE, /not stored or sent/);
});

test('the store texts and CLAUDE.md mention the background-colour read', async () => {
  for (const file of [
    'docs/AMO_SUBMISSION.md',
    'docs/STORE_LISTING_CHROME.md',
    'docs/STORE_LISTING_SAFARI.md',
    'CLAUDE.md',
    'README.md',
  ]) {
    assert.match(await read(file), /background colou?r/, file);
  }
  assert.doesNotMatch(
    await read('docs/STORE_LISTING_CHROME.md'),
    /It reads nothing at any other time/,
  );
  assert.doesNotMatch(await read('CLAUDE.md'), /There is no light theme yet/);
});

test('the AMO reviewer notes stay under 3000 characters and mention the colour probe', async () => {
  const text = await readFile(new URL('../docs/AMO_SUBMISSION.md', import.meta.url), 'utf8');
  const start = text.indexOf('## Notes for reviewers');
  const open = text.indexOf('```\n', start) + 4;
  const block = text.slice(open, text.indexOf('\n```', open) + 1);
  assert.ok([...block].length < 3000, `reviewer notes are ${[...block].length} characters`);
  assert.match(block, /background colour/);
});
