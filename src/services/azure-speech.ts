import { PublicError, type Settings } from '../domain/types';

const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&apos;');
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function synthesizeAzureSpeech(text: string, settings: Settings): Promise<{ base64: string }> {
  if (!settings.azureSpeechKey.trim() || !settings.azureSpeechRegion.trim()) {
    throw new PublicError('NOT_CONFIGURED', '请先在设置中填写 Azure Speech 的 Key 和区域。');
  }
  const voice = settings.azureSpeechVoice.trim() || 'en-US-JennyNeural';
  const language = voice.match(/^([a-z]{2}-[A-Z]{2})-/)?.[1] ?? 'en-US';
  const ssml = `<speak version="1.0" xml:lang="${language}"><voice name="${escapeXml(voice)}">${escapeXml(text)}</voice></speak>`;
  try {
    const response = await fetch(
      `https://${encodeURIComponent(settings.azureSpeechRegion.trim())}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: 'POST',
        headers: {
          Accept: 'audio/mpeg',
          'Content-Type': 'application/ssml+xml',
          'Ocp-Apim-Subscription-Key': settings.azureSpeechKey.trim(),
          'X-Microsoft-OutputFormat': OUTPUT_FORMAT
        },
        body: ssml
      }
    );
    if (!response.ok) throw new Error(`Azure Speech HTTP ${response.status}`);
    return { base64: toBase64(new Uint8Array(await response.arrayBuffer())) };
  } catch (error) {
    if (error instanceof PublicError) throw error;
    throw new PublicError('DICTIONARY_UNAVAILABLE', 'Azure Speech 暂时无法访问，请检查 Key、区域和语音名称。', true);
  }
}
