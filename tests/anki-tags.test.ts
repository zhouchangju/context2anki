import { describe, expect, it } from 'vitest';
import { buildAnkiTags } from '../src/services/anki';
import type { CardDraft } from '../src/domain/types';

function draft(patch: Partial<CardDraft> = {}): CardDraft {
  return {
    source: 'dictionary',
    dictionaryId: 'bing',
    text: 'sparse',
    meaning: 'adj. 稀疏的',
    notes: [],
    context: 'The data is sparse.',
    pageTitle: 'Example',
    pageUrl: 'https://docs.example.com/guide',
    ...patch
  };
}

describe('Anki tags', () => {
  it('records the selected dictionary and source website', () => {
    expect(buildAnkiTags(draft())).toEqual([
      'context2anki',
      'dictionary',
      'dictionary-bing',
      'docs_example_com'
    ]);
  });

  it('does not add a dictionary tag to AI results', () => {
    expect(buildAnkiTags(draft({ source: 'ai', dictionaryId: undefined }))).toEqual([
      'context2anki',
      'ai',
      'docs_example_com'
    ]);
  });
});
