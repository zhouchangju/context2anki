import { normalizeForKey, sha256, toAnkiHtml } from '../domain/text';
import { PublicError, type AddToAnkiResult, type CardDraft, type Settings } from '../domain/types';

const requiredFields = [
  'Text',
  'Pronunciation',
  'Audio',
  'Meaning',
  'Notes',
  'Context',
  'SourceTitle',
  'SourceUrl',
  'CapturedAt',
  'UniqueKey'
];

interface AnkiResponse<T> {
  result: T;
  error: string | null;
}

export class AnkiConnectClient {
  constructor(private readonly baseUrl: string) {}

  async invoke<T>(action: string, params: Record<string, unknown> = {}): Promise<T> {
    let response: Response;
    try {
      response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, version: 6, params })
      });
    } catch {
      throw new PublicError('ANKI_OFFLINE', '未连接到 Anki。请打开 Anki Desktop 并确认 AnkiConnect 已安装。', true);
    }

    if (!response.ok) {
      throw new PublicError('ANKI_OFFLINE', `AnkiConnect 请求失败（HTTP ${response.status}）。`, true);
    }

    const body = (await response.json()) as AnkiResponse<T>;
    if (body.error) {
      throw new PublicError('ANKI_WRITE_FAILED', `AnkiConnect：${body.error}`, true);
    }
    return body.result;
  }
}

function modelTemplates() {
  return [
    {
      Name: 'Recognition',
      Front: `
<div class="c2a-text">{{Text}}</div>
{{#Pronunciation}}<div class="c2a-pronunciation">/{{Pronunciation}}/</div>{{/Pronunciation}}
{{#Audio}}<div class="c2a-audio">{{Audio}}</div>{{/Audio}}
{{#Context}}<div class="c2a-context">{{Context}}</div>{{/Context}}
`,
      Back: `
{{FrontSide}}
<hr id="answer">
<div class="c2a-meaning">{{Meaning}}</div>
{{#Notes}}<div class="c2a-notes">{{Notes}}</div>{{/Notes}}
{{#SourceTitle}}<div class="c2a-source"><a href="{{SourceUrl}}">{{SourceTitle}}</a></div>{{/SourceTitle}}
`
    }
  ];
}

const modelCss = `
.card { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 20px; text-align: left; color: #202124; background: #fffdf8; }
.c2a-text { font-size: 1.45em; font-weight: 650; line-height: 1.35; }
.c2a-pronunciation { margin-top: 8px; color: #667085; font-size: .82em; }
.c2a-audio { margin-top: 10px; }
.c2a-context { margin-top: 18px; padding: 12px; border-left: 3px solid #d0d5dd; color: #475467; font-size: .82em; line-height: 1.55; }
.c2a-meaning { white-space: pre-line; line-height: 1.6; }
.c2a-notes { margin-top: 18px; padding-top: 12px; border-top: 1px solid #eaecf0; color: #344054; line-height: 1.55; }
.c2a-source { margin-top: 20px; color: #98a2b3; font-size: .65em; }
.c2a-source a { color: inherit; }
`;

export async function setupAnki(settings: Settings): Promise<void> {
  const client = new AnkiConnectClient(settings.ankiUrl);
  await client.invoke('requestPermission');
  await client.invoke('version');
  const decks = await client.invoke<string[]>('deckNames');
  if (!decks.includes(settings.deckName)) {
    await client.invoke('createDeck', { deck: settings.deckName });
  }

  const models = await client.invoke<string[]>('modelNames');
  if (!models.includes(settings.modelName)) {
    await client.invoke('createModel', {
      modelName: settings.modelName,
      inOrderFields: requiredFields,
      css: modelCss,
      cardTemplates: modelTemplates(),
      isCloze: false
    });
  }

  const fields = await client.invoke<string[]>('modelFieldNames', { modelName: settings.modelName });
  const missing = requiredFields.filter(field => !fields.includes(field));
  if (missing.length > 0) {
    throw new PublicError(
      'ANKI_SETUP_FAILED',
      `现有 ${settings.modelName} Note Type 缺少字段：${missing.join('、')}。`
    );
  }
}

async function toBase64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Audio download failed');
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function storeAudio(client: AnkiConnectClient, draft: CardDraft): Promise<string> {
  if (!draft.audioUrl) return '';
  try {
    const contentHash = (await sha256(draft.audioUrl)).slice(0, 16);
    const filename = `context2anki-us-${contentHash}.mp3`;
    await client.invoke('storeMediaFile', {
      filename,
      data: await toBase64(draft.audioUrl),
      deleteExisting: false
    });
    return `[sound:${filename}]`;
  } catch {
    return '';
  }
}

export async function addToAnki(draft: CardDraft, settings: Settings): Promise<AddToAnkiResult> {
  const client = new AnkiConnectClient(settings.ankiUrl);
  const uniqueKey = await sha256(`${normalizeForKey(draft.text)}\n${normalizeForKey(draft.context)}`);
  const existing = await client.invoke<number[]>('findNotes', {
    query: `note:"${settings.modelName}" UniqueKey:${uniqueKey}`
  });
  if (existing.length > 0) return { status: 'duplicate' };

  const audio = await storeAudio(client, draft);
  const context = normalizeForKey(draft.context) === normalizeForKey(draft.text) ? '' : draft.context;
  const tags = [
    'context2anki',
    draft.source,
    (() => {
      try {
        return new URL(draft.pageUrl).hostname.replace(/[^A-Za-z0-9_-]/g, '_');
      } catch {
        return 'unknown-source';
      }
    })()
  ];
  const noteId = await client.invoke<number>('addNote', {
    note: {
      deckName: settings.deckName,
      modelName: settings.modelName,
      fields: {
        Text: toAnkiHtml(draft.text),
        Pronunciation: toAnkiHtml(draft.pronunciation ?? ''),
        Audio: audio,
        Meaning: toAnkiHtml(draft.meaning),
        Notes: toAnkiHtml(draft.notes.join('\n')),
        Context: toAnkiHtml(context),
        SourceTitle: toAnkiHtml(draft.pageTitle),
        SourceUrl: toAnkiHtml(draft.pageUrl),
        CapturedAt: new Date().toISOString(),
        UniqueKey: uniqueKey
      },
      tags,
      options: { allowDuplicate: true }
    }
  });
  return { status: 'added', noteId };
}
