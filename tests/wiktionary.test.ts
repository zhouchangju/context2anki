import { describe, expect, it } from 'vitest';
import { parseWiktionaryResponse } from '../src/services/wiktionary';

describe('Wiktionary dictionary provider', () => {
  it('keeps concise English definitions and strips Wiktionary markup', () => {
    const result = parseWiktionaryResponse('context', {
      en: [
        {
          language: 'English',
          partOfSpeech: 'Noun',
          definitions: [
            { definition: '' },
            { definition: 'The <a>surroundings</a> &amp; circumstances. <style>.mw-parser-output .defdate{font-size:smaller}</style>' },
            { definition: 'A <span>setting</span> for an event.' }
          ]
        }
      ]
    });

    expect(result.meaning).toBe('n. The surroundings & circumstances.\nn. A setting for an event.');
    expect(result.audioUrl).toBeUndefined();
    expect(result.pronunciation).toBeUndefined();
  });

  it('rejects a response without English definitions', () => {
    expect(() => parseWiktionaryResponse('missing', { en: [] })).toThrow('Wiktionary 没有找到');
  });
});
