/**
 * User settings over a browser.storage.local-shaped area.
 */

import { guardStorage } from './storage-errors.js';
import { coerceSnippetLength, SAVE_SNIPPETS_DEFAULT, SNIPPET_DEFAULT } from '../core/snippet.js';
import { coerceTheme, isTheme, THEME_DEFAULT } from '../core/theme.js';

const KEY = 'xmark.settings';

/** @typedef {{saveSnippets: boolean, snippetLength: number, theme: 'system' | 'light' | 'dark'}} Settings */

/**
 * Coerce anything to a valid Settings object. Nothing stored gives the defaults (on, 140,
 * system); a stored value whose toggle is not a boolean reads as off, an unknown theme as system.
 */
function coerce(raw) {
  if (raw === undefined) {
    return {
      saveSnippets: SAVE_SNIPPETS_DEFAULT,
      snippetLength: SNIPPET_DEFAULT,
      theme: THEME_DEFAULT,
    };
  }
  const obj = typeof raw === 'object' && raw !== null ? raw : {};
  return {
    saveSnippets: obj.saveSnippets === true,
    snippetLength: coerceSnippetLength(obj.snippetLength),
    theme: coerceTheme(obj.theme),
  };
}

/**
 * @param {import('./local-store.js').StorageArea} area
 */
export function createSettingsStore(area) {
  // One chain for every operation, so a `clear` can never be overtaken by an older `set`.
  let tail = Promise.resolve();
  const queued = (fn) => {
    const result = tail.then(() => guardStorage(fn));
    tail = result.catch(() => {});
    return result;
  };
  const read = async () => coerce((await area.get(KEY))?.[KEY]);
  return {
    get: () => queued(read),
    /** Remove stored settings so defaults apply again. Resolves to the removed raw value. */
    clear: () =>
      queued(async () => {
        const previous = (await area.get(KEY))?.[KEY];
        await area.remove(KEY);
        return previous;
      }),
    /** Put a value removed by `clear` back, unless settings were written since. */
    restore: (previous) =>
      queued(async () => {
        if (previous !== undefined && (await area.get(KEY))?.[KEY] === undefined) {
          await area.set({ [KEY]: previous });
        }
      }),
    /**
     * Rewrite the stored raw value in the queue: `transform` gets it (undefined when absent) and
     * returns the value to store, or null to leave it. At most one write. Resolves to "written".
     * @param {(raw: unknown) => object | null} transform
     * @returns {Promise<boolean>}
     */
    upgrade: (transform) =>
      queued(async () => {
        const next = transform((await area.get(KEY))?.[KEY]);
        if (next === null) return false;
        await area.set({ [KEY]: next });
        return true;
      }),
    /**
     * @param {{saveSnippets?: unknown, snippetLength?: unknown, theme?: unknown}} patch a boolean
     *   `saveSnippets`, a numeric `snippetLength` (rounded and clamped to 35..280) and a known
     *   `theme` ('system', 'light', 'dark') are accepted; anything else is ignored
     * @returns {Promise<Settings>}
     */
    set: (patch) =>
      queued(async () => {
        const current = await read();
        if (typeof patch?.saveSnippets === 'boolean') current.saveSnippets = patch.saveSnippets;
        if (typeof patch?.snippetLength === 'number') {
          current.snippetLength = coerceSnippetLength(patch.snippetLength);
        }
        if (isTheme(patch?.theme)) current.theme = patch.theme;
        await area.set({ [KEY]: current });
        return current;
      }),
  };
}
