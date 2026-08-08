import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSettings, saveSettings } from '../src/services/storage';

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubStoredSettings(settings?: Record<string, unknown>) {
  const set = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: vi.fn().mockResolvedValue(
          settings === undefined ? {} : { 'context2anki.settings.v1': settings }
        ),
        set
      }
    }
  });
  return { set };
}

describe('settings migration', () => {
  it('uses Youdao for a fresh install', async () => {
    stubStoredSettings();

    await expect(getSettings()).resolves.toMatchObject({
      wordDictionaryId: 'youdao',
      pronunciationProvider: 'youdao'
    });
  });

  it('uses Youdao for settings saved before dictionary selection existed', async () => {
    stubStoredSettings({ deckName: 'Existing deck' });

    const settings = await getSettings();

    expect(settings.wordDictionaryId).toBe('youdao');
    expect(settings.pronunciationProvider).toBe('youdao');
    expect(settings.deckName).toBe('Existing deck');
  });

  it('keeps a supported saved dictionary and rejects unknown values', async () => {
    stubStoredSettings({ wordDictionaryId: 'bing' });
    await expect(getSettings()).resolves.toMatchObject({ wordDictionaryId: 'bing' });

    stubStoredSettings({ wordDictionaryId: 'unknown-provider' });
    await expect(getSettings()).resolves.toMatchObject({ wordDictionaryId: 'youdao' });
  });

  it('treats settings without an AI provider as an existing DeepSeek configuration', async () => {
    stubStoredSettings({ apiKey: 'existing-key', modelId: 'deepseek-v4-pro' });

    await expect(getSettings()).resolves.toMatchObject({
      aiProviderId: 'deepseek',
      apiKey: 'existing-key',
      modelId: 'deepseek-v4-pro'
    });
  });

  it('uses the provider default when a saved model ID is missing', async () => {
    stubStoredSettings({ aiProviderId: 'kimi', modelId: '' });

    await expect(getSettings()).resolves.toMatchObject({
      aiProviderId: 'kimi',
      modelId: 'kimi-k2.6'
    });
  });

  it('can explicitly clear a saved API key', async () => {
    const { set } = stubStoredSettings({ apiKey: 'existing-key' });

    await saveSettings({ apiKey: null });

    expect(set).toHaveBeenCalledWith({
      'context2anki.settings.v1': expect.objectContaining({ apiKey: '' })
    });
  });

  it('rejects an empty or non-loopback AnkiConnect address instead of silently retaining the old one', async () => {
    const { set } = stubStoredSettings({ ankiUrl: 'http://127.0.0.1:8765' });

    await expect(saveSettings({ ankiUrl: '' })).rejects.toMatchObject({
      code: 'ANKI_SETUP_FAILED'
    });
    await expect(saveSettings({ ankiUrl: 'https://example.com' })).rejects.toMatchObject({
      code: 'ANKI_SETUP_FAILED'
    });
    expect(set).not.toHaveBeenCalled();
  });

  it('defaults the allowlist to empty and normalizes saved domains', async () => {
    stubStoredSettings({ deckName: 'Existing deck' });
    await expect(getSettings()).resolves.toMatchObject({ allowlistDomains: [] });

    const { set } = stubStoredSettings({ allowlistDomains: ['WWW.reddit.com', 'notadomain', 'reddit.com'] });
    const settings = await getSettings();
    expect(settings.allowlistDomains).toEqual(['reddit.com']);
    expect(set).not.toHaveBeenCalled();
  });

  it('persists the normalized allowlist on save', async () => {
    const { set } = stubStoredSettings({ allowlistDomains: [] });
    await saveSettings({ allowlistDomains: ['old.reddit.com', 'news.ycombinator.com'] });
    expect(set).toHaveBeenCalledWith({
      'context2anki.settings.v1': expect.objectContaining({
        allowlistDomains: ['reddit.com', 'ycombinator.com']
      })
    });
  });
});
