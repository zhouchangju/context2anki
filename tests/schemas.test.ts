import { describe, expect, it } from 'vitest';
import { cardDraftSchema, selectionSnapshotSchema } from '../src/domain/schemas';

describe('runtime message payloads', () => {
  it('rejects malformed or oversized selection snapshots', () => {
    expect(selectionSnapshotSchema.safeParse({
      requestId: 'request-1',
      text: 'context',
      context: 'Read this in context.',
      pageTitle: 'Example',
      pageUrl: 'https://example.com',
      isWord: true,
      contextSelectionStart: 13,
      contextSelectionEnd: 20
    }).success).toBe(true);
    expect(selectionSnapshotSchema.safeParse({
      requestId: 'request-1',
      text: '',
      context: 'Context',
      pageTitle: '',
      pageUrl: '',
      isWord: true
    }).success).toBe(false);
    expect(selectionSnapshotSchema.safeParse({
      requestId: 'request-1',
      text: 'context',
      context: 'Context',
      pageTitle: '',
      pageUrl: '',
      isWord: 'yes'
    }).success).toBe(false);
  });

  it('rejects invalid context selection offsets', () => {
    const selection = {
      requestId: 'request-1',
      text: 'context',
      context: 'Read this in context.',
      pageTitle: 'Example',
      pageUrl: 'https://example.com',
      isWord: true
    };

    expect(selectionSnapshotSchema.safeParse({
      ...selection,
      contextSelectionStart: -1,
      contextSelectionEnd: 6
    }).success).toBe(false);
  });

  it('accepts supported card sources and rejects unknown dictionary identifiers', () => {
    const baseDraft = {
      text: 'context',
      meaning: '上下文',
      notes: [],
      context: 'Read this in context.',
      pageTitle: 'Example',
      pageUrl: 'https://example.com'
    };
    expect(cardDraftSchema.safeParse({
      ...baseDraft,
      source: 'dictionary',
      dictionaryId: 'youdao'
    }).success).toBe(true);
    expect(cardDraftSchema.safeParse({
      ...baseDraft,
      source: 'ai',
      dictionaryId: 'unknown'
    }).success).toBe(false);
  });

  it('accepts only the supported rich-text marks', () => {
    const baseDraft = {
      source: 'ai',
      text: 'context',
      meaning: '上下文',
      notes: [],
      context: 'Read this in context.',
      pageTitle: 'Example',
      pageUrl: 'https://example.com'
    };

    expect(cardDraftSchema.safeParse({
      ...baseDraft,
      formattedMeaning: [{ text: '上下文', bold: true, color: 'red', size: 'large' }]
    }).success).toBe(true);
    expect(cardDraftSchema.safeParse({
      ...baseDraft,
      formattedMeaning: [{ text: '上下文', color: 'url(javascript:alert(1))' }]
    }).success).toBe(false);
  });
});
