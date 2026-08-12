import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  inferAnkiFieldMap,
  isAllowedAnkiUrl,
  validateAnkiFieldMap
} from '../src/domain/anki';
import type {
  AnkiFieldMapping,
  CardDraft,
  Settings
} from '../src/domain/types';
import {
  addToAnki,
  getAnkiMetadata,
  setupAnki
} from '../src/services/anki';

const basicMapping: AnkiFieldMapping = {
  text: 'Front',
  pronunciation: '',
  audio: '',
  meaning: 'Back',
  notes: '',
  context: '',
  sourceTitle: '',
  sourceUrl: '',
  capturedAt: '',
  uniqueKey: ''
};

const settings: Settings = {
  apiKey: '',
  azureTranslatorKey: '',
  azureTranslatorRegion: 'eastasia',
  azureSpeechKey: '',
  azureSpeechRegion: 'eastasia',
  azureSpeechVoice: 'en-US-JennyNeural',
  aiProviderId: 'deepseek',
  modelId: 'deepseek-v4-flash',
  wordDictionaryId: 'youdao',
  pronunciationProvider: 'youdao',
  ankiUrl: 'http://127.0.0.1:8765',
  deckName: 'Learning',
  modelName: 'Basic',
  ankiFieldMap: basicMapping,
  allowlistDomains: []
};

const draft: CardDraft = {
  source: 'dictionary',
  text: 'context',
  meaning: '上下文',
  notes: [],
  context: 'Read this in context.',
  pageTitle: 'Example',
  pageUrl: 'https://example.com',
  pronunciation: 'ˈkɑːntekst'
};

interface AnkiCall {
  action: string;
  params: Record<string, unknown>;
}

function mockAnki(
  resultFor: (call: AnkiCall) => unknown
): { calls: AnkiCall[] } {
  const calls: AnkiCall[] = [];
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
    const request = JSON.parse(String(init?.body)) as AnkiCall;
    calls.push(request);
    return new Response(JSON.stringify({
      result: resultFor(request),
      error: null
    }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200
    });
  }));
  return { calls };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Anki field mapping', () => {
  it('allows only credential-free loopback HTTP AnkiConnect URLs', () => {
    expect(isAllowedAnkiUrl('http://127.0.0.1:8765')).toBe(true);
    expect(isAllowedAnkiUrl('http://localhost:8765')).toBe(true);
    expect(isAllowedAnkiUrl('https://localhost:8765')).toBe(false);
    expect(isAllowedAnkiUrl('http://user:secret@localhost:8765')).toBe(false);
    expect(isAllowedAnkiUrl('https://example.com')).toBe(false);
    expect(isAllowedAnkiUrl('')).toBe(false);
  });

  it('infers common Basic fields without assigning one field twice', () => {
    const mapping = inferAnkiFieldMap(['Front', 'Back', 'Example', 'Sound']);

    expect(mapping.text).toBe('Front');
    expect(mapping.meaning).toBe('Back');
    expect(mapping.context).toBe('Example');
    expect(mapping.audio).toBe('Sound');
    expect(mapping.notes).toBe('');
  });

  it('requires core fields and rejects duplicate targets', () => {
    expect(validateAnkiFieldMap({ ...basicMapping, meaning: '' })).toContain(
      '“释义”必须映射到一个 Anki 字段。'
    );
    expect(validateAnkiFieldMap({ ...basicMapping, meaning: 'Front' })[0]).toContain(
      '不能映射到同一个字段'
    );
  });
});

describe('AnkiConnect configuration', () => {
  it('reports a useful error when the configured port is not AnkiConnect', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>wrong service</html>', {
      headers: { 'Content-Type': 'text/html' },
      status: 200
    })));

    await expect(getAnkiMetadata(settings.ankiUrl, 'Basic')).rejects.toMatchObject({
      code: 'ANKI_OFFLINE',
      message: expect.stringContaining('无法解析')
    });
  });

  it('reads decks, note types, and fields from Anki', async () => {
    mockAnki(call => {
      if (call.action === 'version') return 6;
      if (call.action === 'deckNames') return ['Learning'];
      if (call.action === 'modelNames') return ['Basic'];
      if (call.action === 'modelFieldNames') return ['Front', 'Back'];
      return {};
    });

    await expect(getAnkiMetadata(settings.ankiUrl, 'Basic')).resolves.toEqual({
      version: 6,
      deckNames: ['Learning'],
      modelNames: ['Basic'],
      modelName: 'Basic',
      fieldNames: ['Front', 'Back']
    });
  });

  it('validates an existing note type without replacing its template', async () => {
    const { calls } = mockAnki(call => {
      if (call.action === 'version') return 6;
      if (call.action === 'deckNames') return ['Learning'];
      if (call.action === 'modelNames') return ['Basic'];
      if (call.action === 'modelFieldNames') return ['Front', 'Back'];
      return {};
    });

    await setupAnki(settings);

    expect(calls.map(call => call.action)).not.toContain('createModel');
    expect(calls.map(call => call.action)).not.toContain('createDeck');
  });

  it('does not create a deck when an existing note type has an invalid mapping', async () => {
    const invalidSettings = {
      ...settings,
      deckName: 'Missing deck',
      ankiFieldMap: { ...basicMapping, meaning: 'MissingField' }
    };
    const { calls } = mockAnki(call => {
      if (call.action === 'version') return 6;
      if (call.action === 'deckNames') return [];
      if (call.action === 'modelNames') return ['Basic'];
      if (call.action === 'modelFieldNames') return ['Front', 'Back'];
      return {};
    });

    await expect(setupAnki(invalidSettings)).rejects.toThrow('MissingField');

    expect(calls.map(call => call.action)).not.toContain('createDeck');
  });

  it('creates a missing deck and note type from the selected mapping', async () => {
    const { calls } = mockAnki(call => {
      if (call.action === 'version') return 6;
      if (call.action === 'deckNames') return [];
      if (call.action === 'modelNames') return [];
      if (call.action === 'modelFieldNames') return ['Front', 'Back'];
      return {};
    });

    await setupAnki(settings);

    const createModel = calls.find(call => call.action === 'createModel');
    expect(calls.map(call => call.action)).toContain('createDeck');
    expect(createModel?.params).toMatchObject({
      modelName: 'Basic',
      inOrderFields: ['Front', 'Back']
    });
  });
});

describe('custom Anki note writing', () => {
  it('writes only the fields selected for a Basic note type', async () => {
    const { calls } = mockAnki(call => call.action === 'addNote' ? 42 : []);

    await expect(addToAnki(draft, settings)).resolves.toEqual({
      status: 'added',
      noteId: 42
    });

    const addNote = calls.find(call => call.action === 'addNote');
    expect(addNote?.params).toMatchObject({
      note: {
        deckName: 'Learning',
        modelName: 'Basic',
        fields: {
          Front: 'context',
          Back: '上下文'
        }
      }
    });
    expect(calls.map(call => call.action)).not.toContain('findNotes');
  });

  it('uses the mapped unique-key field for exact duplicate detection', async () => {
    const uniqueSettings = {
      ...settings,
      ankiFieldMap: { ...basicMapping, uniqueKey: 'CaptureId' }
    };
    const { calls } = mockAnki(call => call.action === 'findNotes' ? [99] : 42);

    await expect(addToAnki(draft, uniqueSettings)).resolves.toEqual({
      status: 'duplicate'
    });

    expect(calls[0]?.action).toBe('findNotes');
    expect(calls[0]?.params.query).toMatch(/CaptureId:[a-f0-9]{64}/);
    expect(calls.map(call => call.action)).not.toContain('addNote');
  });

  it('writes only allowlisted rich-text formatting to Anki fields', async () => {
    const richSettings = {
      ...settings,
      ankiFieldMap: { ...basicMapping, notes: 'Extra' }
    };
    const richDraft: CardDraft = {
      ...draft,
      meaning: '重点内容',
      notes: ['留意语气'],
      formattedMeaning: [
        { text: '重点', bold: true, color: 'red', size: 'large' },
        { text: '<内容>' }
      ],
      formattedNotes: [{ text: '留意语气', color: 'blue', size: 'small' }]
    };
    const { calls } = mockAnki(call => call.action === 'addNote' ? 42 : []);

    await addToAnki(richDraft, richSettings);

    const addNote = calls.find(call => call.action === 'addNote');
    expect(addNote?.params).toMatchObject({
      note: {
        fields: {
          Back: '<strong><span style="color:#b42318;font-size:1.2em">重点</span></strong>&lt;内容&gt;',
          Extra: '<span style="color:#175cd3;font-size:0.85em">留意语气</span>'
        }
      }
    });
  });

  it('falls back to escaped plain text when a formatted document is empty', async () => {
    const emptyFormattedDraft: CardDraft = {
      ...draft,
      meaning: '<重点>',
      formattedMeaning: []
    };
    const { calls } = mockAnki(call => call.action === 'addNote' ? 42 : []);

    await addToAnki(emptyFormattedDraft, settings);

    const addNote = calls.find(call => call.action === 'addNote');
    expect(addNote?.params).toMatchObject({
      note: { fields: { Back: '&lt;重点&gt;' } }
    });
  });

  it('bolds only the selected occurrence in the mapped context field', async () => {
    const contextSettings = {
      ...settings,
      ankiFieldMap: { ...basicMapping, context: 'Example' }
    };
    const repeatedDraft: CardDraft = {
      ...draft,
      text: 'context',
      context: 'context before context after',
      contextSelectionStart: 15,
      contextSelectionEnd: 22
    };
    const { calls } = mockAnki(call => call.action === 'addNote' ? 42 : []);

    await addToAnki(repeatedDraft, contextSettings);

    const addNote = calls.find(call => call.action === 'addNote');
    expect(addNote?.params).toMatchObject({
      note: { fields: { Example: 'context before <strong>context</strong> after' } }
    });
  });

  it('keeps the mapped context empty when it equals the selected text', async () => {
    const contextSettings = {
      ...settings,
      ankiFieldMap: { ...basicMapping, context: 'Example' }
    };
    const { calls } = mockAnki(call => call.action === 'addNote' ? 42 : []);

    await addToAnki({
      ...draft,
      context: draft.text,
      contextSelectionStart: 0,
      contextSelectionEnd: draft.text.length
    }, contextSettings);

    const addNote = calls.find(call => call.action === 'addNote');
    expect(addNote?.params).toMatchObject({ note: { fields: { Example: '' } } });
  });
});
