import type { Settings } from '../domain/types';

const SETTINGS_KEY = 'context2anki.settings.v1';

export const defaultSettings: Settings = {
  apiKey: '',
  modelId: 'deepseek-v4-flash',
  ankiUrl: 'http://127.0.0.1:8765',
  deckName: '10-Active::English::Language-Repair',
  modelName: 'Context2Anki'
};

export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...defaultSettings, ...(stored[SETTINGS_KEY] as Partial<Settings> | undefined) };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await getSettings();
  const next = {
    ...current,
    ...Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined && value !== '')
    )
  } as Settings;
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export function withoutSecret(settings: Settings): Omit<Settings, 'apiKey'> & { apiKeyConfigured: boolean } {
  const { apiKey, ...safe } = settings;
  return { ...safe, apiKeyConfigured: Boolean(apiKey) };
}
