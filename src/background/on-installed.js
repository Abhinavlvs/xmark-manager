/**
 * `runtime.onInstalled` listener: on an update from before 0.1.1, write down the old snippet
 * settings (off, 280) so the new defaults (on, 140) never switch an existing user on.
 * A fresh install writes nothing. Errors are swallowed and nothing is ever logged.
 */

import { needsLegacyDefaults, withLegacyDefaults } from '../core/settings-migration.js';

/**
 * @param {{settings: {upgrade(transform: (raw: unknown) => object | null): Promise<boolean>}}} deps
 * @returns {(details: unknown) => Promise<'skipped' | 'migrated' | 'unchanged' | 'failed'>}
 */
export function createInstallHandler({ settings }) {
  return async (details) => {
    if (!needsLegacyDefaults(details)) return 'skipped';
    try {
      return (await settings.upgrade(withLegacyDefaults)) ? 'migrated' : 'unchanged';
    } catch {
      return 'failed';
    }
  };
}
