import { PublicError } from '../domain/types';

export function buildYoudaoAudioUrl(text: string): string {
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=2`;
}

export function isSupportedDictionaryAudioUrl(audioUrl: string): boolean {
  try {
    const url = new URL(audioUrl);
    if (url.protocol !== 'https:') return false;
    return (
      (url.hostname === 'dict.youdao.com' && url.pathname === '/dictvoice') ||
      (url.hostname === 'cn.bing.com' && url.pathname === '/dict/mediamp3')
    );
  } catch {
    return false;
  }
}

export async function fetchDictionaryAudio(audioUrl: string): Promise<{ base64: string }> {
  let url: URL;
  try {
    url = new URL(audioUrl);
  } catch {
    throw new PublicError('INVALID_REQUEST', '无效的音频地址。');
  }
  if (!isSupportedDictionaryAudioUrl(url.toString())) {
    throw new PublicError('INVALID_REQUEST', '不支持的音频来源。');
  }

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Audio unavailable');
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return { base64: btoa(binary) };
  } catch {
    throw new PublicError('DICTIONARY_UNAVAILABLE', '美音暂时无法播放，请稍后重试。', true);
  }
}
