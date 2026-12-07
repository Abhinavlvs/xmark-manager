/**
 * Settings migration for installs updated from a version whose defaults were "snippets off, 280".
 * From 0.1.1 a fresh install defaults to snippets on at 140 characters; an update must never
 * switch someone to saving post text, so the old effective values are written down explicitly.
 * Pure: no storage, no browser API.
 */

/** What 0.1.0 did when nothing was stored. */
export const LEGACY_SETTINGS = Object.freeze({ saveSnippets: false, snippetLength: 280 });

/** The first version with the new defaults. */
export const DEFAULTS_CHANGED_IN = '0.1.1';

const VERSION = /^\d+(\.\d+)*$/;
const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Compare dotted numeric versions ("0.1" equals "0.1.0").
 * @param {string} a
 * @param {string} b
 * @returns {-1 | 0 | 1}
 */
export function compareVersions(a, b) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/**
 * True for a `runtime.onInstalled` update from before DEFAULTS_CHANGED_IN. An update whose
 * previous version is missing or not numeric counts as old (the more private choice).
 * @param {unknown} details
 */
export function needsLegacyDefaults(details) {
  if (!isObj(details) || details.reason !== 'update') return false;
  const prev = details.previousVersion;
  if (typeof prev !== 'string' || !VERSION.test(prev)) return true;
  return compareVersions(prev, DEFAULTS_CHANGED_IN) < 0;
}

/**
 * The stored settings value with the legacy values filled in where nothing valid is stored, or
 * `null` when every value is already explicit (nothing to write). Never changes a valid value.
 * @param {unknown} raw the stored `xmark.settings` value (undefined when absent)
 * @returns {object | null}
 */
export function withLegacyDefaults(raw) {
  if (!isObj(raw)) return { ...LEGACY_SETTINGS };
  const next = { ...raw };
  let changed = false;
  if (typeof raw.saveSnippets !== 'boolean') {
    next.saveSnippets = LEGACY_SETTINGS.saveSnippets;
    changed = true;
  }
  if (typeof raw.snippetLength !== 'number' || Number.isNaN(raw.snippetLength)) {
    next.snippetLength = LEGACY_SETTINGS.snippetLength;
    changed = true;
  }
  return changed ? next : null;
}
