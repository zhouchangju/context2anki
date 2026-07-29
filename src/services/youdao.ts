import { PublicError, type LookupResult } from '../domain/types';

interface YoudaoTranslation {
  tr?: Array<{ l?: { i?: unknown } }>;
}

interface YoudaoWord {
  usphone?: string;
  usspeech?: string;
  trs?: YoudaoTranslation[];
}

export interface YoudaoResponse {
  simple?: { word?: YoudaoWord[] };
  ec?: { word?: YoudaoWord[] };
  expand_ec?: {
    word?: Array<{
      pos?: string;
      transList?: Array<{ trans?: string; content?: { detailPos?: string } }>;
    }>;
  };
}

function flattenTranslations(word?: YoudaoWord): string[] {
  return (word?.trs ?? [])
    .flatMap(item => item.tr ?? [])
    .flatMap(item => {
      const values = item.l?.i;
      return Array.isArray(values) ? values : [];
    })
    .filter((value): value is string => typeof value === 'string')
    .map(value => value.trim())
    .filter(Boolean);
}

export function parseYoudaoResponse(text: string, response: YoudaoResponse): LookupResult {
  const simple = response.simple?.word?.[0];
  const ec = response.ec?.word?.[0];
  const expanded = response.expand_ec?.word ?? [];
  const expandedMeanings = expanded
    .flatMap(item =>
      (item.transList ?? []).map(translation => {
        const pos = translation.content?.detailPos ?? item.pos ?? '';
        return [pos, translation.trans].filter(Boolean).join(' ');
      })
    )
    .filter(Boolean);
  const meanings = [...new Set([...expandedMeanings, ...flattenTranslations(ec)])].slice(0, 3);

  if (meanings.length === 0) {
    throw new PublicError('DICTIONARY_NOT_FOUND', `有道没有找到 “${text}” 的简明释义。`, true);
  }

  const speech = simple?.usspeech ?? ec?.usspeech;
  const [audioName, requestedType] = speech?.split('&type=') ?? [];
  return {
    source: 'dictionary',
    text,
    pronunciation: simple?.usphone ?? ec?.usphone,
    audioUrl: audioName
      ? `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(audioName)}&type=${requestedType === '1' ? '1' : '2'}`
      : undefined,
    meaning: meanings.join('\n'),
    notes: []
  };
}

export async function lookupYoudaoWord(text: string, signal?: AbortSignal): Promise<LookupResult> {
  try {
    const response = await fetch(`https://dict.youdao.com/jsonapi?q=${encodeURIComponent(text)}`, {
      signal,
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      throw new PublicError('DICTIONARY_UNAVAILABLE', '有道词典暂时无法访问。', true);
    }
    return parseYoudaoResponse(text, (await response.json()) as YoudaoResponse);
  } catch (error) {
    if (error instanceof PublicError) throw error;
    throw new PublicError('DICTIONARY_UNAVAILABLE', '有道词典请求失败，请稍后重试或使用 AI 解析。', true);
  }
}
