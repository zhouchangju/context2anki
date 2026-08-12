import { describe, expect, it } from 'vitest';
import {
  isEnglishWord,
  normalizeSelectedText,
  sha256,
  toAnkiContextHtml,
  toAnkiHtml
} from '../src/domain/text';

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

  it('bolds only the selected occurrence at the recorded context offsets', () => {
    expect(toAnkiContextHtml('Word, word, word.', 'word', 6, 10)).toBe(
      'Word, <strong>word</strong>, word.'
    );
  });

  it('does not bold a word selection inside a larger lexical word', () => {
    expect(toAnkiContextHtml('concatenate', 'cat', 3, 6)).toBe('concatenate');
    expect(toAnkiContextHtml("cat's", 'cat', 0, 3)).toBe('cat&#39;s');
    expect(toAnkiContextHtml('cat-like', 'cat', 0, 3)).toBe('cat-like');
  });

  it('bolds phrases up to 30 characters but not longer phrases', () => {
    const thirty = 'one phrase with 30 characters!';
    const thirtyOne = 'one phrase with 31 characters!!';

    expect(thirty).toHaveLength(30);
    expect(thirtyOne).toHaveLength(31);
    expect(toAnkiContextHtml(`Read ${thirty} here.`, thirty, 5, 35)).toBe(
      `Read <strong>${thirty}</strong> here.`
    );
    expect(toAnkiContextHtml(`Read ${thirtyOne} here.`, thirtyOne, 5, 36)).toBe(
      `Read ${thirtyOne} here.`
    );
  });

  it('escapes context HTML and falls back to plain text for stale offsets', () => {
    expect(toAnkiContextHtml('<b>word</b>', 'word', 3, 7)).toBe(
      '&lt;b&gt;<strong>word</strong>&lt;/b&gt;'
    );
    expect(toAnkiContextHtml('word and word', 'word', 2, 6)).toBe('word and word');
    expect(toAnkiContextHtml('word and word', 'word', undefined, undefined)).toBe('word and word');
  });

  it('creates stable SHA-256 keys', async () => {
    await expect(sha256('context2anki')).resolves.toBe('6aee09ee996ad67ba7ecec91b32656d2a81e9a685aaa4a920de8e6eee3361a79');
  });
});
