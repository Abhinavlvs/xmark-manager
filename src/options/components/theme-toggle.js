/**
 * Sun / moon theme toggle in the options page header: one native button (Enter and Space work
 * as for any button). The icon shows the current look: a moon when dark (click: light), a sun
 * when light (click: dark). A click saves that explicit choice, so it also leaves System; the
 * Appearance radios follow through the shared theme state. It sets the look of the popup and
 * this page only.
 */

import { createIcon } from '../../ui/icons.js';
import { createAlert } from './section.js';

const NAME = { light: 'Light', dark: 'Dark' };
const other = (look) => (look === 'dark' ? 'light' : 'dark');

/**
 * @param {ReturnType<import('../../ui/dom.js').createDom>} dom
 * @param {{themeState: ReturnType<import('../theme-state.js').createThemeState>,
 *   announce: (t: string) => void}} deps
 */
export function createThemeToggle(dom, { themeState, announce }) {
  const button = dom.el('button', {
    class: 'btn btn-ghost theme-toggle',
    attrs: { type: 'button' },
    on: { click: () => toggle() },
  });
  const alert = createAlert(dom, 'theme-alert');

  function paint({ effective }) {
    dom.clear(button);
    button.appendChild(createIcon(dom.doc, effective === 'dark' ? 'moon' : 'sun', { size: 22 }));
    const label = `Switch to ${other(effective)} theme`;
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  }
  themeState.subscribe(paint);

  async function toggle() {
    const next = other(themeState.get().effective);
    alert.hide();
    const result = await themeState.choose(next);
    if (result === 'saved') announce(`Theme set to ${NAME[next]}.`);
    if (result === 'failed') alert.show('Could not save the theme. Please try again.');
  }

  return { element: button, alert: alert.element };
}
