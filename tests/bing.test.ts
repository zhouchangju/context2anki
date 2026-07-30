import { describe, expect, it } from 'vitest';
import { lookupBingWord, parseBingResponse } from '../src/services/bing';

const resultHtml = `
  <div class="qdef">
    <div class="hd_prUS b_primtxt">美&nbsp;[spɑrs]</div>
    <div class="hd_tf">
      <a id="bigaud_us" data-mp3link="/dict/mediamp3?blob=audio%2Fsparse.mp3"></a>
    </div>
    <ul>
      <li>
        <span class="pos">adj.</span>
        <span class="def b_regtxt"><a>稀少的</a><span>；</span><a>稀疏的</a></span>
      </li>
      <li>
        <span class="pos web">网络</span>
        <span class="def b_regtxt"><a>创建稀疏矩阵</a></span>
      </li>
    </ul>
  </div>
`;

describe('Bing dictionary provider', () => {
  it('keeps concise Chinese definitions and uses American audio', () => {
    const result = parseBingResponse('sparse', resultHtml);

    expect(result.pronunciation).toBe('spɑrs');
    expect(result.audioUrl).toBe('https://cn.bing.com/dict/mediamp3?blob=audio%2Fsparse.mp3');
    expect(result.meaning.split('\n')).toEqual([
      'adj. 稀少的；稀疏的',
      '网络 创建稀疏矩阵'
    ]);
  });

  it('rejects a response without usable definitions', () => {
    expect(() => parseBingResponse('missing', '<div class="qdef"></div>')).toThrow('必应词典没有找到');
  });

  it.skipIf(process.env.LIVE_DICTIONARY_TEST !== '1')(
    'parses the current live response',
    async () => {
      const result = await lookupBingWord('sparse');
      expect(result.meaning).toContain('稀疏');
      expect(result.pronunciation).toBeTruthy();
      expect(result.audioUrl).toMatch(/^https:\/\/cn\.bing\.com\/dict\/mediamp3/);
    }
  );
});
