import { afterEach, describe, expect, it, vi } from 'vitest';
import { synthesizeAzureSpeech } from '../src/services/azure-speech';
import { translateWordToChinese } from '../src/services/azure-translator';
import type { Settings } from '../src/domain/types';
import { defaultSettings } from '../src/services/storage';

afterEach(() => {
  vi.unstubAllGlobals();
});

function azureSettings(patch: Partial<Settings> = {}): Settings {
  return {
    ...defaultSettings,
    azureTranslatorKey: 'translator-key',
    azureTranslatorRegion: 'eastasia',
    azureSpeechKey: 'speech-key',
    azureSpeechRegion: 'eastasia',
    azureSpeechVoice: 'en-US-JennyNeural',
    ...patch
  };
}

describe('Azure Translator', () => {
  it('formats dictionary translations with parts of speech', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([
      {
        translations: [
          { displayTarget: '灾难', posTag: 'NOUN' },
          { displayTarget: '末日', posTag: 'NOUN' }
        ]
      }
    ]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(translateWordToChinese('apocalypse', azureSettings())).resolves.toEqual([
      'n. 灾难',
      'n. 末日'
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/Dictionary/Lookup'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Ocp-Apim-Subscription-Key': 'translator-key',
          'Ocp-Apim-Subscription-Region': 'eastasia'
        })
      })
    );
  });

  it('falls back to regular translation when the dictionary has no entry', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ translations: [] }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([
        { translations: [{ text: '一个新词', to: 'zh-Hans' }] }
      ]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(translateWordToChinese('newword', azureSettings())).resolves.toEqual(['一个新词']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('requires a Translator key and region', async () => {
    await expect(translateWordToChinese('word', azureSettings({ azureTranslatorKey: '' })))
      .rejects.toMatchObject({ code: 'NOT_CONFIGURED' });
  });
});

describe('Azure Speech', () => {
  it('posts escaped SSML to the selected neural voice endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await synthesizeAzureSpeech('rock & roll <3', azureSettings());

    expect(result.base64).toBe('AQID');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://eastasia.tts.speech.microsoft.com/cognitiveservices/v1');
    expect(init.headers).toMatchObject({
      'Ocp-Apim-Subscription-Key': 'speech-key',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3'
    });
    expect(String(init.body)).toContain('rock &amp; roll &lt;3');
    expect(String(init.body)).toContain('en-US-JennyNeural');
  });
});
