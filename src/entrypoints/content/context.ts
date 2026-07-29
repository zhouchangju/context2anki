import { normalizeSelectedText } from '../../domain/text';
import type { SelectionSnapshot } from '../../domain/types';

const ignoredTags = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);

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

function containerText(container: Element): string {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ignoredTags.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const parts: string[] = [];
  while (walker.nextNode()) parts.push(walker.currentNode.textContent ?? '');
  return parts.join('');
}

function sentenceFor(text: string, offset: number, selected: string): string {
  if (!text) return selected;
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
  for (const segment of segmenter.segment(text)) {
    if (offset >= segment.index && offset <= segment.index + segment.segment.length) {
      return normalizeSelectedText(segment.segment);
    }
  }
  const index = text.indexOf(selected);
  const center = index >= 0 ? index : offset;
  return normalizeSelectedText(text.slice(Math.max(0, center - 240), Math.min(text.length, center + selected.length + 240)));
}

export interface CapturedSelection {
  snapshot: SelectionSnapshot;
  rect: DOMRect;
  actionRect: DOMRect;
}

function selectionEndRect(selection: Selection, range: Range, fallback: DOMRect): DOMRect {
  const fragments = Array.from(range.getClientRects());
  if (fragments.length === 0) return fallback;
  // `focus` is where the user's pointer ended after dragging, including backward selections.
  const focusAtRangeEnd = selection.focusNode === range.endContainer && selection.focusOffset === range.endOffset;
  return focusAtRangeEnd ? fragments.at(-1) ?? fallback : fragments[0] ?? fallback;
}

export function captureSelection(): CapturedSelection | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (isEditable(range.commonAncestorContainer)) return null;
  const text = normalizeSelectedText(selection.toString());
  if (!text || text.length > 1500) return null;
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  const container = blockContainer(range);
  const context = sentenceFor(containerText(container), selectionOffset(range, container), text);
  return {
    snapshot: {
      requestId: crypto.randomUUID(),
      text,
      context: context || text,
      pageTitle: document.title,
      pageUrl: location.href,
      isWord: /^[A-Za-z]+(?:['’][A-Za-z]+|-[A-Za-z]+)*$/.test(text)
    },
    rect,
    actionRect: selectionEndRect(selection, range, rect)
  };
}
