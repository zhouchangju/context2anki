import { describe, expect, it } from 'vitest';
import { isEnglishWord, normalizeSelectedText, sha256, toAnkiHtml } from '../src/domain/text';

describe('selection text', () => {
  it('normalizes whitespace while preserving internal punctuation', () => {
    expect(normalizeSelectedText('  state-of-the-art\n')).toBe('state-of-the-art');
    expect(normalizeSelectedText('“don\'t”')).toBe('don\'t');
  });

  it('recognizes lexical single-word selections only', () => {
    expect(isEnglishWord("don't")).toBe(true);
    expect(isEnglishWord('state-of-the-art')).toBe(true);
    expect(isEnglishWord('on the bus')).toBe(false);
    expect(isEnglishWord('foo.bar()')).toBe(false);
  });

  it('escapes user text before it is placed in an Anki HTML field', () => {
    expect(toAnkiHtml('<img src=x onerror=alert(1)>\nnext')).toBe('&lt;img src=x onerror=alert(1)&gt;<br>next');
  });

  it('creates stable SHA-256 keys', async () => {
    await expect(sha256('context2anki')).resolves.toBe('6aee09ee996ad67ba7ecec91b32656d2a81e9a685aaa4a920de8e6eee3361a79');
  });
});
