import { afterEach, describe, expect, it, vi } from 'vitest';
import { lookupWiktionaryWord, parseWiktionaryResponse } from '../src/services/wiktionary';
import { defaultSettings } from '../src/services/storage';

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  it('keeps English definitions when optional Azure translation fails', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        en: [{ language: 'English', partOfSpeech: 'Noun', definitions: [{ definition: 'A test definition.' }] }]
      }), { status: 200 }))
      .mockRejectedValueOnce(new Error('Translator unavailable')));

    const result = await lookupWiktionaryWord('test', undefined, {
      ...defaultSettings,
      azureTranslatorKey: 'translator-key'
    });

    expect(result.meaning).toBe('n. A test definition.');
    expect(result.notes).toContain('Azure Translator 中文翻译暂时不可用，请检查 Key、区域或配额。');
  });
});
