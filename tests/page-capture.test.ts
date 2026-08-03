import { afterEach, describe, expect, it, vi } from 'vitest';
import { togglePageCapture } from '../src/entrypoints/background/page-capture';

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
});
