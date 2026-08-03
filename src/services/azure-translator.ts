import { PublicError, type Settings } from '../domain/types';

interface AzureDictionaryTranslation {
  displayTarget?: string;
  posTag?: string;
}

interface AzureDictionaryResponse {
  translations?: AzureDictionaryTranslation[];
}

interface AzureTextTranslation {
  text?: string;
  to?: string;
}

interface AzureTranslateResponse {
  translations?: AzureTextTranslation[];
}

const AZURE_TRANSLATOR_ENDPOINT = 'https://api.cognitive.microsofttranslator.com';

const posNames: Record<string, string> = {
  ADJ: 'adj.',
  ADV: 'adv.',
  CONJ: 'conj.',
  N: 'n.',
  NOUN: 'n.',
  PREP: 'prep.',
  PRON: 'pron.',
  VERB: 'v.',
  V: 'v.'
};

function requestHeaders(settings: Settings): HeadersInit {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Ocp-Apim-Subscription-Key': settings.azureTranslatorKey.trim(),
    'Ocp-Apim-Subscription-Region': settings.azureTranslatorRegion
  };
}

function assertConfigured(settings: Settings): void {
  if (!settings.azureTranslatorKey.trim() || !settings.azureTranslatorRegion.trim()) {
    throw new PublicError('NOT_CONFIGURED', '请先在设置中填写 Azure Translator 的 Key 和区域。');
  }
}

function formatTranslation(translation: AzureDictionaryTranslation): string {
  const target = translation.displayTarget?.trim() ?? '';
  if (!target) return '';
  const pos = posNames[translation.posTag?.toUpperCase() ?? ''] ?? '';
  return [pos, target].filter(Boolean).join(' ');
}

async function lookupDictionary(text: string, settings: Settings): Promise<string[]> {
  const response = await fetch(
    `${AZURE_TRANSLATOR_ENDPOINT}/Dictionary/Lookup?api-version=3.0&from=en&to=zh-Hans`,
    {
      method: 'POST',
      headers: requestHeaders(settings),
      body: JSON.stringify([{ Text: text }])
    }
  );
  if (!response.ok) throw new Error(`Azure Translator dictionary HTTP ${response.status}`);
  const payload = (await response.json()) as AzureDictionaryResponse[];
  return (payload[0]?.translations ?? [])
    .map(formatTranslation)
    .filter(Boolean)
    .filter((value, index, all) => all.indexOf(value) === index)
    .slice(0, 3);
}

async function translateText(text: string, settings: Settings): Promise<string[]> {
  const response = await fetch(
    `${AZURE_TRANSLATOR_ENDPOINT}/translate?api-version=3.0&from=en&to=zh-Hans`,
    {
      method: 'POST',
      headers: requestHeaders(settings),
      body: JSON.stringify([{ Text: text }])
    }
  );
  if (!response.ok) throw new Error(`Azure Translator HTTP ${response.status}`);
  const payload = (await response.json()) as AzureTranslateResponse[];
  const translation = payload[0]?.translations?.[0]?.text?.trim();
  return translation ? [translation] : [];
}

export async function translateWordToChinese(text: string, settings: Settings): Promise<string[]> {
  assertConfigured(settings);
  try {
    const dictionaryMeanings = await lookupDictionary(text, settings);
    if (dictionaryMeanings.length > 0) return dictionaryMeanings;
    return await translateText(text, settings);
  } catch (error) {
    if (error instanceof PublicError) throw error;
    throw new PublicError('DICTIONARY_UNAVAILABLE', 'Azure Translator 暂时无法访问，请检查 Key、区域和配额。', true);
  }
}
