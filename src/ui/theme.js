/**
 * Applies the Appearance setting to an extension page (popup or options).
 * Light and Dark set <html data-theme>; System removes it so theme.css follows the device
 * through prefers-color-scheme. No browser API here: the client is injected.
 */

import { MSG } from '../platform/messages.js';
import { coerceTheme } from '../core/theme.js';

/**
 * @param {Element} root the document element
 * @param {unknown} theme
 * @returns {'system' | 'light' | 'dark'} the theme applied
 */
export function applyTheme(root, theme) {
  const t = coerceTheme(theme);
  if (t === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
  return t;
}

/**
 * Read the stored setting and apply it. On any failure the page keeps following the device.
 * @param {{request: Function}} client
 * @param {Element} root
 * @returns {Promise<'system' | 'light' | 'dark'>}
 */
export async function loadTheme(client, root) {
  let settings;
  try {
    settings = await client.request(MSG.GET_SETTINGS);
  } catch {
    settings = null;
  }
  return applyTheme(root, settings?.theme);
}
