import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearPageCaptureIndicator,
  togglePageCapture
} from '../src/entrypoints/background/page-capture';

describe('page capture injection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('toggles an existing page capture script without reinjecting it', async () => {
    const sendMessage = vi.fn().mockResolvedValue({ enabled: false });
    const executeScript = vi.fn();
    vi.stubGlobal('chrome', {
      tabs: { sendMessage },
      scripting: { executeScript }
    });

    await expect(togglePageCapture(12)).resolves.toEqual({ enabled: false });
    expect(sendMessage).toHaveBeenCalledWith(12, { type: 'TOGGLE_PAGE_CAPTURE' });
    expect(executeScript).not.toHaveBeenCalled();
  });

  it('injects and enables page capture when the current page has no script', async () => {
    const sendMessage = vi.fn().mockRejectedValue(new Error('No receiver'));
    const executeScript = vi.fn().mockResolvedValue([
      { frameId: 0, result: { enabled: true } }
    ]);
    vi.stubGlobal('chrome', {
      tabs: { sendMessage },
      scripting: { executeScript }
    });

    await expect(togglePageCapture(7)).resolves.toEqual({ enabled: true });
    expect(executeScript).toHaveBeenCalledWith({
      target: { tabId: 7 },
      files: ['page-capture.js']
    });
  });

  it('fails when the injected script does not confirm its state', async () => {
    vi.stubGlobal('chrome', {
      tabs: { sendMessage: vi.fn().mockRejectedValue(new Error('No receiver')) },
      scripting: { executeScript: vi.fn().mockResolvedValue([]) }
    });

    await expect(togglePageCapture(7)).rejects.toThrow('Page capture script did not start');
  });

  it('ignores action errors when a tab closes during indicator cleanup', async () => {
    const setBadgeText = vi.fn().mockRejectedValue(new Error('No tab with id: 7.'));
    const setTitle = vi.fn().mockRejectedValue(new Error('No tab with id: 7.'));
    vi.stubGlobal('chrome', {
      action: { setBadgeText, setTitle }
    });

    await expect(clearPageCaptureIndicator(7)).resolves.toBeUndefined();
    expect(setBadgeText).toHaveBeenCalledWith({ tabId: 7, text: '' });
    expect(setTitle).toHaveBeenCalledWith({ tabId: 7, title: 'Context2Anki' });
  });
});
