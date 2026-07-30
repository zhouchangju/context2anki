import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AiProviderId, SelectionSnapshot, Settings } from '../src/domain/types';
import { analyzeWithAi } from '../src/services/ai';
import { aiProviders } from '../src/services/ai-providers';
import { defaultSettings } from '../src/services/storage';

const selection: SelectionSnapshot = {
  requestId: 'test-request',
  text: 'on the struggle bus',
  context: 'I was on the struggle bus with this project.',
  pageTitle: 'Example',
  pageUrl: 'https://example.com',
  isWord: false
};

function settingsFor(aiProviderId: AiProviderId, modelId: string): Settings {
  return {
    ...defaultSettings,
    apiKey: 'test-key',
    aiProviderId,
    modelId
  };
}

function successfulResponse() {
  return new Response(JSON.stringify({
    choices: [{
      finish_reason: 'stop',
      message: {
        content: JSON.stringify({
          meaning: '处境艰难。',
          notes: ['非正式表达。']
        })
      }
    }]
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AI provider requests', () => {
  it.each(aiProviders)('uses the $name endpoint and common JSON response contract', async provider => {
    const fetchMock = vi.fn().mockResolvedValue(successfulResponse());
    vi.stubGlobal('fetch', fetchMock);

    const result = await analyzeWithAi(
      selection,
      settingsFor(provider.id, provider.defaultModelId)
    );

    expect(result).toMatchObject({
      source: 'ai',
      text: selection.text,
      meaning: '处境艰难。',
      notes: ['非正式表达。']
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(provider.endpoint);
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer test-key'
    });
    expect(JSON.parse(init.body as string)).toMatchObject({
      model: provider.defaultModelId,
      response_format: { type: 'json_object' },
      stream: false
    });
  });

  it('keeps DeepSeek-only tuning out of other provider requests', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(successfulResponse())
      .mockResolvedValueOnce(successfulResponse());
    vi.stubGlobal('fetch', fetchMock);

    await analyzeWithAi(selection, settingsFor('deepseek', 'deepseek-v4-flash'));
    await analyzeWithAi(selection, settingsFor('openai', 'gpt-5.6'));

    const deepSeekBody = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string);
    const openAiBody = JSON.parse(fetchMock.mock.calls[1]?.[1]?.body as string);
    expect(deepSeekBody).toMatchObject({
      thinking: { type: 'disabled' },
      temperature: 0.2,
      max_tokens: 900
    });
    expect(openAiBody).not.toHaveProperty('thinking');
    expect(openAiBody).not.toHaveProperty('temperature');
    expect(openAiBody).not.toHaveProperty('max_tokens');
  });

  it('names the selected provider when a model is rejected', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));

    await expect(analyzeWithAi(
      selection,
      settingsFor('kimi', 'missing-model')
    )).rejects.toMatchObject({
      code: 'AI_UNAVAILABLE',
      message: expect.stringContaining('Kimi')
    });
  });
});
