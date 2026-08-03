import { PublicError, type LookupResult, type Settings } from '../domain/types';
import { translateWordToChinese } from './azure-translator';

interface WiktionaryDefinition {
  definition?: string;
}

interface WiktionaryEntry {
  language?: string;
  partOfSpeech?: string;
  definitions?: WiktionaryDefinition[];
}

export interface WiktionaryResponse {
  en?: WiktionaryEntry[];
}

const namedEntities: Record<string, string> = {
  amp: '&',
  apos: '\'',
  gt: '>',
  lt: '<',
  nbsp: ' ',
  quot: '"'
};

function decodeHtml(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith('#x')) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
    }
    if (entity.startsWith('#')) {
      const codePoint = Number.parseInt(entity.slice(1), 10);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
    }
    return namedEntities[entity.toLowerCase()] ?? match;
  });
}

function textContent(fragment: string): string {
  return decodeHtml(fragment
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function formatPartOfSpeech(value: string | undefined): string {
  if (!value) return '';
  const names: Record<string, string> = {
    Adjective: 'adj.',
    Adverb: 'adv.',
    Noun: 'n.',
    Verb: 'v.',
    Conjunction: 'conj.',
    Interjection: 'interj.',
    Preposition: 'prep.',
    Pronoun: 'pron.'
  };
  return names[value] ?? value;
}

export function parseWiktionaryResponse(text: string, response: WiktionaryResponse): LookupResult {
  const meanings = (response.en ?? [])
    .filter(entry => entry.language === undefined || entry.language === 'English')
    .flatMap(entry => (entry.definitions ?? []).flatMap(definition => {
      const meaning = textContent(definition.definition ?? '');
      if (!meaning) return [];
      const partOfSpeech = formatPartOfSpeech(entry.partOfSpeech);
      return [[partOfSpeech, meaning].filter(Boolean).join(' ')];
    }))
    .filter(Boolean)
    .filter((meaning, index, all) => all.indexOf(meaning) === index)
    .slice(0, 3);

  if (meanings.length === 0) {
    throw new PublicError('DICTIONARY_NOT_FOUND', `Wiktionary 没有找到 “${text}” 的英文释义。`, true);
  }

  return {
    source: 'dictionary',
    text,
    meaning: meanings.join('\n'),
    notes: []
  };
}

export async function lookupWiktionaryWord(text: string, signal?: AbortSignal, settings?: Settings): Promise<LookupResult> {
  try {
    const response = await fetch(
      `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(text.trim())}`,
      {
        signal,
        headers: {
          Accept: 'application/json',
          'Api-User-Agent': 'Context2Anki/0.1 (https://github.com/zhouchangju/context2anki)'
        }
      }
    );
    if (response.status === 404) {
      throw new PublicError('DICTIONARY_NOT_FOUND', `Wiktionary 没有找到 “${text}” 的英文释义。`, true);
    }
    if (!response.ok) {
      throw new PublicError('DICTIONARY_UNAVAILABLE', 'Wiktionary 暂时无法访问。', true);
    }
    const result = parseWiktionaryResponse(text, (await response.json()) as WiktionaryResponse);
    if (!settings?.azureTranslatorKey.trim()) return result;
    try {
      const chineseMeanings = await translateWordToChinese(text, settings);
      return chineseMeanings.length > 0
        ? { ...result, meaning: [...chineseMeanings, result.meaning].join('\n') }
        : result;
    } catch {
      return {
        ...result,
        notes: [...result.notes, 'Azure Translator 中文翻译暂时不可用，请检查 Key、区域或配额。']
      };
    }
  } catch (error) {
    if (error instanceof PublicError) throw error;
    throw new PublicError('DICTIONARY_UNAVAILABLE', 'Wiktionary 请求失败，请稍后重试或使用 AI 解析。', true);
  }
}
