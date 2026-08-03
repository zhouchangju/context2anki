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
