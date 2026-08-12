import { isEnglishWord, normalizeSelectedText } from '../../domain/text';
import type { SelectionSnapshot } from '../../domain/types';

const ignoredTags = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
const maximumContextLength = 20_000;

function isEditable(node: Node | null): boolean {
  const element = node instanceof Element ? node : node?.parentElement;
  return Boolean(element?.closest('input, textarea, [contenteditable="true"], [contenteditable="plaintext-only"]'));
}

function blockContainer(range: Range): Element {
  const start = range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement;
  return start?.closest('p, li, blockquote, td, th, figcaption, article, section') ?? document.body;
}

function selectionOffset(range: Range, container: Element): number {
  const before = range.cloneRange();
  before.selectNodeContents(container);
  try {
    before.setEnd(range.startContainer, range.startOffset);
    return before.toString().length;
  } catch {
    return 0;
  }
}

function shouldSeparateUniText(previous: Text, current: Text): boolean {
  const previousComponent = previous.parentElement?.closest('uni-text');
  const currentComponent = current.parentElement?.closest('uni-text');
  if (!previousComponent || !currentComponent || previousComponent === currentComponent) return false;
  const previousText = previous.textContent ?? '';
  const currentText = current.textContent ?? '';
  if (!previousText || !currentText || /\s$/.test(previousText) || /^\s/.test(currentText)) return false;
  if (/^[,.;:!?%)\]}’”]/.test(currentText)) return false;
  return !/[([{“‘'/-]$/.test(previousText);
}

function containerText(container: Element, range: Range): { text: string; start: number; end: number } {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ignoredTags.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let text = '';
  let start: number | undefined;
  let end: number | undefined;
  let previous: Text | undefined;
  while (walker.nextNode()) {
    const current = walker.currentNode as Text;
    if (previous && shouldSeparateUniText(previous, current)) text += ' ';
    if (current === range.startContainer) start = text.length + range.startOffset;
    if (current === range.endContainer) end = text.length + range.endOffset;
    text += current.textContent ?? '';
    previous = current;
  }
  const fallbackStart = selectionOffset(range, container);
  return {
    text,
    start: start ?? fallbackStart,
    end: end ?? fallbackStart + range.toString().length
  };
}

interface ContextSlice {
  text: string;
  selectionStart?: number;
  selectionEnd?: number;
}

function normalizeContextSlice(text: string, start: number, end: number): ContextSlice {
  const startMarker = '\uE000';
  const endMarker = '\uE001';
  const rawSelection = text.slice(start, end);
  const leadingTrim = rawSelection.match(/^[\s“”"'‘’]+/)?.[0].length ?? 0;
  const trailingTrim = rawSelection.match(/[\s“”"'‘’]+$/)?.[0].length ?? 0;
  const normalizedStart = start + leadingTrim;
  const normalizedEnd = Math.max(normalizedStart, end - trailingTrim);
  const marked = normalizeSelectedText(
    `${text.slice(0, normalizedStart)}${startMarker}${text.slice(normalizedStart, normalizedEnd)}${endMarker}${text.slice(normalizedEnd)}`
  );
  const selectionStart = marked.indexOf(startMarker);
  const selectionEndWithMarker = marked.indexOf(endMarker);
  if (selectionStart < 0 || selectionEndWithMarker < selectionStart) {
    return { text: normalizeSelectedText(text) };
  }
  return {
    text: marked.replace(startMarker, '').replace(endMarker, ''),
    selectionStart,
    selectionEnd: selectionEndWithMarker - 1
  };
}

function sentenceFor(text: string, start: number, end: number, selected: string): ContextSlice {
  if (!text) return { text: selected, selectionStart: 0, selectionEnd: selected.length };
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
  for (const segment of segmenter.segment(text)) {
    if (start >= segment.index && end <= segment.index + segment.segment.length) {
      const sentence = normalizeContextSlice(
        segment.segment,
        start - segment.index,
        end - segment.index
      );
      if (sentence.text.length <= maximumContextLength) return sentence;
      const center = sentence.selectionStart === undefined
        ? 0
        : sentence.selectionStart + selected.length / 2;
      const sliceStart = Math.min(
        Math.max(0, Math.floor(center - maximumContextLength / 2)),
        sentence.text.length - maximumContextLength
      );
      const sliced = sentence.text.slice(sliceStart, sliceStart + maximumContextLength).trim();
      const trimStart = sentence.text.slice(sliceStart, sliceStart + maximumContextLength).indexOf(sliced);
      const adjustedStart = sentence.selectionStart === undefined ? undefined : sentence.selectionStart - sliceStart - trimStart;
      const adjustedEnd = sentence.selectionEnd === undefined ? undefined : sentence.selectionEnd - sliceStart - trimStart;
      return adjustedStart !== undefined && adjustedEnd !== undefined && adjustedStart >= 0 && adjustedEnd <= sliced.length
        ? { text: sliced, selectionStart: adjustedStart, selectionEnd: adjustedEnd }
        : { text: sliced };
    }
  }
  const sliceStart = Math.max(0, start - 240);
  const sliceEnd = Math.min(text.length, end + 240);
  return normalizeContextSlice(
    text.slice(sliceStart, sliceEnd),
    start - sliceStart,
    end - sliceStart
  );
}

export interface CapturedSelection {
  snapshot: SelectionSnapshot;
  rect: DOMRect;
  actionPoint: { x: number; y: number };
}

function selectionEndPoint(selection: Selection, range: Range, fallback: DOMRect): { x: number; y: number } {
  const fragments = Array.from(range.getClientRects());
  if (fragments.length === 0) return { x: fallback.right, y: fallback.bottom };
  // `focus` is where the user's pointer ended after dragging, including backward selections.
  const focusAtRangeEnd = selection.focusNode === range.endContainer && selection.focusOffset === range.endOffset;
  const fragment = focusAtRangeEnd ? fragments.at(-1) ?? fallback : fragments[0] ?? fallback;
  return { x: focusAtRangeEnd ? fragment.right : fragment.left, y: fragment.bottom };
}

export function captureSelection(actionPoint?: { x: number; y: number }): CapturedSelection | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (isEditable(range.commonAncestorContainer)) return null;
  const text = normalizeSelectedText(selection.toString());
  if (!text || text.length > 1500) return null;
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  const container = blockContainer(range);
  const containerContext = containerText(container, range);
  const context = sentenceFor(containerContext.text, containerContext.start, containerContext.end, text);
  return {
    snapshot: {
      requestId: crypto.randomUUID(),
      text,
      context: context.text || text,
      pageTitle: document.title.slice(0, 1000),
      pageUrl: location.href.slice(0, 20_000),
      isWord: isEnglishWord(text),
      contextSelectionStart: context.selectionStart,
      contextSelectionEnd: context.selectionEnd
    },
    rect,
    actionPoint: actionPoint && Number.isFinite(actionPoint.x) && Number.isFinite(actionPoint.y)
      ? actionPoint
      : selectionEndPoint(selection, range, rect)
  };
}
