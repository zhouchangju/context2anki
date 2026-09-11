import type { AiProviderId } from '../domain/types';

export interface AiProviderDefinition {
  id: AiProviderId;
  name: string;
  endpoint: string;
  permissionOrigin: string;
  defaultModelId: string;
}

export const aiProviders: readonly AiProviderDefinition[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    endpoint: 'https://api.deepseek.com/chat/completions',
    permissionOrigin: 'https://api.deepseek.com/*',
    defaultModelId: 'deepseek-v4.1-flash-expires-on-0910'
  },
  {
    id: 'openai',
    name: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    permissionOrigin: 'https://api.openai.com/*',
    defaultModelId: 'gpt-5.6'
  },
  {
    id: 'kimi',
    name: 'Kimi',
    endpoint: 'https://api.moonshot.cn/v1/chat/completions',
    permissionOrigin: 'https://api.moonshot.cn/*',
    defaultModelId: 'kimi-k2.6'
  },
  {
    id: 'gemini',
    name: 'Gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    permissionOrigin: 'https://generativelanguage.googleapis.com/*',
    defaultModelId: 'gemini-3.6-flash'
  }
];

export function isAiProviderId(value: unknown): value is AiProviderId {
  return aiProviders.some(provider => provider.id === value);
}

export function getAiProvider(id: AiProviderId): AiProviderDefinition {
  const provider = aiProviders.find(candidate => candidate.id === id);
  if (!provider) {
    throw new Error(`Unsupported AI provider: ${id}`);
  }
  return provider;
}
