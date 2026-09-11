import { isAllowedAnkiUrl } from '../domain/anki';
import { normalizeAllowlistDomains } from '../domain/allowlist';
import { getAiProvider, isAiProviderId } from './ai-providers';
import { PublicError, type Settings, type SettingsPatch, type WordDictionaryId } from '../domain/types';

const SETTINGS_KEY = 'context2anki.settings.v1';

export const defaultSettings: Settings = {
  apiKey: '',
  azureTranslatorKey: '',
  azureTranslatorRegion: 'eastasia',
  azureSpeechKey: '',
  azureSpeechRegion: 'eastasia',
  azureSpeechVoice: 'en-US-JennyNeural',
  aiProviderId: 'deepseek',
  modelId: 'deepseek-v4.1-flash-expires-on-0910',
  wordDictionaryId: 'youdao',
  pronunciationProvider: 'youdao',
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
  },
  allowlistDomains: []
};

export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  const storedSettings = stored[SETTINGS_KEY] as Partial<Settings> | undefined;
  const wordDictionaryId: WordDictionaryId = storedSettings?.wordDictionaryId === 'bing' || storedSettings?.wordDictionaryId === 'wiktionary'
    ? storedSettings.wordDictionaryId
    : storedSettings
      ? 'youdao'
      : defaultSettings.wordDictionaryId;
  const pronunciationProvider = storedSettings?.pronunciationProvider === 'azure'
    ? 'azure'
    : storedSettings
      ? 'youdao'
      : defaultSettings.pronunciationProvider;
  const azureTranslatorRegion = typeof storedSettings?.azureTranslatorRegion === 'string' && storedSettings.azureTranslatorRegion.trim()
    ? storedSettings.azureTranslatorRegion.trim()
    : defaultSettings.azureTranslatorRegion;
  const azureSpeechRegion = typeof storedSettings?.azureSpeechRegion === 'string' && storedSettings.azureSpeechRegion.trim()
    ? storedSettings.azureSpeechRegion.trim()
    : defaultSettings.azureSpeechRegion;
  const azureSpeechVoice = typeof storedSettings?.azureSpeechVoice === 'string' && storedSettings.azureSpeechVoice.trim()
    ? storedSettings.azureSpeechVoice.trim()
    : defaultSettings.azureSpeechVoice;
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
  const allowlistDomains = normalizeAllowlistDomains(storedSettings?.allowlistDomains);
  return {
    ...defaultSettings,
    ...storedSettings,
    azureTranslatorRegion,
    azureSpeechRegion,
    azureSpeechVoice,
    aiProviderId,
    modelId,
    wordDictionaryId,
    pronunciationProvider,
    ankiFieldMap: {
      ...defaultSettings.ankiFieldMap,
      ...storedSettings?.ankiFieldMap
    },
    allowlistDomains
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
  const { apiKey, azureTranslatorKey, azureSpeechKey, allowlistDomains, ...nonSecretPatch } = patch;
  const next = {
    ...current,
    ...Object.fromEntries(
      Object.entries(nonSecretPatch).filter(([, value]) => value !== undefined && value !== '')
    )
  } as Settings;
  if (allowlistDomains !== undefined) {
    next.allowlistDomains = normalizeAllowlistDomains(allowlistDomains);
  }
  if (apiKey === null) {
    next.apiKey = '';
  } else if (apiKey !== undefined && apiKey !== '') {
    next.apiKey = apiKey;
  }
  if (azureTranslatorKey === null) {
    next.azureTranslatorKey = '';
  } else if (azureTranslatorKey !== undefined && azureTranslatorKey !== '') {
    next.azureTranslatorKey = azureTranslatorKey;
  }
  if (azureSpeechKey === null) {
    next.azureSpeechKey = '';
  } else if (azureSpeechKey !== undefined && azureSpeechKey !== '') {
    next.azureSpeechKey = azureSpeechKey;
  }
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export function withoutSecret(settings: Settings): Omit<Settings, 'apiKey' | 'azureTranslatorKey' | 'azureSpeechKey'> & {
  apiKeyConfigured: boolean;
  azureTranslatorKeyConfigured: boolean;
  azureSpeechKeyConfigured: boolean;
} {
  const { apiKey, azureTranslatorKey, azureSpeechKey, ...safe } = settings;
  return {
    ...safe,
    apiKeyConfigured: Boolean(apiKey),
    azureTranslatorKeyConfigured: Boolean(azureTranslatorKey),
    azureSpeechKeyConfigured: Boolean(azureSpeechKey)
  };
}
