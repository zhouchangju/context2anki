import { describe, expect, it } from 'vitest';
import { buildYoudaoAudioUrl, isSupportedDictionaryAudioUrl } from '../src/services/audio';

describe('dictionary audio allowlist', () => {
  it('builds the selected Youdao pronunciation URL from the word', () => {
    expect(buildYoudaoAudioUrl('rock & roll')).toBe(
      'https://dict.youdao.com/dictvoice?audio=rock%20%26%20roll&type=2'
    );
  });

  it('allows only the known Youdao and Bing audio endpoints', () => {
    expect(isSupportedDictionaryAudioUrl(
      'https://dict.youdao.com/dictvoice?audio=sparse&type=2'
    )).toBe(true);
    expect(isSupportedDictionaryAudioUrl(
      'https://cn.bing.com/dict/mediamp3?blob=audio%2Fsparse.mp3'
    )).toBe(true);
    expect(isSupportedDictionaryAudioUrl(
      'https://cn.bing.com/search?q=sparse'
    )).toBe(false);
    expect(isSupportedDictionaryAudioUrl(
      'https://example.com/dict/mediamp3?blob=secret'
    )).toBe(false);
  });
});
