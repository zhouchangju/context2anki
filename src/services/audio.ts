import { PublicError } from '../domain/types';

export async function fetchYoudaoAudio(audioUrl: string): Promise<{ base64: string }> {
  let url: URL;
  try {
    url = new URL(audioUrl);
  } catch {
    throw new PublicError('INVALID_REQUEST', '无效的音频地址。');
  }
  if (url.protocol !== 'https:' || url.hostname !== 'dict.youdao.com') {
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
