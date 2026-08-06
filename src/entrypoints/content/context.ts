import { normalizeSelectedText } from '../../domain/text';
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

function containerText(container: Element, range: Range): { text: string; offset: number } {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ignoredTags.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let text = '';
  let offset: number | undefined;
  let previous: Text | undefined;
  while (walker.nextNode()) {
    const current = walker.currentNode as Text;
    if (previous && shouldSeparateUniText(previous, current)) text += ' ';
    if (current === range.startContainer) offset = text.length + range.startOffset;
    text += current.textContent ?? '';
    previous = current;
  }
  return { text, offset: offset ?? selectionOffset(range, container) };
}

function sentenceFor(text: string, offset: number, selected: string): string {
  if (!text) return selected;
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
  for (const segment of segmenter.segment(text)) {
    if (offset >= segment.index && offset <= segment.index + segment.segment.length) {
      const sentence = normalizeSelectedText(segment.segment);
      if (sentence.length <= maximumContextLength) return sentence;
      const selectedIndex = sentence.indexOf(selected);
      const center = selectedIndex >= 0 ? selectedIndex + selected.length / 2 : 0;
      const start = Math.min(
        Math.max(0, Math.floor(center - maximumContextLength / 2)),
        sentence.length - maximumContextLength
      );
      return sentence.slice(start, start + maximumContextLength).trim();
    }
  }
  const index = text.indexOf(selected);
  const center = index >= 0 ? index : offset;
  return normalizeSelectedText(text.slice(Math.max(0, center - 240), Math.min(text.length, center + selected.length + 240)));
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
  const context = sentenceFor(containerContext.text, containerContext.offset, text);
  return {
    snapshot: {
      requestId: crypto.randomUUID(),
      text,
      context: context || text,
      pageTitle: document.title.slice(0, 1000),
      pageUrl: location.href.slice(0, 20_000),
      isWord: /^[A-Za-z]+(?:['’][A-Za-z]+|-[A-Za-z]+)*$/.test(text)
    },
    rect,
    actionPoint: actionPoint && Number.isFinite(actionPoint.x) && Number.isFinite(actionPoint.y)
      ? actionPoint
      : selectionEndPoint(selection, range, rect)
  };
}
