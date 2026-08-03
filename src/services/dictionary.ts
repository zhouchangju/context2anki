import type { LookupResult, Settings, WordDictionaryId } from '../domain/types';
import { lookupBingWord } from './bing';
import { lookupWiktionaryWord } from './wiktionary';
import { lookupYoudaoWord } from './youdao';

type WordLookup = (text: string, signal?: AbortSignal, settings?: Settings) => Promise<LookupResult>;

const dictionaries: Record<WordDictionaryId, WordLookup> = {
  bing: lookupBingWord,
  wiktionary: lookupWiktionaryWord,
  youdao: lookupYoudaoWord
};

export async function lookupWord(
  text: string,
  dictionaryId: WordDictionaryId,
  signal?: AbortSignal,
  settings?: Settings
): Promise<LookupResult> {
  const result = await dictionaries[dictionaryId](text, signal, settings);
  return { ...result, dictionaryId };
}
