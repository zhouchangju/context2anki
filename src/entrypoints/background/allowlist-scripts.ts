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
 */
export async function syncAllowlistScripts(domains?: string[]): Promise<void> {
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
}
