import type { LookupResult, WordDictionaryId } from '../domain/types';
import { lookupBingWord } from './bing';
import { lookupYoudaoWord } from './youdao';

type WordLookup = (text: string, signal?: AbortSignal) => Promise<LookupResult>;

const dictionaries: Record<WordDictionaryId, WordLookup> = {
  bing: lookupBingWord,
  youdao: lookupYoudaoWord
};

export async function lookupWord(
  text: string,
  dictionaryId: WordDictionaryId,
  signal?: AbortSignal
): Promise<LookupResult> {
  const result = await dictionaries[dictionaryId](text, signal);
  return { ...result, dictionaryId };
}
