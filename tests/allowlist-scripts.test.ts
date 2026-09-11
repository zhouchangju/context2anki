import { afterEach, describe, expect, it, vi } from 'vitest';
import { syncAllowlistScripts } from '../src/entrypoints/background/allowlist-scripts';

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Simulate chrome.scripting closely enough to catch the duplicate-registration
 * race: registering an ID that is still registered throws the same error the
 * real API produces.
 */
function stubScripting() {
  const registered = new Set<string>();
  let duplicateError: Error | undefined;
  vi.stubGlobal('chrome', {
    scripting: {
      unregisterContentScripts: vi.fn().mockImplementation(async ({ ids }: { ids: string[] }) => {
        for (const id of ids) registered.delete(id);
      }),
      registerContentScripts: vi.fn().mockImplementation(async (scripts: Array<{ id: string }>) => {
        for (const script of scripts) {
          if (registered.has(script.id)) {
            duplicateError = new Error(`Duplicate script ID '${script.id}'`);
            throw duplicateError;
          }
          registered.add(script.id);
        }
      })
    }
  });
  return { registered, getDuplicateError: () => duplicateError };
}

describe('syncAllowlistScripts', () => {
  it('serializes concurrent syncs so the script ID is never registered twice', async () => {
    const { registered, getDuplicateError } = stubScripting();

    // The worker wake-up sync and onInstalled fire almost simultaneously.
    await Promise.all([
      syncAllowlistScripts(['reddit.com']),
      syncAllowlistScripts(['reddit.com', 'news.ycombinator.com'])
    ]);

    expect(getDuplicateError()).toBeUndefined();
    expect(registered).toEqual(new Set(['c2a-allowlist']));
  });
});
