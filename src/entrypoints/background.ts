import { addToAnki, setupAnki } from '../services/anki';
import { fetchYoudaoAudio } from '../services/audio';
import { defineBackground } from '#imports';
import { analyzeWithDeepSeek } from '../services/deepseek';
import { getSettings, saveSettings, withoutSecret } from '../services/storage';
import { lookupYoudaoWord } from '../services/youdao';
import { PublicError, type RequestMessage, type ResponseMessage } from '../domain/types';

const requestTypes = new Set<RequestMessage['type']>([
  'LOOKUP_WORD',
  'GET_AUDIO',
  'ANALYZE_SELECTION',
  'ADD_TO_ANKI',
  'GET_OPTIONS',
  'SAVE_OPTIONS',
  'SETUP_ANKI',
  'TEST_DEEPSEEK',
  'OPEN_OPTIONS'
]);

function isRequestMessage(value: unknown): value is RequestMessage {
  return typeof value === 'object' && value !== null &&
    'type' in value && typeof value.type === 'string' && requestTypes.has(value.type as RequestMessage['type']);
}

function asError(error: unknown): ResponseMessage<never> {
  if (error instanceof PublicError) {
    return {
      ok: false,
      error: { code: error.code, message: error.message, retryable: error.retryable }
    };
  }
  return {
    ok: false,
    error: { code: 'UNKNOWN', message: '发生了意外错误，请重试。', retryable: true }
  };
}

export default defineBackground(() => {
  void chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

  chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    void (async () => {
      try {
        if (!isRequestMessage(message)) {
          sendResponse({ ok: false, error: { code: 'INVALID_REQUEST', message: '无效请求。', retryable: false } });
          return;
        }
        switch (message.type) {
          case 'LOOKUP_WORD':
            sendResponse({ ok: true, data: await lookupYoudaoWord(message.selection.text) });
            return;
          case 'GET_AUDIO':
            sendResponse({ ok: true, data: await fetchYoudaoAudio(message.audioUrl) });
            return;
          case 'ANALYZE_SELECTION': {
            const settings = await getSettings();
            sendResponse({ ok: true, data: await analyzeWithDeepSeek(message.selection, settings) });
            return;
          }
          case 'ADD_TO_ANKI': {
            const settings = await getSettings();
            sendResponse({ ok: true, data: await addToAnki(message.draft, settings) });
            return;
          }
          case 'GET_OPTIONS': {
            const settings = await getSettings();
            sendResponse({ ok: true, data: withoutSecret(settings) });
            return;
          }
          case 'SAVE_OPTIONS': {
            const settings = await saveSettings(message.patch);
            sendResponse({ ok: true, data: withoutSecret(settings) });
            return;
          }
          case 'SETUP_ANKI': {
            const settings = await getSettings();
            await setupAnki(settings);
            sendResponse({ ok: true, data: { message: 'Anki 已完成配置。' } });
            return;
          }
          case 'TEST_DEEPSEEK': {
            const settings = await getSettings();
            await analyzeWithDeepSeek(
              {
                requestId: 'connection-test',
                text: 'on the struggle bus',
                context: 'I was on the struggle bus with this project.',
                pageTitle: '',
                pageUrl: 'https://example.com',
                isWord: false
              },
              settings
            );
            sendResponse({ ok: true, data: { message: 'DeepSeek 连接成功。' } });
            return;
          }
          case 'OPEN_OPTIONS':
            await chrome.runtime.openOptionsPage();
            sendResponse({ ok: true, data: undefined });
            return;
        }
      } catch (error) {
        sendResponse(asError(error));
      }
    })();
    return true;
  });
});
