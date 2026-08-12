import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  CardDraft,
  ContentControlMessage,
  LookupResult,
  PageCaptureState,
  PublicErrorCode,
  RichTextColor,
  RichTextRun,
  SelectionSnapshot
} from '../../domain/types';
import { captureSelection } from './context';
import { actionPosition } from './position';

type View =
  | { kind: 'hidden' }
  | { kind: 'action'; selection: SelectionSnapshot; rect: DOMRect; actionPoint: { x: number; y: number } }
  | { kind: 'panel'; selection: SelectionSnapshot; rect: DOMRect; result?: LookupResult; meaning: string; notes: string; formattedMeaning: RichTextRun[]; formattedNotes: RichTextRun[]; initialLoading: boolean };

type PendingAction = 'ai' | 'anki' | 'audio' | null;

class ExtensionContextInvalidatedError extends Error {
  constructor() {
    super('扩展已更新或重新加载，请刷新当前页面后继续使用。');
    this.name = 'ExtensionContextInvalidatedError';
  }
}

function panelPosition(rect: DOMRect): React.CSSProperties {
  const width = 320;
  const left = Math.min(Math.max(10, rect.left), Math.max(10, window.innerWidth - width - 10));
  const margin = 10;
  const maximumHeight = Math.min(410, Math.floor(window.innerHeight * 0.6));
  const spaceAbove = rect.top - margin - 8;
  const spaceBelow = window.innerHeight - rect.bottom - margin - 8;
  const placeAbove = spaceAbove > spaceBelow;
  const availableHeight = placeAbove ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(120, Math.min(maximumHeight, availableHeight));

  if (placeAbove) {
    // Anchor the bottom edge to the selection instead of guessing the card's height.
    return { left, bottom: window.innerHeight - rect.top + 8, maxHeight };
  }
  return { left, top: rect.bottom + 8, maxHeight };
}

async function request<T>(message: unknown): Promise<T> {
  if (!chrome.runtime?.id) throw new ExtensionContextInvalidatedError();
  let response: { ok?: boolean; error?: { code?: PublicErrorCode; message?: string }; data?: unknown };
  try {
    response = await chrome.runtime.sendMessage(message) as typeof response;
  } catch (error) {
    if (error instanceof Error && /extension context invalidated/i.test(error.message)) {
      throw new ExtensionContextInvalidatedError();
    }
    throw error;
  }
  if (!response?.ok) {
    const error = response.error;
    throw new Error(error?.message ?? '请求失败。');
  }
  return response.data as T;
}

function isContextInvalidated(error: unknown): error is ExtensionContextInvalidatedError {
  return error instanceof ExtensionContextInvalidatedError;
}

function inlineError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function isContentControlMessage(value: unknown): value is ContentControlMessage {
  return typeof value === 'object' && value !== null &&
    'type' in value && value.type === 'TOGGLE_PAGE_CAPTURE';
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

function PlusIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>;
}

function CheckIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12 4.5 4.5L19 7" /></svg>;
}

function SpeakerIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 10h4l5-4v12l-5-4H4zM16 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10" /></svg>;
}

function sameMarks(left: RichTextRun, right: RichTextRun): boolean {
  return left.bold === right.bold && left.color === right.color && left.size === right.size;
}

function editorColor(value: string): RichTextColor | undefined {
  const normalized = value.toLowerCase().replaceAll(' ', '');
  if (['#b42318', 'rgb(180,35,24)'].includes(normalized)) return 'red';
  if (['#b54708', 'rgb(181,71,8)'].includes(normalized)) return 'amber';
  if (['#175cd3', 'rgb(23,92,211)'].includes(normalized)) return 'blue';
  return undefined;
}

function readEditorRuns(root: HTMLElement): RichTextRun[] {
  const runs: RichTextRun[] = [];
  const append = (run: RichTextRun) => {
    if (!run.text) return;
    const previous = runs.at(-1);
    if (previous && sameMarks(previous, run)) previous.text += run.text;
    else runs.push(run);
  };
  const walk = (node: Node, marks: Omit<RichTextRun, 'text'>) => {
    if (node.nodeType === Node.TEXT_NODE) {
      append({ text: node.textContent ?? '', ...marks });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === 'BR') {
      append({ text: '\n', ...marks });
      return;
    }
    const nextMarks = { ...marks };
    if (['B', 'STRONG'].includes(node.tagName) || /^(bold|[6-9]00)$/.test(node.style.fontWeight)) {
      nextMarks.bold = true;
    }
    const color = editorColor(node.getAttribute('color') ?? node.style.color);
    if (color) nextMarks.color = color;
    const fontSize = node.getAttribute('size');
    if (fontSize === '2' || node.style.fontSize === 'small') nextMarks.size = 'small';
    if (fontSize === '4' || node.style.fontSize === 'large') nextMarks.size = 'large';
    if (['DIV', 'P', 'LI'].includes(node.tagName) && runs.length > 0 && !runs.at(-1)?.text.endsWith('\n')) {
      append({ text: '\n', ...marks });
    }
    node.childNodes.forEach(child => walk(child, nextMarks));
  };
  root.childNodes.forEach(node => walk(node, {}));
  return runs;
}

function RichTextEditor({
  label,
  value,
  onChange,
  placeholder
}: {
  label: string;
  value: string;
  onChange: (value: string, runs: RichTextRun[]) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const savedRange = useRef<Range | null>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const currentText = readEditorRuns(ref.current).map(run => run.text).join('');
    if (currentText !== value) ref.current.textContent = value;
  }, [value]);
  const rememberSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !ref.current) return;
    const range = selection.getRangeAt(0);
    if (ref.current.contains(range.commonAncestorContainer)) savedRange.current = range.cloneRange();
  };
  const emitChange = () => {
    if (!ref.current) return;
    const runs = readEditorRuns(ref.current);
    onChange(runs.map(run => run.text).join(''), runs);
  };
  const format = (command: string, commandValue?: string) => {
    ref.current?.focus();
    const selection = window.getSelection();
    if (selection && savedRange.current) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
    document.execCommand(command, false, commandValue);
    rememberSelection();
    emitChange();
  };
  const toolbarButton = (ariaLabel: string, text: string, command: string, commandValue?: string, className = '') => (
    <button
      type="button"
      className={`c2a-format-button ${className}`}
      aria-label={ariaLabel}
      title={ariaLabel}
      onMouseDown={event => event.preventDefault()}
      onClick={() => format(command, commandValue)}
    >{text}</button>
  );
  return <div className="c2a-editor-shell">
    <div className="c2a-format-toolbar" role="toolbar" aria-label={`${label}格式工具栏`}>
      {toolbarButton('加粗', 'B', 'bold', undefined, 'is-bold')}
      {toolbarButton('缩小字号', 'A−', 'fontSize', '2')}
      {toolbarButton('放大字号', 'A+', 'fontSize', '4')}
      {toolbarButton('红色文字', '●', 'foreColor', '#b42318', 'is-red')}
      {toolbarButton('橙色文字', '●', 'foreColor', '#b54708', 'is-amber')}
      {toolbarButton('蓝色文字', '●', 'foreColor', '#175cd3', 'is-blue')}
      {toolbarButton('清除格式', '清除', 'removeFormat')}
    </div>
    <div
      ref={ref}
      className="c2a-rich-editor"
      contentEditable
      role="textbox"
      aria-label={`${label}编辑器`}
      aria-multiline="true"
      data-placeholder={placeholder}
      suppressContentEditableWarning
      onInput={emitChange}
      onMouseUp={rememberSelection}
      onKeyUp={rememberSelection}
    />
  </div>;
}

export function ContentApp({ initialPageCaptureEnabled = false }: { initialPageCaptureEnabled?: boolean }) {
  const [view, setView] = useState<View>({ kind: 'hidden' });
  const [pending, setPending] = useState<PendingAction>(null);
  const [notice, setNotice] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [ankiSaved, setAnkiSaved] = useState(false);
  const [needsPageRefresh, setNeedsPageRefresh] = useState(false);
  const [pageCaptureNotice, setPageCaptureNotice] = useState(
    initialPageCaptureEnabled ? '本页划词已开启' : ''
  );
  const audioContext = useRef<AudioContext | null>(null);
  const activeSelectionId = useRef<string | null>(null);
  const isUiPointer = useRef(false);
  const pageCaptureEnabled = useRef(initialPageCaptureEnabled);
  const pageCaptureNoticeTimer = useRef<number | undefined>(undefined);

  const reset = () => {
    activeSelectionId.current = null;
    setPending(null);
    setNotice('');
    setAnkiSaved(false);
    setNeedsPageRefresh(false);
    setView({ kind: 'hidden' });
  };

  const showPageCaptureNotice = (enabled: boolean) => {
    window.clearTimeout(pageCaptureNoticeTimer.current);
    setPageCaptureNotice(enabled ? '本页划词已开启' : '本页划词已关闭');
    pageCaptureNoticeTimer.current = window.setTimeout(() => setPageCaptureNotice(''), 1400);
  };

  const showResult = (selection: SelectionSnapshot, rect: DOMRect, result: LookupResult) => {
    setShowNotes(result.notes.length > 0);
    setView({
      kind: 'panel',
      selection,
      rect,
      result,
      meaning: result.meaning,
      notes: result.notes.join('\n'),
      formattedMeaning: [{ text: result.meaning }],
      formattedNotes: result.notes.length > 0 ? [{ text: result.notes.join('\n') }] : [],
      initialLoading: false
    });
  };

  const showRefreshRequired = (selection: SelectionSnapshot, rect: DOMRect) => {
    setNeedsPageRefresh(true);
    setView({ kind: 'panel', selection, rect, meaning: '', notes: '', formattedMeaning: [], formattedNotes: [], initialLoading: false });
    setNotice(new ExtensionContextInvalidatedError().message);
  };

  const analyze = async (selection: SelectionSnapshot, rect: DOMRect) => {
    const requestId = selection.requestId;
    activeSelectionId.current = requestId;
    setPending('ai');
    setNotice('');
    try {
      const result = await request<LookupResult>({ type: 'ANALYZE_SELECTION', selection });
      if (activeSelectionId.current === requestId) showResult(selection, rect, result);
    } catch (error) {
      if (activeSelectionId.current !== requestId) return;
      if (isContextInvalidated(error)) showRefreshRequired(selection, rect);
      else setNotice(inlineError(error, 'AI 解析失败，请重试。'));
    } finally {
      if (activeSelectionId.current === requestId) setPending(null);
    }
  };

  const lookupWord = async (selection: SelectionSnapshot, rect: DOMRect) => {
    const requestId = selection.requestId;
    activeSelectionId.current = requestId;
    setView({ kind: 'panel', selection, rect, meaning: '', notes: '', formattedMeaning: [], formattedNotes: [], initialLoading: true });
    setNotice('');
    try {
      const result = await request<LookupResult>({ type: 'LOOKUP_WORD', selection });
      if (activeSelectionId.current === requestId) showResult(selection, rect, result);
    } catch (error) {
      if (activeSelectionId.current !== requestId) return;
      if (isContextInvalidated(error)) showRefreshRequired(selection, rect);
      else {
        setView({ kind: 'panel', selection, rect, meaning: '', notes: '', formattedMeaning: [], formattedNotes: [], initialLoading: false });
        setNotice(inlineError(error, '词典查询失败。请检查网络或代理后重试，也可使用 AI 解析。'));
      }
    }
  };

  useEffect(() => {
    let timer: number | undefined;
    const ownUi = (event: Event) => event.composedPath().some(node =>
      node instanceof HTMLElement && node.id.includes('context2anki-root')
    );
    const onPointerUp = (event: PointerEvent) => {
      if (!pageCaptureEnabled.current || event.button !== 0 || isUiPointer.current || ownUi(event)) {
        isUiPointer.current = false;
        return;
      }
      window.clearTimeout(timer);
      const actionPoint = { x: event.clientX, y: event.clientY };
      timer = window.setTimeout(() => {
        if (!pageCaptureEnabled.current || !window.getSelection()?.toString()) return;
        const captured = captureSelection(actionPoint);
        if (!captured) return;
        setPending(null);
        setNotice('');
        setAnkiSaved(false);
        setNeedsPageRefresh(false);
        activeSelectionId.current = captured.snapshot.requestId;
        if (captured.snapshot.isWord) void lookupWord(captured.snapshot, captured.rect);
        else setView({ kind: 'action', selection: captured.snapshot, rect: captured.rect, actionPoint: captured.actionPoint });
      }, 80);
    };
    const onPointerDown = (event: PointerEvent) => {
      // This listener deliberately runs during bubbling: React's pointer-down handler
      // marks clicks inside the Shadow DOM before this outside-click check runs.
      if (isUiPointer.current || ownUi(event)) return;
      reset();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') reset();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  useEffect(() => {
    const runtimeMessage = chrome.runtime?.onMessage;
    if (!runtimeMessage) return;
    const onMessage = (
      message: unknown,
      _sender: chrome.runtime.MessageSender,
      sendResponse: (response?: PageCaptureState) => void
    ) => {
      if (!isContentControlMessage(message)) return;
      pageCaptureEnabled.current = !pageCaptureEnabled.current;
      if (!pageCaptureEnabled.current) reset();
      showPageCaptureNotice(pageCaptureEnabled.current);
      sendResponse({ enabled: pageCaptureEnabled.current });
    };
    runtimeMessage.addListener(onMessage);
    return () => {
      runtimeMessage.removeListener(onMessage);
      window.clearTimeout(pageCaptureNoticeTimer.current);
    };
  }, []);

  const style = useMemo(() => {
    if (view.kind === 'hidden') return undefined;
    return view.kind === 'action' ? actionPosition(view.actionPoint) : panelPosition(view.rect);
  }, [view]);
  if (view.kind === 'hidden' && !pageCaptureNotice) return null;

  const modeNotice = pageCaptureNotice && <div className="c2a-mode-notice c2a-enter" role="status">{pageCaptureNotice}</div>;

  if (view.kind === 'action') {
    return (
      <>
        {modeNotice}
        <div className={`c2a-toolbar c2a-enter${notice ? ' c2a-toolbar-error' : ''}`} style={style} onPointerDownCapture={() => { isUiPointer.current = true; }}>
          <button className="c2a-analyze-trigger" aria-label="使用 AI 解析" title="使用 AI 解析" disabled={pending !== null} onClick={() => void analyze(view.selection, view.rect)}>
            {pending === 'ai' ? <span className="c2a-spinner" /> : <img src={chrome.runtime.getURL('icon/context2anki-trigger-96.png')} alt="" />}
          </button>
          {notice && <span className="c2a-inline-error">{notice}</span>}
        </div>
      </>
    );
  }

  if (view.kind === 'hidden') return modeNotice;

  const { selection, result } = view;
  const updatePanel = (patch: Partial<Extract<View, { kind: 'panel' }>>) => {
    setView(current => current.kind === 'panel' ? { ...current, ...patch } : current);
  };
  const add = async () => {
    if (!result) return;
    const requestId = selection.requestId;
    setPending('anki');
    setNotice('');
    const draft: CardDraft = {
      ...result,
      meaning: view.meaning,
      notes: view.notes.split('\n').map(note => note.trim()).filter(Boolean),
      formattedMeaning: view.formattedMeaning.length > 0 ? view.formattedMeaning : undefined,
      formattedNotes: view.formattedNotes.length > 0 ? view.formattedNotes : undefined,
      context: selection.context,
      contextSelectionStart: selection.contextSelectionStart,
      contextSelectionEnd: selection.contextSelectionEnd,
      pageTitle: selection.pageTitle,
      pageUrl: selection.pageUrl
    };
    try {
      const response = await request<{ status: 'added' | 'duplicate' }>({ type: 'ADD_TO_ANKI', draft });
      if (activeSelectionId.current !== requestId) return;
      setNotice(response.status === 'duplicate' ? '该内容已收录到 Anki。' : '已加入 Anki。');
      setAnkiSaved(true);
    } catch (error) {
      if (activeSelectionId.current === requestId) {
        setNotice(inlineError(error, '写入 Anki 失败。'));
      }
    } finally {
      if (activeSelectionId.current === requestId) setPending(null);
    }
  };
  const playAudio = async () => {
    if (!result) return;
    const requestId = selection.requestId;
    setPending('audio');
    setNotice('');
    try {
      // Create/resume synchronously from the click so Chrome treats playback as user initiated.
      audioContext.current ??= new AudioContext();
      await audioContext.current.resume();
      const { base64 } = await request<{ base64: string }>({
        type: 'GET_AUDIO',
        audioUrl: result.audioUrl,
        text: result.text
      });
      const buffer = await audioContext.current.decodeAudioData(base64ToBuffer(base64));
      const source = audioContext.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.current.destination);
      source.onended = () => {
        if (activeSelectionId.current === requestId) {
          setPending(current => current === 'audio' ? null : current);
        }
      };
      source.start();
    } catch (error) {
      if (activeSelectionId.current === requestId) {
        setNotice(inlineError(error, '发音播放失败，请重试。'));
        setPending(null);
      }
    }
  };

  return (
    <div className="c2a-panel c2a-enter" style={style} onPointerDownCapture={() => { isUiPointer.current = true; }}>
      {view.initialLoading && <div className="c2a-initial-loading"><span className="c2a-spinner" />正在查询词典…</div>}
      {!view.initialLoading && !result && <div className="c2a-empty"><p>{notice || '没有可显示的词典结果。'}</p>{needsPageRefresh ? <button onClick={() => location.reload()}>刷新当前页面</button> : <button disabled={pending !== null} onClick={() => void analyze(selection, view.rect)}>{pending === 'ai' ? 'AI 解析中…' : '使用 AI 解析'}</button>}</div>}
      {result && <>
        {selection.isWord ? <div className="c2a-topline">
          <div className="c2a-headword">{result.text}</div>
          <button className="c2a-top-button c2a-audio-button" aria-label="播放发音" title="播放发音" disabled={pending === 'audio'} onClick={() => void playAudio()}>{pending === 'audio' ? <span className="c2a-spinner" /> : <SpeakerIcon />}</button>
          <button className={`c2a-top-button c2a-anki-button ${ankiSaved ? 'is-saved' : ''}`} aria-label={ankiSaved ? '已加入 Anki' : '加入 Anki'} title={ankiSaved ? '已加入 Anki' : '加入 Anki'} disabled={pending !== null || ankiSaved} onClick={() => void add()}>{pending === 'anki' ? <span className="c2a-spinner" /> : ankiSaved ? <CheckIcon /> : <PlusIcon />}</button>
          {result.source === 'dictionary' && <button className="c2a-top-button" disabled={pending !== null} onClick={() => void analyze(selection, view.rect)}>{pending === 'ai' ? <span className="c2a-spinner" /> : 'AI'}</button>}
        </div> : <div className="c2a-sentence-header">
          <span>原文</span>
          <div className="c2a-header-actions">
            <button className={`c2a-top-button c2a-anki-button ${ankiSaved ? 'is-saved' : ''}`} aria-label={ankiSaved ? '已加入 Anki' : '加入 Anki'} title={ankiSaved ? '已加入 Anki' : '加入 Anki'} disabled={pending !== null || ankiSaved} onClick={() => void add()}>{pending === 'anki' ? <span className="c2a-spinner" /> : ankiSaved ? <CheckIcon /> : <PlusIcon />}</button>
            {result.source === 'dictionary' && <button className="c2a-top-button" disabled={pending !== null} onClick={() => void analyze(selection, view.rect)}>{pending === 'ai' ? <span className="c2a-spinner" /> : 'AI'}</button>}
          </div>
        </div>}
        {!selection.isWord && <p className="c2a-target-text" aria-label="选中的原文">{selection.text}</p>}
        {selection.isWord && result.pronunciation && <div className="c2a-pronunciation">/{result.pronunciation}/</div>}
        <div className={`c2a-field ${selection.isWord ? '' : 'c2a-sentence-meaning'}`}><span>含义</span><RichTextEditor label="含义" value={view.meaning} onChange={(meaning, formattedMeaning) => updatePanel({ meaning, formattedMeaning })} /></div>
        {showNotes ? <div className="c2a-field"><span>学习提示</span><RichTextEditor label="学习提示" value={view.notes} onChange={(notes, formattedNotes) => updatePanel({ notes, formattedNotes })} placeholder="可选" /></div> : <button className="c2a-add-notes" onClick={() => setShowNotes(true)}>＋ 学习提示</button>}
        {selection.context !== selection.text && <p className="c2a-context">{selection.context}</p>}
        {notice && <p className="c2a-notice" role="status">{notice}</p>}
      </>}
    </div>
  );
}
