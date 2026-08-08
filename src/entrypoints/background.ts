import { addToAnki, getAnkiMetadata, setupAnki } from '../services/anki';
import { analyzeWithAi } from '../services/ai';
import { getAiProvider, isAiProviderId } from '../services/ai-providers';
import { buildYoudaoAudioUrl, fetchDictionaryAudio } from '../services/audio';
import { synthesizeAzureSpeech } from '../services/azure-speech';
import { defineBackground } from '#imports';
import { togglePageCapture } from './background/page-capture';
import { syncAllowlistScripts } from './background/allowlist-scripts';
import { lookupWord } from '../services/dictionary';
import { getSettings, saveSettings, withoutSecret } from '../services/storage';
import { cardDraftSchema, selectionSnapshotSchema } from '../domain/schemas';
import { isAllowedAnkiUrl } from '../domain/anki';
import { allowlistOrigins, isAllowlisted, toRegistrableDomain } from '../domain/allowlist';
import { isEnglishWord } from '../domain/text';
import {
  PublicError,
  type AnkiFieldMapping,
  type RequestMessage,
  type ResponseMessage
} from '../domain/types';

const togglePageCaptureMenuId = 'toggle-page-capture';
const addAllowlistMenuId = 'add-to-allowlist';

const requestTypes = new Set<RequestMessage['type']>([
  'LOOKUP_WORD',
  'GET_AUDIO',
  'ANALYZE_SELECTION',
  'ADD_TO_ANKI',
  'GET_OPTIONS',
  'SAVE_OPTIONS',
  'GET_ANKI_METADATA',
  'SETUP_ANKI',
  'TEST_AI',
  'OPEN_OPTIONS'
]);

function isRequestMessage(value: unknown): value is RequestMessage {
  return typeof value === 'object' && value !== null &&
    'type' in value && typeof value.type === 'string' && requestTypes.has(value.type as RequestMessage['type']);
}

function isAnkiMetadataRequest(
  message: RequestMessage
): message is Extract<RequestMessage, { type: 'GET_ANKI_METADATA' }> {
  return message.type === 'GET_ANKI_METADATA' &&
    typeof message.ankiUrl === 'string' &&
    isAllowedAnkiUrl(message.ankiUrl) &&
    message.ankiUrl.length <= 300 &&
    typeof message.modelName === 'string' &&
    message.modelName.length <= 200;
}

function isAnkiFieldMapping(value: unknown): value is AnkiFieldMapping {
  if (typeof value !== 'object' || value === null) return false;
  const fields: Array<keyof AnkiFieldMapping> = [
    'text',
    'pronunciation',
    'audio',
    'meaning',
    'notes',
    'context',
    'sourceTitle',
    'sourceUrl',
    'capturedAt',
    'uniqueKey'
  ];
  return fields.every(field => {
    const fieldValue = (value as Record<string, unknown>)[field];
    return typeof fieldValue === 'string' && fieldValue.length <= 200;
  });
}

function isAllowlistDomainList(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  if (value.length > 200) return false;
  return value.every(item => typeof item === 'string' && item.length <= 253);
}

function isAnkiSetupRequest(
  message: RequestMessage
): message is Extract<RequestMessage, { type: 'SETUP_ANKI' }> {
  if (message.type !== 'SETUP_ANKI' || typeof message.anki !== 'object' || message.anki === null) {
    return false;
  }
  return typeof message.anki.ankiUrl === 'string' &&
    isAllowedAnkiUrl(message.anki.ankiUrl) &&
    message.anki.ankiUrl.length <= 300 &&
    typeof message.anki.deckName === 'string' &&
    message.anki.deckName.length > 0 &&
    message.anki.deckName.length <= 200 &&
    typeof message.anki.modelName === 'string' &&
    message.anki.modelName.length > 0 &&
    message.anki.modelName.length <= 200 &&
    isAnkiFieldMapping(message.anki.ankiFieldMap);
}

function isSettingsSaveRequest(
  message: RequestMessage
): message is Extract<RequestMessage, { type: 'SAVE_OPTIONS' }> {
  if (message.type !== 'SAVE_OPTIONS' || typeof message.patch !== 'object' || message.patch === null) {
    return false;
  }
  const patch = message.patch as Record<string, unknown>;
  const allowedKeys = new Set([
    'apiKey',
    'azureTranslatorKey',
    'azureTranslatorRegion',
    'azureSpeechKey',
    'azureSpeechRegion',
    'azureSpeechVoice',
    'aiProviderId',
    'modelId',
    'wordDictionaryId',
    'pronunciationProvider',
    'ankiUrl',
    'deckName',
    'modelName',
    'ankiFieldMap',
    'allowlistDomains'
  ]);
  if (!Object.keys(patch).every(key => allowedKeys.has(key))) return false;
  if ('apiKey' in patch && patch.apiKey !== null &&
      (typeof patch.apiKey !== 'string' || patch.apiKey.length > 1000)) return false;
  for (const key of ['azureTranslatorKey', 'azureSpeechKey']) {
    if (key in patch && patch[key] !== null &&
        (typeof patch[key] !== 'string' || patch[key].length > 1000)) return false;
  }
  if ('aiProviderId' in patch && !isAiProviderId(patch.aiProviderId)) return false;
  if ('modelId' in patch &&
      (typeof patch.modelId !== 'string' || !patch.modelId.trim() || patch.modelId.length > 200)) return false;
  if ('wordDictionaryId' in patch &&
      patch.wordDictionaryId !== 'youdao' && patch.wordDictionaryId !== 'bing' && patch.wordDictionaryId !== 'wiktionary') return false;
  if ('pronunciationProvider' in patch &&
      patch.pronunciationProvider !== 'youdao' && patch.pronunciationProvider !== 'azure') return false;
  for (const key of ['azureTranslatorRegion', 'azureSpeechRegion', 'azureSpeechVoice']) {
    if (key in patch &&
        (typeof patch[key] !== 'string' || !patch[key].trim() || patch[key].length > 200)) return false;
  }
  if ('ankiUrl' in patch &&
      (typeof patch.ankiUrl !== 'string' ||
        !isAllowedAnkiUrl(patch.ankiUrl) ||
        patch.ankiUrl.length > 300)) return false;
  if ('deckName' in patch &&
      (typeof patch.deckName !== 'string' || !patch.deckName.trim() || patch.deckName.length > 200)) return false;
  if ('modelName' in patch &&
      (typeof patch.modelName !== 'string' || !patch.modelName.trim() || patch.modelName.length > 200)) return false;
  if ('ankiFieldMap' in patch && !isAnkiFieldMapping(patch.ankiFieldMap)) return false;
  if ('allowlistDomains' in patch && !isAllowlistDomainList(patch.allowlistDomains)) return false;
  return true;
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

async function updatePageCapture(tabId: number): Promise<void> {
  const response = await togglePageCapture(tabId);
  await chrome.action.setBadgeText({ tabId, text: response.enabled ? 'ON' : '' });
  await chrome.action.setTitle({
    tabId,
    title: response.enabled ? 'Context2Anki：本页划词已开启' : 'Context2Anki：本页划词已关闭'
  });
}

function clearPageCaptureIndicator(tabId: number): void {
  void chrome.action.setBadgeText({ tabId, text: '' });
  void chrome.action.setTitle({ tabId, title: 'Context2Anki' });
}

async function markAllowlistedTab(tabId: number, url: string | undefined): Promise<void> {
  if (!url) return;
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return;
  }
  const settings = await getSettings();
  if (!isAllowlisted(hostname, settings.allowlistDomains)) return;
  // The tab may be closed or navigated away between the onUpdated event and
  // here. Badge is decorative, so swallow the "no tab" error silently.
  try {
    await chrome.action.setBadgeText({ tabId, text: 'ON' });
    await chrome.action.setTitle({ tabId, title: 'Context2Anki：本页划词已开启（白名单）' });
  } catch {
    // Tab no longer exists; nothing to update.
  }
}

async function addCurrentTabToAllowlist(tab: chrome.tabs.Tab): Promise<void> {
  if (tab.id === undefined) return;
  const url = tab.url ?? tab.pendingUrl;
  if (!url) return;
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return;
  }
  const domain = toRegistrableDomain(hostname);
  if (!domain) return;
  const settings = await getSettings();
  if (isAllowlisted(hostname, settings.allowlistDomains)) {
    await chrome.action.setBadgeText({ tabId: tab.id, text: '★' });
    await chrome.action.setTitle({ tabId: tab.id, title: `Context2Anki：${domain} 已在白名单中` });
    return;
  }
  // chrome.permissions.request cannot run in a service worker. When the
  // all-sites origin has already been granted (e.g. via the options page),
  // add the domain directly. Otherwise open the options page with the domain
  // pre-filled so the user can complete the one-time permission grant there.
  const alreadyGranted = await chrome.permissions.contains({ origins: [...allowlistOrigins] });
  if (!alreadyGranted) {
    await chrome.tabs.create({
      url: `${chrome.runtime.getURL('options.html')}?allowlistAdd=${encodeURIComponent(domain)}`
    });
    return;
  }
  const next = await saveSettings({ allowlistDomains: [...settings.allowlistDomains, domain] });
  await syncAllowlistScripts(next.allowlistDomains);
  await chrome.action.setBadgeText({ tabId: tab.id, text: '★' });
  await chrome.action.setTitle({
    tabId: tab.id,
    title: `Context2Anki：已将 ${domain} 加入白名单，刷新页面后自动开启`
  });
}

export default defineBackground(() => {
  void chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
  // Service workers are evicted on idle, which drops dynamically registered
  // content scripts. Re-sync on every wake-up so allowlisted sites stay covered.
  void syncAllowlistScripts();

  chrome.runtime.onInstalled.addListener(details => {
    void chrome.contextMenus.removeAll().then(() => {
      chrome.contextMenus.create({
        id: togglePageCaptureMenuId,
        title: 'Context2Anki：开启/关闭本页划词',
        contexts: ['page', 'selection'],
        documentUrlPatterns: ['http://*/*', 'https://*/*']
      });
      chrome.contextMenus.create({
        id: addAllowlistMenuId,
        title: 'Context2Anki：将本站加入白名单',
        contexts: ['page'],
        documentUrlPatterns: ['http://*/*', 'https://*/*']
      });
    });
    void syncAllowlistScripts();
    if (details.reason === 'install') void chrome.runtime.openOptionsPage();
  });

  const onPageCaptureToggle = (tab?: chrome.tabs.Tab) => {
    if (tab?.id === undefined) return;
    const tabId = tab.id;
    void updatePageCapture(tabId).catch(() => {
      clearPageCaptureIndicator(tabId);
    });
  };

  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === togglePageCaptureMenuId) onPageCaptureToggle(tab);
    else if (info.menuItemId === addAllowlistMenuId && tab) void addCurrentTabToAllowlist(tab);
  });
  chrome.action.onClicked.addListener(onPageCaptureToggle);
  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'loading') clearPageCaptureIndicator(tabId);
    // Allowlisted pages are auto-injected by registerContentScripts, so the
    // badge is never set by the normal toggle path. Sync it here once the
    // page finishes loading so the toolbar reflects the enabled state.
    if (changeInfo.status === 'complete') void markAllowlistedTab(tabId, tab.url);
  });

  chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    void (async () => {
      try {
        if (!isRequestMessage(message)) {
          sendResponse({ ok: false, error: { code: 'INVALID_REQUEST', message: '无效请求。', retryable: false } });
          return;
        }
        switch (message.type) {
          case 'LOOKUP_WORD': {
            const selection = selectionSnapshotSchema.safeParse(message.selection);
            if (!selection.success || !selection.data.isWord || !isEnglishWord(selection.data.text)) {
              throw new PublicError('INVALID_REQUEST', '无效的单词查询请求。');
            }
            const settings = await getSettings();
            sendResponse({
              ok: true,
              data: await lookupWord(selection.data.text, settings.wordDictionaryId, undefined, settings)
            });
            return;
          }
          case 'GET_AUDIO':
            if (typeof message.text !== 'string' || !message.text.trim() || message.text.length > 300 ||
                (message.audioUrl !== undefined && (typeof message.audioUrl !== 'string' || message.audioUrl.length > 5000))) {
              throw new PublicError('INVALID_REQUEST', '无效的音频请求。');
            }
            {
              const settings = await getSettings();
              const data = settings.pronunciationProvider === 'azure'
                ? await synthesizeAzureSpeech(message.text.trim(), settings)
                : await fetchDictionaryAudio(buildYoudaoAudioUrl(message.text.trim()));
              sendResponse({ ok: true, data });
            }
            return;
          case 'ANALYZE_SELECTION': {
            const selection = selectionSnapshotSchema.safeParse(message.selection);
            if (!selection.success) {
              throw new PublicError('INVALID_REQUEST', '无效的 AI 解析请求。');
            }
            const settings = await getSettings();
            sendResponse({ ok: true, data: await analyzeWithAi(selection.data, settings) });
            return;
          }
          case 'ADD_TO_ANKI': {
            const draft = cardDraftSchema.safeParse(message.draft);
            if (!draft.success) {
              throw new PublicError('INVALID_REQUEST', '无效的 Anki 卡片请求。');
            }
            const settings = await getSettings();
            sendResponse({ ok: true, data: await addToAnki(draft.data, settings) });
            return;
          }
          case 'GET_OPTIONS': {
            const settings = await getSettings();
            sendResponse({ ok: true, data: withoutSecret(settings) });
            return;
          }
          case 'SAVE_OPTIONS': {
            if (!isSettingsSaveRequest(message)) {
              throw new PublicError('INVALID_REQUEST', '无效的设置保存请求。');
            }
            const settings = await saveSettings({
              ...message.patch,
              modelId: message.patch.modelId?.trim()
            });
            await syncAllowlistScripts(settings.allowlistDomains);
            sendResponse({ ok: true, data: withoutSecret(settings) });
            return;
          }
          case 'GET_ANKI_METADATA': {
            if (!isAnkiMetadataRequest(message)) {
              throw new PublicError('INVALID_REQUEST', '无效的 Anki 配置读取请求。');
            }
            sendResponse({
              ok: true,
              data: await getAnkiMetadata(message.ankiUrl, message.modelName.trim())
            });
            return;
          }
          case 'SETUP_ANKI': {
            if (!isAnkiSetupRequest(message)) {
              throw new PublicError('INVALID_REQUEST', '无效的 Anki 配置请求。');
            }
            const settings = {
              ...await getSettings(),
              ...message.anki,
              deckName: message.anki.deckName.trim(),
              modelName: message.anki.modelName.trim()
            };
            const metadata = await setupAnki(settings);
            sendResponse({ ok: true, data: { message: 'Anki 配置有效。', metadata } });
            return;
          }
          case 'TEST_AI': {
            const settings = await getSettings();
            const provider = getAiProvider(settings.aiProviderId);
            await analyzeWithAi(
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
            sendResponse({ ok: true, data: { message: `${provider.name} 连接成功。` } });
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
