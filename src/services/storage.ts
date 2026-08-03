import { isAllowedAnkiUrl } from '../domain/anki';
import { getAiProvider, isAiProviderId } from './ai-providers';
import { PublicError, type Settings, type SettingsPatch, type WordDictionaryId } from '../domain/types';

const SETTINGS_KEY = 'context2anki.settings.v1';

export const defaultSettings: Settings = {
  apiKey: '',
  aiProviderId: 'deepseek',
  modelId: 'deepseek-v4-flash',
  wordDictionaryId: 'wiktionary',
  ankiUrl: 'http://127.0.0.1:8765',
  deckName: 'Context2Anki',
  modelName: 'Context2Anki',
  ankiFieldMap: {
    text: 'Text',
    pronunciation: 'Pronunciation',
    audio: 'Audio',
    meaning: 'Meaning',
    notes: 'Notes',
    context: 'Context',
    sourceTitle: 'SourceTitle',
    sourceUrl: 'SourceUrl',
    capturedAt: 'CapturedAt',
    uniqueKey: 'UniqueKey'
  }
};

export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  const storedSettings = stored[SETTINGS_KEY] as Partial<Settings> | undefined;
  const wordDictionaryId: WordDictionaryId = storedSettings?.wordDictionaryId === 'bing' || storedSettings?.wordDictionaryId === 'wiktionary'
    ? storedSettings.wordDictionaryId
    : storedSettings
      ? 'youdao'
      : defaultSettings.wordDictionaryId;
  const aiProviderId = isAiProviderId(storedSettings?.aiProviderId)
    ? storedSettings.aiProviderId
    : defaultSettings.aiProviderId;
  const canReuseStoredModel = storedSettings?.aiProviderId === undefined ||
    isAiProviderId(storedSettings.aiProviderId);
  const modelId = canReuseStoredModel &&
    typeof storedSettings?.modelId === 'string' &&
    storedSettings.modelId.trim()
    ? storedSettings.modelId.trim()
    : getAiProvider(aiProviderId).defaultModelId;
  return {
    ...defaultSettings,
    ...storedSettings,
    aiProviderId,
    modelId,
    wordDictionaryId,
    ankiFieldMap: {
      ...defaultSettings.ankiFieldMap,
      ...storedSettings?.ankiFieldMap
    }
  };
}

export async function saveSettings(patch: SettingsPatch): Promise<Settings> {
  const current = await getSettings();
  if (patch.ankiUrl !== undefined && !isAllowedAnkiUrl(patch.ankiUrl)) {
    throw new PublicError(
      'ANKI_SETUP_FAILED',
      'AnkiConnect 仅允许使用本机 http://127.0.0.1 或 http://localhost 地址。'
    );
  }
  const { apiKey, ...nonSecretPatch } = patch;
  const next = {
    ...current,
    ...Object.fromEntries(
      Object.entries(nonSecretPatch).filter(([, value]) => value !== undefined && value !== '')
    )
  } as Settings;
  if (apiKey === null) {
    next.apiKey = '';
  } else if (apiKey !== undefined && apiKey !== '') {
    next.apiKey = apiKey;
  }
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export function withoutSecret(settings: Settings): Omit<Settings, 'apiKey'> & { apiKeyConfigured: boolean } {
  const { apiKey, ...safe } = settings;
  return { ...safe, apiKeyConfigured: Boolean(apiKey) };
}
