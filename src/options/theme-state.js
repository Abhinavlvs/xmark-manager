/**
 * The options page's one theme state, shared by the header sun / moon toggle and the
 * Appearance radios so they always agree. `choice` is the stored setting (system, light,
 * dark); `effective` is the look on screen (System resolves through prefers-color-scheme).
 * A choice applies at once and is saved; a failed save rolls back (only the latest counts).
 */

import { MSG } from '../platform/messages.js';
import { coerceTheme } from '../core/theme.js';

/**
 * @param {{client: {request: Function}, applyTheme?: (theme: string) => void,
 *   media?: {matches: boolean, addEventListener?: Function} | null}} deps `media` is
 *   `matchMedia('(prefers-color-scheme: light)')`; without it System counts as dark.
 */
export function createThemeState({ client, applyTheme = () => {}, media = null }) {
  let choice = 'system';
  let ticket = 0;
  const listeners = new Set();
  const effective = () => (choice === 'system' ? (media?.matches ? 'light' : 'dark') : choice);
  const get = () => ({ choice, effective: effective() });
  const emit = () => listeners.forEach((fn) => fn(get()));
  // The device switched light or dark: only System follows it (CSS does the colours).
  media?.addEventListener?.('change', () => choice === 'system' && emit());

  return {
    get,
    /** Call `fn` now and on every change. */
    subscribe(fn) {
      listeners.add(fn);
      fn(get());
    },
    /** Read the stored setting and apply it. Resolves false when it cannot be read. */
    async load() {
      let settings;
      try {
        settings = await client.request(MSG.GET_SETTINGS);
      } catch {
        return false;
      }
      choice = coerceTheme(settings?.theme);
      applyTheme(choice);
      emit();
      return true;
    },
    /**
     * @param {'system' | 'light' | 'dark'} next
     * @returns {Promise<'same' | 'saved' | 'failed' | 'stale'>}
     */
    async choose(next) {
      if (next === choice) return 'same';
      const previous = choice;
      const mine = ++ticket;
      choice = next;
      applyTheme(next);
      emit();
      try {
        await client.request(MSG.SET_SETTINGS, { theme: next });
        return mine === ticket ? 'saved' : 'stale';
      } catch {
        if (mine !== ticket) return 'stale';
        choice = previous;
        applyTheme(previous);
        emit();
        return 'failed';
      }
    },
  };
}
