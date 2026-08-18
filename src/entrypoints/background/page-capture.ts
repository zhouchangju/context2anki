import type { ContentControlMessage, PageCaptureState } from '../../domain/types';

const pageCaptureScript = 'page-capture.js';

function isPageCaptureState(value: unknown): value is PageCaptureState {
  return typeof value === 'object' && value !== null &&
    'enabled' in value && typeof value.enabled === 'boolean';
}

export async function togglePageCapture(tabId: number): Promise<PageCaptureState> {
  try {
    const response = await chrome.tabs.sendMessage<ContentControlMessage, PageCaptureState>(tabId, {
      type: 'TOGGLE_PAGE_CAPTURE'
    });
    if (!isPageCaptureState(response)) throw new Error('Invalid page capture response');
    return response;
  } catch {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      files: [pageCaptureScript]
    });
    const state = results[0]?.result;
    if (!isPageCaptureState(state)) throw new Error('Page capture script did not start');
    return state;
  }
}

export async function clearPageCaptureIndicator(tabId: number): Promise<void> {
  // The tab may disappear while Chrome is dispatching an update event. The
  // indicator is decorative, so a stale tab must not reject in the background.
  await Promise.allSettled([
    chrome.action.setBadgeText({ tabId, text: '' }),
    chrome.action.setTitle({ tabId, title: 'Context2Anki' })
  ]);
}
