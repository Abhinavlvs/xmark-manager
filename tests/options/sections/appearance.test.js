import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDom, fakeClient, fire, settle, textOf } from '../../../test-support/dom.js';
import { MSG } from '../../../src/platform/messages.js';
import { createAppearanceSection } from '../../../src/options/sections/appearance.js';

async function setup({ theme = 'system', setFails = false } = {}) {
  const ctx = makeDom();
  const announced = [];
  const applied = [];
  const client = fakeClient({
    [MSG.GET_SETTINGS]: { saveSnippets: true, snippetLength: 140, theme },
    [MSG.SET_SETTINGS]: (p) => {
      if (setFails) throw new Error('storage_error');
      return { saveSnippets: true, snippetLength: 140, theme: p.theme };
    },
  });
  const section = createAppearanceSection(ctx.dom, {
    client,
    announce: (t) => announced.push(t),
    applyTheme: (t) => applied.push(t),
  });
  ctx.document.body.append(section.element);
  await section.load();
  const radios = [...section.element.querySelectorAll('input[type="radio"]')];
  const pick = async (value) => {
    const radio = radios.find((r) => r.value === value);
    radio.checked = true;
    fire(ctx.window, radio, 'change');
    await settle();
  };
  const checked = () => radios.find((r) => r.checked)?.value;
  return { ...ctx, section, client, announced, applied, radios, pick, checked };
}

test('a labelled native radio group: System, Light, Dark, one name, all reachable', async () => {
  const { section, radios } = await setup();
  const fieldset = section.element.querySelector('fieldset');
  assert.equal(textOf(fieldset.querySelector('legend')), 'Theme');
  assert.deepEqual(
    radios.map((r) => r.value),
    ['system', 'light', 'dark'],
  );
  for (const r of radios) {
    // Native radios sharing a name: Tab reaches the group, arrow keys move the choice.
    assert.equal(r.getAttribute('name'), 'theme');
    assert.equal(r.hasAttribute('tabindex'), false);
    assert.equal(fieldset.contains(r), true);
    const label = section.element.querySelector(`label[for="${r.id}"]`);
    assert.ok(label && label.contains(r), `${r.value} has a label`);
    const help = section.element.querySelector(`#${r.getAttribute('aria-describedby')}`);
    assert.ok(help && textOf(help).length > 10);
  }
  assert.deepEqual([...section.element.querySelectorAll('.theme-option-label')].map(textOf), [
    'System',
    'Light',
    'Dark',
  ]);
  assert.equal(textOf(section.element.querySelector('h1')), 'Appearance');
});

test('load checks the stored choice and applies it', async () => {
  const { checked, applied, section } = await setup({ theme: 'light' });
  assert.equal(checked(), 'light');
  assert.deepEqual(applied, ['light']);
  assert.ok(section.element.querySelector('label.is-selected[for="theme-light"]'));
});

test('a stored unknown theme shows System', async () => {
  const { checked } = await setup({ theme: 'sepia' });
  assert.equal(checked(), 'system');
});

test('choosing (click or arrow key, both fire change) applies, saves and announces', async () => {
  const { pick, client, announced, applied, checked } = await setup();
  await pick('dark');
  assert.deepEqual(client.calls.at(-1), { type: MSG.SET_SETTINGS, payload: { theme: 'dark' } });
  assert.deepEqual(applied, ['system', 'dark']);
  assert.deepEqual(announced, ['Appearance set to Dark.']);
  assert.equal(checked(), 'dark');
  await pick('system');
  assert.deepEqual(announced.at(-1), 'Appearance set to System.');
  assert.deepEqual(applied.at(-1), 'system');
});

test('choosing the current value again does nothing', async () => {
  const { pick, client, announced } = await setup({ theme: 'light' });
  const before = client.calls.length;
  await pick('light');
  assert.equal(client.calls.length, before);
  assert.deepEqual(announced, []);
});

test('a failed save puts the previous choice and look back and shows an alert', async () => {
  const { pick, section, applied, announced, checked } = await setup({
    theme: 'dark',
    setFails: true,
  });
  await pick('light');
  assert.equal(checked(), 'dark');
  assert.deepEqual(applied, ['dark', 'light', 'dark']);
  assert.deepEqual(announced, []);
  const alert = section.element.querySelector('[role="alert"]');
  assert.equal(alert.hidden, false);
  assert.match(textOf(alert), /Could not save/);
});

test('a failed read shows an alert and leaves System checked', async () => {
  const ctx = makeDom();
  const section = createAppearanceSection(ctx.dom, {
    client: {
      request: async () => {
        throw new Error('unavailable');
      },
    },
    announce: () => {},
  });
  await section.load();
  const alert = section.element.querySelector('[role="alert"]');
  assert.equal(alert.hidden, false);
  assert.equal(section.element.querySelector('input:checked')?.value ?? 'system', 'system');
});

test('the section says the on-page UI follows X and what is read for that', async () => {
  const { section } = await setup();
  const text = textOf(section.element);
  assert.match(text, /On x\.com the Save button and panel always match X's own display setting/);
  assert.match(text, /reads only the page's background colour/);
});
