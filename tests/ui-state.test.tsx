/** @vitest-environment jsdom */

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentApp } from '../src/entrypoints/content/content-app';
import { OptionsApp } from '../src/entrypoints/options/options-app';
import type { LookupResult, SelectionSnapshot } from '../src/domain/types';
import { defaultSettings, withoutSecret } from '../src/services/storage';

const captureSelectionMock = vi.hoisted(() => vi.fn());

vi.mock('../src/entrypoints/content/context', () => ({
  captureSelection: captureSelectionMock
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(next => {
    resolve = next;
  });
  return { promise, resolve };
}

function capturedSelection(text: string, requestId: string) {
  const snapshot: SelectionSnapshot = {
    requestId,
    text,
    context: `Read ${text} here.`,
    pageTitle: 'Example',
    pageUrl: 'https://example.com',
    isWord: true
  };
  return {
    snapshot,
    rect: new DOMRect(20, 20, 100, 20),
    actionPoint: { x: 120, y: 40 }
  };
}

function dictionaryResult(text: string): LookupResult {
  return {
    source: 'dictionary',
    dictionaryId: 'youdao',
    text,
    meaning: `${text} meaning`,
    notes: []
  };
}

type RuntimeMessageListener = Parameters<typeof chrome.runtime.onMessage.addListener>[0];

describe('content request lifecycle', () => {
  let container: HTMLDivElement;
  let root: Root;
  let sendMessageMock: ReturnType<typeof vi.fn>;
  let runtimeMessageListener: RuntimeMessageListener | undefined;

  const togglePageCapture = () => {
    const sendResponse = vi.fn();
    act(() => {
      runtimeMessageListener?.(
        { type: 'TOGGLE_PAGE_CAPTURE' },
        {} as chrome.runtime.MessageSender,
        sendResponse
      );
    });
    return sendResponse;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    captureSelectionMock.mockReset();
    vi.spyOn(window, 'getSelection').mockReturnValue({
      toString: () => 'selected'
    } as Selection);
    sendMessageMock = vi.fn();
    runtimeMessageListener = undefined;
    vi.stubGlobal('chrome', {
      runtime: {
        id: 'test-extension',
        getURL: (path: string) => path,
        sendMessage: sendMessageMock,
        onMessage: {
          addListener: vi.fn((listener: RuntimeMessageListener) => {
            runtimeMessageListener = listener;
          }),
          removeListener: vi.fn()
        }
      }
    });
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean })
      .IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    act(() => root.render(<ContentApp />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('stays quiet until page capture is enabled', () => {
    captureSelectionMock.mockReturnValue(capturedSelection('alpha', 'request-alpha'));

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });

    expect(captureSelectionMock).not.toHaveBeenCalled();
    expect(sendMessageMock).not.toHaveBeenCalled();
    expect(container.querySelector('.c2a-panel')).toBeNull();
    expect(container.querySelector('.c2a-toolbar')).toBeNull();
  });

  it('starts enabled when injected after an explicit user action', () => {
    act(() => root.unmount());
    root = createRoot(container);
    act(() => root.render(<ContentApp initialPageCaptureEnabled />));
    expect(container.textContent).toContain('本页划词已开启');

    captureSelectionMock.mockReturnValue(capturedSelection('alpha', 'request-alpha'));
    sendMessageMock.mockReturnValue(new Promise(() => undefined));

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });

    expect(captureSelectionMock).toHaveBeenCalledTimes(1);
  });

  it('toggles page capture and ignores right-clicks', () => {
    captureSelectionMock.mockReturnValue(capturedSelection('alpha', 'request-alpha'));

    const response = togglePageCapture();
    expect(response).toHaveBeenCalledWith({ enabled: true });
    expect(container.textContent).toContain('本页划词已开启');

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { button: 2, clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });

    expect(captureSelectionMock).not.toHaveBeenCalled();
    expect(sendMessageMock).not.toHaveBeenCalled();
  });

  it('does not reopen a card after Escape while a lookup is pending', async () => {
    const lookup = deferred<unknown>();
    captureSelectionMock.mockReturnValue(capturedSelection('alpha', 'request-alpha'));
    sendMessageMock.mockReturnValue(lookup.promise);
    togglePageCapture();

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });
    expect(container.textContent).toContain('正在查询词典');

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    await act(async () => {
      lookup.resolve({ ok: true, data: dictionaryResult('alpha') });
      await lookup.promise;
    });

    expect(container.querySelector('.c2a-panel')).toBeNull();
    expect(container.querySelector('.c2a-toolbar')).toBeNull();
  });

  it('keeps the newest selection when lookup responses arrive out of order', async () => {
    const first = deferred<unknown>();
    const second = deferred<unknown>();
    captureSelectionMock
      .mockReturnValueOnce(capturedSelection('alpha', 'request-alpha'))
      .mockReturnValueOnce(capturedSelection('beta', 'request-beta'));
    sendMessageMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    togglePageCapture();

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });

    await act(async () => {
      second.resolve({ ok: true, data: dictionaryResult('beta') });
      await second.promise;
    });
    expect(container.textContent).toContain('beta meaning');

    await act(async () => {
      first.resolve({ ok: true, data: dictionaryResult('alpha') });
      await first.promise;
    });
    expect(container.textContent).toContain('beta meaning');
    expect(container.textContent).not.toContain('alpha meaning');
  });

  it('keeps the original multiword selection visible after AI analysis', async () => {
    const selection = capturedSelection('On the Struggle Bus', 'request-phrase');
    selection.snapshot.isWord = false;
    selection.snapshot.context = selection.snapshot.text;
    captureSelectionMock.mockReturnValue(selection);
    sendMessageMock.mockResolvedValue({
      ok: true,
      data: {
        source: 'ai',
        text: 'on the struggle bus',
        meaning: '陷入困境',
        notes: []
      } satisfies LookupResult
    });
    togglePageCapture();

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });
    const analyzeButton = container.querySelector<HTMLButtonElement>('[aria-label="使用 AI 解析"]');
    await act(async () => {
      analyzeButton?.click();
      await Promise.resolve();
    });

    expect(container.querySelector('.c2a-target-text')?.textContent).toBe('On the Struggle Bus');
    expect(container.textContent).toContain('陷入困境');
  });

  it('sends selected emphasis as structured rich text when adding to Anki', async () => {
    captureSelectionMock.mockReturnValue(capturedSelection('alpha', 'request-alpha'));
    sendMessageMock
      .mockResolvedValueOnce({ ok: true, data: dictionaryResult('alpha') })
      .mockResolvedValueOnce({ ok: true, data: { status: 'added' } });
    togglePageCapture();

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });
    await act(async () => {
      await Promise.resolve();
    });

    const editor = container.querySelector<HTMLElement>('[aria-label="含义编辑器"]');
    expect(editor?.getAttribute('contenteditable')).toBe('true');
    expect(container.querySelector('[aria-label="加粗"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="清除格式"]')?.textContent).toBe('清除');

    act(() => {
      if (!editor) return;
      editor.innerHTML = '<b>alpha</b> meaning';
      editor.dispatchEvent(new InputEvent('input', { bubbles: true }));
    });
    const addButton = container.querySelector<HTMLButtonElement>('[aria-label="加入 Anki"]');
    await act(async () => {
      addButton?.click();
      await Promise.resolve();
    });

    expect(sendMessageMock).toHaveBeenLastCalledWith(expect.objectContaining({
      type: 'ADD_TO_ANKI',
      draft: expect.objectContaining({
        meaning: 'alpha meaning',
        formattedMeaning: [
          { text: 'alpha', bold: true },
          { text: ' meaning' }
        ]
      })
    }));
  });

  it('closes the card and invalidates a pending lookup when page capture is disabled', async () => {
    const lookup = deferred<unknown>();
    captureSelectionMock.mockReturnValue(capturedSelection('alpha', 'request-alpha'));
    sendMessageMock.mockReturnValue(lookup.promise);
    togglePageCapture();

    act(() => {
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 120, clientY: 40 }));
      vi.advanceTimersByTime(80);
    });
    expect(container.textContent).toContain('正在查询词典');

    const response = togglePageCapture();
    expect(response).toHaveBeenCalledWith({ enabled: false });
    expect(container.querySelector('.c2a-panel')).toBeNull();

    await act(async () => {
      lookup.resolve({ ok: true, data: dictionaryResult('alpha') });
      await lookup.promise;
    });

    expect(container.querySelector('.c2a-panel')).toBeNull();
  });
});

describe('options loading state', () => {
  it('shows the load error and a retry action instead of loading forever', async () => {
    vi.stubGlobal('chrome', {
      runtime: {
        sendMessage: vi.fn().mockRejectedValue(new Error('设置读取失败'))
      }
    });
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<OptionsApp />);
      await Promise.resolve();
    });

    expect(container.textContent).toContain('设置读取失败');
    expect(container.textContent).toContain('重试');

    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('invalidates loaded Anki metadata when the connection address changes', async () => {
    const safeSettings = withoutSecret(defaultSettings);
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        data: safeSettings
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          version: 6,
          deckNames: ['Learning'],
          modelNames: ['Context2Anki'],
          modelName: 'Context2Anki',
          fieldNames: Object.values(defaultSettings.ankiFieldMap)
        }
      });
    vi.stubGlobal('chrome', {
      runtime: { sendMessage },
      permissions: { request: vi.fn().mockResolvedValue(true) }
    });
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<OptionsApp />);
      await Promise.resolve();
    });
    const readButton = Array.from(container.querySelectorAll('button'))
      .find(button => button.textContent === '读取 Anki');
    await act(async () => {
      readButton?.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain('AnkiConnect v6');

    const ankiUrlInput = Array.from(container.querySelectorAll('input'))
      .find(input => input.value === defaultSettings.ankiUrl);
    const valueSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set;
    act(() => {
      valueSetter?.call(ankiUrlInput, 'http://localhost:9999');
      ankiUrlInput?.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(container.textContent).not.toContain('AnkiConnect v6');

    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('shows unsaved AI test feedback next to the test action', async () => {
    const safeSettings = withoutSecret(defaultSettings);
    const sendMessage = vi.fn().mockResolvedValue({
      ok: true,
      data: safeSettings
    });
    vi.stubGlobal('chrome', {
      runtime: { sendMessage },
      permissions: { request: vi.fn().mockResolvedValue(true) }
    });
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<OptionsApp />);
      await Promise.resolve();
    });
    const testButton = Array.from(container.querySelectorAll('button'))
      .find(button => button.textContent?.includes('测试 DeepSeek 连接'));
    const aiSection = testButton?.closest('.settings-card');
    const apiKeyInput = aiSection?.querySelector<HTMLInputElement>('input[type="password"]');
    const valueSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set;

    act(() => {
      valueSetter?.call(apiKeyInput, 'unsaved-key');
      apiKeyInput?.dispatchEvent(new Event('input', { bubbles: true }));
      testButton?.click();
    });

    expect(aiSection?.querySelector('[role="status"]')?.textContent)
      .toBe('请先保存 AI 模型设置，再测试连接。');
    expect(sendMessage).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });
});
