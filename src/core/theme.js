/**
 * Appearance setting for the extension's own pages (popup and options). Pure.
 * 'system' follows the device (prefers-color-scheme); 'light' and 'dark' force a palette.
 * The on-page UI on x.com never uses this: it follows X's own display setting.
 */

export const THEMES = Object.freeze(['system', 'light', 'dark']);
export const THEME_DEFAULT = 'system';

/** @param {unknown} value */
export const isTheme = (value) => typeof value === 'string' && THEMES.includes(value);

/**
 * Any value to a valid theme; anything unknown gives 'system'.
 * @param {unknown} value
 * @returns {'system' | 'light' | 'dark'}
 */
export function coerceTheme(value) {
  return isTheme(value) ? value : THEME_DEFAULT;
}
