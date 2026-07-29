import { describe, expect, it } from 'vitest';
import { parseYoudaoResponse } from '../src/services/youdao';

describe('Youdao dictionary provider', () => {
  it('keeps concise Chinese definitions and uses American audio', () => {
    const result = parseYoudaoResponse('context', {
      simple: { word: [{ usphone: 'ˈkɑːntekst', usspeech: 'context&type=2' }] },
      ec: {
        word: [
          {
            trs: [{ tr: [{ l: { i: ['n. 背景；上下文'] } }] }]
          }
        ]
      },
      expand_ec: {
        word: [
          {
            pos: 'n.',
            transList: [
              { trans: '背景，环境', content: { detailPos: 'n.' } },
              { trans: '上下文，语境', content: { detailPos: 'n.' } }
            ]
          }
        ]
      }
    });

    expect(result.pronunciation).toBe('ˈkɑːntekst');
    expect(result.audioUrl).toBe('https://dict.youdao.com/dictvoice?audio=context&type=2');
    expect(result.meaning.split('\n')).toEqual(['n. 背景，环境', 'n. 上下文，语境', 'n. 背景；上下文']);
  });

  it('rejects a response without usable definitions', () => {
    expect(() => parseYoudaoResponse('missing', { simple: { word: [{}] } })).toThrow('有道没有找到');
  });
});
