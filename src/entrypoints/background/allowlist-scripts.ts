import { getSettings } from '../../services/storage';
import { toMatchPatterns } from '../../domain/allowlist';

const allowlistScriptId = 'c2a-allowlist';
const pageCaptureScript = 'page-capture.js';

/**
 * Register (or update / remove) the dynamic content script that auto-injects
 * page-capture.js into allowlisted domains. The injected script boots with
 * capture enabled, so allowlisted sites turn on the moment they load.
 *
 * Dynamic content scripts only fire on origins the extension already has host
 * permission for; callers must ensure permission has been granted before the
 * domain is added to the allowlist.
 *
 * Calls are serialized: the worker wake-up sync, onInstalled, and settings
 * saves can overlap, and concurrent unregister/register pairs would race on
 * the shared script ID ("Duplicate script ID" errors).
 */
let syncChain: Promise<void> = Promise.resolve();

export function syncAllowlistScripts(domains?: string[]): Promise<void> {
  const run = async (): Promise<void> => {
    const allowlist = domains ?? (await getSettings()).allowlistDomains;
    const matches = toMatchPatterns(allowlist);

    try {
      await chrome.scripting.unregisterContentScripts({ ids: [allowlistScriptId] });
    } catch {
      // Script was never registered; safe to ignore.
    }

    if (matches.length === 0) return;
    await chrome.scripting.registerContentScripts([
      {
        id: allowlistScriptId,
        matches,
        js: [pageCaptureScript],
        runAt: 'document_idle',
        allFrames: false
      }
    ]);
  };
  const next = syncChain.then(run, run);
  syncChain = next.catch(() => undefined);
  return next;
}
