/**
 * Appearance section: System (the default), Light or Dark for the popup and the options page, as
 * a native radio group (Tab reaches the group, arrow keys move the choice). The header's sun /
 * moon toggle shares the same state. A choice applies at once,
 * is saved, and is announced in the polite live region; a failed save puts the old one back.
 */

import { createThemeState } from '../theme-state.js';
import { createSection, createAlert } from '../components/section.js';

export const THEME_CHOICES = [
  {
    value: 'system',
    label: 'System',
    help: 'Follow your device: light or dark, and switch with it. This is the default.',
  },
  { value: 'light', label: 'Light', help: 'Always light, like X Default.' },
  { value: 'dark', label: 'Dark', help: 'Always dark, like X Lights out.' },
];

export const ON_X_NOTE =
  "On x.com the Save button and panel always match X's own display setting (Default, Dim or Lights out), not this choice. To do that the extension reads only the page's background colour.";

const labelOf = (value) => THEME_CHOICES.find((c) => c.value === value).label;

/**
 * @param {ReturnType<import('../../ui/dom.js').createDom>} dom
 * @param {{client?: {request: Function}, announce: (t: string) => void,
 *   applyTheme?: (theme: string) => void,
 *   themeState?: ReturnType<typeof createThemeState>}} deps pass the page's shared `themeState`
 *   so the header toggle and these radios stay in step (one is made from `client` otherwise)
 */
export function createAppearanceSection(
  dom,
  {
    client,
    announce,
    applyTheme = () => {},
    themeState = createThemeState({ client, applyTheme }),
  },
) {
  const { element, body } = createSection(dom, {
    id: 'appearance',
    title: 'Appearance',
    intro: 'Choose how the toolbar popup and this settings page look.',
  });
  const error = createAlert(dom);

  const rows = THEME_CHOICES.map((c) => {
    const input = dom.el('input', {
      attrs: {
        type: 'radio',
        name: 'theme',
        value: c.value,
        id: `theme-${c.value}`,
        'aria-describedby': `theme-${c.value}-help`,
      },
      on: { change: () => input.checked && choose(c.value) },
    });
    const row = dom.el(
      'label',
      { class: 'theme-option', attrs: { for: `theme-${c.value}` } },
      input,
      dom.el(
        'span',
        { class: 'theme-option-text' },
        dom.el('span', { class: 'theme-option-label', text: c.label }),
        dom.el('span', {
          class: 'muted theme-option-help',
          text: c.help,
          attrs: { id: `theme-${c.value}-help` },
        }),
      ),
    );
    return { value: c.value, input, row };
  });

  /** Reflect `value` in the radios (no event, no save). */
  function check(value) {
    for (const r of rows) {
      r.input.checked = r.value === value;
      r.row.classList.toggle('is-selected', r.value === value);
    }
  }
  // The header toggle changes the same state: the radios follow it.
  themeState.subscribe(({ choice }) => check(choice));

  async function choose(value) {
    error.hide();
    const result = await themeState.choose(value);
    if (result === 'saved') announce(`Appearance set to ${labelOf(value)}.`);
    if (result === 'failed') error.show('Could not save that setting. Please try again.');
  }

  body.append(
    dom.el(
      'div',
      { class: 'card' },
      dom.el(
        'fieldset',
        { class: 'theme-choice' },
        dom.el('legend', { class: 'field-label', text: 'Theme' }),
        ...rows.map((r) => r.row),
      ),
      error.element,
      dom.el('p', { class: 'muted theme-note', text: ON_X_NOTE }),
    ),
  );

  async function load() {
    if (await themeState.load()) error.hide();
    else error.show('Could not read your settings. Reload the page to try again.');
  }
  return { element, load };
}
