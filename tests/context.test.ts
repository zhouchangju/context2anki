/** @vitest-environment jsdom */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureSelection } from '../src/entrypoints/content/context';

function selectRange(startNode: Text, start: number, endNode: Text, end: number): void {
  const range = document.createRange();
  range.setStart(startNode, start);
  range.setEnd(endNode, end);
  Object.defineProperty(range, 'getBoundingClientRect', {
    value: () => new DOMRect(20, 20, 100, 20)
  });
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

function selectText(node: Text, start: number, end: number): void {
  selectRange(node, start, node, end);
}

describe('selection context', () => {
  afterEach(() => {
    window.getSelection()?.removeAllRanges();
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it('preserves word boundaries between adjacent uni-app text components', () => {
    document.body.innerHTML = '<uni-view><uni-text>Instructions</uni-text><uni-text>.</uni-text>' +
      '<uni-text>Unlike</uni-text><uni-text>literature</uni-text><uni-text>or</uni-text><uni-text>visual</uni-text><uni-text>arts</uni-text><uni-text>,</uni-text>' +
      '<uni-text>theater</uni-text><uni-text>engages</uni-text><uni-text>audiences</uni-text><uni-text>through</uni-text><uni-text>live</uni-text><uni-text id="target">performances</uni-text><uni-text>,</uni-text>' +
      '<uni-text>creating</uni-text><uni-text>an</uni-text><uni-text>immediate</uni-text><uni-text>connection</uni-text><uni-text>.</uni-text>' +
      '</uni-view>';
    const target = document.querySelector('#target')?.firstChild;
    expect(target).toBeInstanceOf(Text);
    selectText(target as Text, 0, 'performances'.length);

    const captured = captureSelection({ x: 120, y: 40 });

    expect(captured?.snapshot.context).toBe(
      'Unlike literature or visual arts, theater engages audiences through live performances, creating an immediate connection.'
    );
  });

  it('does not split a word across ordinary formatting elements', () => {
    document.body.innerHTML = '<p><span id="start">perfor</span><strong id="end">mances</strong> matter.</p>';
    const start = document.querySelector('#start')?.firstChild;
    const end = document.querySelector('#end')?.firstChild;
    expect(start).toBeInstanceOf(Text);
    expect(end).toBeInstanceOf(Text);
    selectRange(start as Text, 0, end as Text, 'mances'.length);

    const captured = captureSelection({ x: 120, y: 40 });

    expect(captured?.snapshot.text).toBe('performances');
    expect(captured?.snapshot.context).toBe('performances matter.');
  });

  it('records the exact selected occurrence in repeated context text', () => {
    document.body.innerHTML = '<p>word and word and word.</p>';
    const text = document.querySelector('p')?.firstChild;
    expect(text).toBeInstanceOf(Text);
    selectText(text as Text, 9, 13);

    const captured = captureSelection({ x: 120, y: 40 });

    expect(captured?.snapshot.context).toBe('word and word and word.');
    expect(captured?.snapshot.contextSelectionStart).toBe(9);
    expect(captured?.snapshot.contextSelectionEnd).toBe(13);
  });

  it('keeps offsets aligned when selection normalization removes quotes', () => {
    document.body.innerHTML = '<p>Read “word” here.</p>';
    const text = document.querySelector('p')?.firstChild;
    expect(text).toBeInstanceOf(Text);
    selectText(text as Text, 5, 11);

    const captured = captureSelection({ x: 120, y: 40 });

    expect(captured?.snapshot.text).toBe('word');
    expect(captured?.snapshot.context).toBe('Read “word” here.');
    expect(captured?.snapshot.context.slice(
      captured.snapshot.contextSelectionStart,
      captured.snapshot.contextSelectionEnd
    )).toBe('word');
  });

  it('uses actual offsets when a selection crosses sentence segments', () => {
    document.body.innerHTML = '<p>repeat first. repeat second.</p>';
    const text = document.querySelector('p')?.firstChild;
    expect(text).toBeInstanceOf(Text);
    selectText(text as Text, 6, 20);

    const captured = captureSelection({ x: 120, y: 40 });

    expect(captured?.snapshot.context.slice(
      captured.snapshot.contextSelectionStart,
      captured.snapshot.contextSelectionEnd
    )).toBe('first. repeat');
  });
});
