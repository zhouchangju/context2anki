import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CardDraft, LookupResult, PublicErrorCode, SelectionSnapshot } from '../../domain/types';
import { captureSelection } from './context';

type View =
  | { kind: 'hidden' }
  | { kind: 'action'; selection: SelectionSnapshot; rect: DOMRect; actionRect: DOMRect }
  | { kind: 'panel'; selection: SelectionSnapshot; rect: DOMRect; result?: LookupResult; meaning: string; notes: string; initialLoading: boolean };

type PendingAction = 'ai' | 'anki' | 'audio' | null;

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

function actionPosition(rect: DOMRect): React.CSSProperties {
  const size = 36;
  const gap = 6;
  const left = rect.right + gap + size <= window.innerWidth - 8
    ? rect.right + gap
    : Math.max(8, rect.left - gap - size);
  const top = Math.min(Math.max(8, rect.bottom - size), Math.max(8, window.innerHeight - size - 8));
  return { left, top };
}

async function request<T>(message: unknown): Promise<T> {
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) {
    const error = response?.error as { code?: PublicErrorCode; message?: string } | undefined;
    throw new Error(error?.message ?? '请求失败。');
  }
  return response.data as T;
}

function inlineError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

function AnalyzeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m4.5 19.5 10-10 2 2-10 10H4.5v-2Z" />
      <path d="m14.5 5.5 1-2 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z" />
      <path d="m19 12 .65-1.35L21 10l-1.35-.65L19 8l-.65 1.35L17 10l1.35.65L19 12Z" />
    </svg>
  );
}

function AutoSizeTextarea({
  value,
  onChange,
  placeholder
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    ref.current.style.height = '0px';
    ref.current.style.height = `${ref.current.scrollHeight}px`;
  }, [value]);
  return <textarea ref={ref} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} rows={1} />;
}

export function ContentApp() {
  const [view, setView] = useState<View>({ kind: 'hidden' });
  const [pending, setPending] = useState<PendingAction>(null);
  const [notice, setNotice] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const audioContext = useRef<AudioContext | null>(null);
  const isUiPointer = useRef(false);

  const reset = () => {
    setPending(null);
    setNotice('');
    setView({ kind: 'hidden' });
  };

  const showResult = (selection: SelectionSnapshot, rect: DOMRect, result: LookupResult) => {
    setShowNotes(result.notes.length > 0);
    setView({ kind: 'panel', selection, rect, result, meaning: result.meaning, notes: result.notes.join('\n'), initialLoading: false });
  };

  const analyze = async (selection: SelectionSnapshot, rect: DOMRect) => {
    setPending('ai');
    setNotice('');
    try {
      showResult(selection, rect, await request<LookupResult>({ type: 'ANALYZE_SELECTION', selection }));
    } catch (error) {
      setNotice(inlineError(error, 'AI 解析失败，请重试。'));
    } finally {
      setPending(null);
    }
  };

  const lookupWord = async (selection: SelectionSnapshot, rect: DOMRect) => {
    setView({ kind: 'panel', selection, rect, meaning: '', notes: '', initialLoading: true });
    setNotice('');
    try {
      showResult(selection, rect, await request<LookupResult>({ type: 'LOOKUP_WORD', selection }));
    } catch (error) {
      setView({ kind: 'panel', selection, rect, meaning: '', notes: '', initialLoading: false });
      setNotice(inlineError(error, '词典查询失败，可改用 AI 解析。'));
    }
  };

  useEffect(() => {
    let timer: number | undefined;
    const ownUi = (event: Event) => event.composedPath().some(node =>
      node instanceof HTMLElement && node.id.includes('context2anki-root')
    );
    const onPointerUp = (event: PointerEvent) => {
      if (isUiPointer.current || ownUi(event)) {
        isUiPointer.current = false;
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!window.getSelection()?.toString()) return;
        const captured = captureSelection();
        if (!captured) return;
        setPending(null);
        setNotice('');
        if (captured.snapshot.isWord) void lookupWord(captured.snapshot, captured.rect);
        else setView({ kind: 'action', selection: captured.snapshot, rect: captured.rect, actionRect: captured.actionRect });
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

  const style = useMemo(() => {
    if (view.kind === 'hidden') return undefined;
    return view.kind === 'action' ? actionPosition(view.actionRect) : panelPosition(view.rect);
  }, [view]);
  if (view.kind === 'hidden') return null;

  if (view.kind === 'action') {
    return (
      <div className="c2a-toolbar c2a-enter" style={style} onPointerDownCapture={() => { isUiPointer.current = true; }}>
        <button className="c2a-analyze-trigger" aria-label="使用 AI 解析" title="使用 AI 解析" disabled={pending !== null} onClick={() => void analyze(view.selection, view.rect)}>
          {pending === 'ai' ? <span className="c2a-spinner" /> : <AnalyzeIcon />}
        </button>
        {notice && <span className="c2a-inline-error">{notice}</span>}
      </div>
    );
  }

  const { selection, result } = view;
  const updatePanel = (patch: Partial<Extract<View, { kind: 'panel' }>>) => {
    setView(current => current.kind === 'panel' ? { ...current, ...patch } : current);
  };
  const add = async () => {
    if (!result) return;
    setPending('anki');
    setNotice('');
    const draft: CardDraft = {
      ...result,
      meaning: view.meaning,
      notes: view.notes.split('\n').map(note => note.trim()).filter(Boolean),
      context: selection.context,
      pageTitle: selection.pageTitle,
      pageUrl: selection.pageUrl
    };
    try {
      const response = await request<{ status: 'added' | 'duplicate' }>({ type: 'ADD_TO_ANKI', draft });
      setNotice(response.status === 'duplicate' ? '该内容已收录到 Anki。' : '已加入 Anki。');
    } catch (error) {
      setNotice(inlineError(error, '写入 Anki 失败。'));
    } finally {
      setPending(null);
    }
  };
  const playAudio = async () => {
    if (!result?.audioUrl) return;
    setPending('audio');
    setNotice('');
    try {
      // Create/resume synchronously from the click so Chrome treats playback as user initiated.
      audioContext.current ??= new AudioContext();
      await audioContext.current.resume();
      const { base64 } = await request<{ base64: string }>({ type: 'GET_AUDIO', audioUrl: result.audioUrl });
      const buffer = await audioContext.current.decodeAudioData(base64ToBuffer(base64));
      const source = audioContext.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.current.destination);
      source.onended = () => setPending(current => current === 'audio' ? null : current);
      source.start();
    } catch (error) {
      setNotice(inlineError(error, '美音播放失败，请重试。'));
      setPending(null);
    }
  };

  return (
    <div className="c2a-panel c2a-enter" style={style} onPointerDownCapture={() => { isUiPointer.current = true; }}>
      <button className="c2a-close" aria-label="关闭" onClick={reset}>×</button>
      {view.initialLoading && <div className="c2a-initial-loading"><span className="c2a-spinner" />正在查询词典…</div>}
      {!view.initialLoading && !result && <div className="c2a-empty"><p>{notice || '没有可显示的词典结果。'}</p><button disabled={pending !== null} onClick={() => void analyze(selection, view.rect)}>{pending === 'ai' ? 'AI 解析中…' : '使用 AI 解析'}</button></div>}
      {result && <>
        {selection.isWord ? <div className="c2a-topline">
          <div className="c2a-headword">{result.text}</div>
          {result.audioUrl && <button className="c2a-top-button" aria-label="播放美音" title="播放美音" disabled={pending === 'audio'} onClick={() => void playAudio()}>{pending === 'audio' ? <span className="c2a-spinner" /> : '▶'}</button>}
          <button className="c2a-top-button" disabled={pending !== null} onClick={() => void add()}>{pending === 'anki' ? <span className="c2a-spinner" /> : 'Anki'}</button>
          {result.source === 'dictionary' && <button className="c2a-top-button" disabled={pending !== null} onClick={() => void analyze(selection, view.rect)}>{pending === 'ai' ? <span className="c2a-spinner" /> : 'AI'}</button>}
        </div> : <div className="c2a-sentence-header">
          <span>含义</span>
          <div className="c2a-header-actions">
            <button className="c2a-top-button" disabled={pending !== null} onClick={() => void add()}>{pending === 'anki' ? <span className="c2a-spinner" /> : 'Anki'}</button>
            {result.source === 'dictionary' && <button className="c2a-top-button" disabled={pending !== null} onClick={() => void analyze(selection, view.rect)}>{pending === 'ai' ? <span className="c2a-spinner" /> : 'AI'}</button>}
          </div>
        </div>}
        {selection.isWord && result.pronunciation && <div className="c2a-pronunciation">/{result.pronunciation}/</div>}
        <label className={`c2a-field ${selection.isWord ? '' : 'c2a-sentence-meaning'}`}>{selection.isWord && '含义'}<AutoSizeTextarea value={view.meaning} onChange={meaning => updatePanel({ meaning })} /></label>
        {showNotes ? <label className="c2a-field">学习提示<AutoSizeTextarea value={view.notes} onChange={notes => updatePanel({ notes })} placeholder="可选" /></label> : <button className="c2a-add-notes" onClick={() => setShowNotes(true)}>＋ 学习提示</button>}
        {selection.context !== selection.text && <p className="c2a-context">{selection.context}</p>}
        {notice && <p className="c2a-notice" role="status">{notice}</p>}
      </>}
    </div>
  );
}
