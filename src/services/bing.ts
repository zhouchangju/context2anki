import { PublicError, type LookupResult } from '../domain/types';

const BING_ORIGIN = 'https://cn.bing.com';

const namedEntities: Record<string, string> = {
  amp: '&',
  apos: '\'',
  gt: '>',
  lt: '<',
  nbsp: ' ',
  quot: '"'
};

function decodeHtml(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith('#x')) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
    }
    if (entity.startsWith('#')) {
      const codePoint = Number.parseInt(entity.slice(1), 10);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
    }
    return namedEntities[entity.toLowerCase()] ?? match;
  });
}

function textContent(fragment: string): string {
  return decodeHtml(
    fragment
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function classText(html: string, className: string): string {
  const match = html.match(
    new RegExp(
      `<([a-z][\\w:-]*)\\b[^>]*class=["'][^"']*\\b${className}\\b[^"']*["'][^>]*>([\\s\\S]*?)<\\/\\1>`,
      'i'
    )
  );
  return match?.[2] ? textContent(match[2]) : '';
}

function attributeFromElementWithId(html: string, id: string, attribute: string): string {
  const tag = html.match(new RegExp(`<[^>]*\\bid=["']${id}["'][^>]*>`, 'i'))?.[0];
  if (!tag) return '';
  const value = tag.match(new RegExp(`\\b${attribute}=["']([^"']+)["']`, 'i'))?.[1];
  return value ? decodeHtml(value) : '';
}

function conciseMeanings(html: string): string[] {
  const meanings: string[] = [];
  for (const match of html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
    const item = match[1];
    if (!item) continue;
    if (!/\bclass=["'][^"']*\bpos\b[^"']*["']/i.test(item) ||
        !/\bclass=["'][^"']*\bdef\b[^"']*["']/i.test(item)) {
      continue;
    }
    const partOfSpeech = classText(item, 'pos');
    const fullText = textContent(item);
    const definition = fullText.startsWith(partOfSpeech)
      ? fullText.slice(partOfSpeech.length).trim()
      : fullText;
    const meaning = [partOfSpeech, definition].filter(Boolean).join(' ');
    if (meaning && !meanings.includes(meaning)) meanings.push(meaning);
    if (meanings.length === 3) break;
  }
  return meanings;
}

export function parseBingResponse(text: string, html: string): LookupResult {
  const meanings = conciseMeanings(html);
  if (meanings.length === 0) {
    throw new PublicError('DICTIONARY_NOT_FOUND', `必应词典没有找到 “${text}” 的简明释义。`, true);
  }

  const rawPronunciation = classText(html, 'hd_prUS') || classText(html, 'hd_pr');
  const pronunciation = rawPronunciation
    .replace(/^(?:美|英国)\s*/, '')
    .replace(/^\[|\]$/g, '')
    .trim();
  const audioPath = attributeFromElementWithId(html, 'bigaud_us', 'data-mp3link');

  return {
    source: 'dictionary',
    text,
    pronunciation: pronunciation || undefined,
    audioUrl: audioPath ? new URL(audioPath, BING_ORIGIN).toString() : undefined,
    meaning: meanings.join('\n'),
    notes: []
  };
}

export async function lookupBingWord(text: string, signal?: AbortSignal): Promise<LookupResult> {
  try {
    const response = await fetch(
      `${BING_ORIGIN}/dict/search?q=${encodeURIComponent(text)}&mkt=zh-CN&setLang=zh`,
      {
        signal,
        headers: { Accept: 'text/html' }
      }
    );
    if (!response.ok) {
      throw new PublicError('DICTIONARY_UNAVAILABLE', '必应词典暂时无法访问。', true);
    }
    return parseBingResponse(text, await response.text());
  } catch (error) {
    if (error instanceof PublicError) throw error;
    throw new PublicError('DICTIONARY_UNAVAILABLE', '必应词典请求失败，请稍后重试或使用 AI 解析。', true);
  }
}
