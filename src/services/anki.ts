import { isAllowedAnkiUrl, validateAnkiFieldMap } from '../domain/anki';
import { normalizeForKey, sha256, toAnkiContextHtml, toAnkiHtml, toAnkiRichHtml } from '../domain/text';
import {
  PublicError,
  type AddToAnkiResult,
  type AnkiFieldKey,
  type AnkiFieldMapping,
  type AnkiMetadata,
  type CardDraft,
  type Settings
} from '../domain/types';
import { buildYoudaoAudioUrl, isSupportedDictionaryAudioUrl } from './audio';
import { synthesizeAzureSpeech } from './azure-speech';

interface AnkiResponse<T> {
  result: T;
  error: string | null;
}

const ankiWriteActions = new Set(['addNote', 'findNotes', 'storeMediaFile']);

export class AnkiConnectClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    if (!isAllowedAnkiUrl(baseUrl)) {
      throw new PublicError('ANKI_SETUP_FAILED', 'AnkiConnect 仅允许使用本机 http://127.0.0.1 或 http://localhost 地址。');
    }
    this.baseUrl = new URL(baseUrl.trim()).toString();
  }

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

    let rawBody: unknown;
    try {
      rawBody = await response.json();
    } catch {
      throw new PublicError('ANKI_OFFLINE', 'AnkiConnect 返回了无法解析的响应，请检查地址和端口。', true);
    }
    if (typeof rawBody !== 'object' || rawBody === null ||
        !('result' in rawBody) || !('error' in rawBody) ||
        ((rawBody as { error: unknown }).error !== null &&
          typeof (rawBody as { error: unknown }).error !== 'string')) {
      throw new PublicError('ANKI_OFFLINE', 'AnkiConnect 返回格式不符合预期，请检查地址和端口。', true);
    }
    const body = rawBody as AnkiResponse<T>;
    if (body.error) {
      throw new PublicError(
        ankiWriteActions.has(action) ? 'ANKI_WRITE_FAILED' : 'ANKI_SETUP_FAILED',
        `AnkiConnect：${body.error}`,
        true
      );
    }
    return body.result;
  }
}

function fieldBlock(field: string, html: string): string {
  return field ? `{{#${field}}}${html}{{/${field}}}` : '';
}

function modelTemplates(mapping: AnkiFieldMapping) {
  const source = mapping.sourceUrl
    ? fieldBlock(
        mapping.sourceUrl,
        `<div class="c2a-source"><a href="{{${mapping.sourceUrl}}}">${mapping.sourceTitle ? `{{${mapping.sourceTitle}}}` : `{{${mapping.sourceUrl}}}`}</a></div>`
      )
    : fieldBlock(mapping.sourceTitle, `<div class="c2a-source">{{${mapping.sourceTitle}}}</div>`);

  return [
    {
      Name: 'Recognition',
      Front: `
<div class="c2a-text">{{${mapping.text}}}</div>
${fieldBlock(mapping.pronunciation, `<div class="c2a-pronunciation">/{{${mapping.pronunciation}}}/</div>`)}
${fieldBlock(mapping.audio, `<div class="c2a-audio">{{${mapping.audio}}}</div>`)}
${fieldBlock(mapping.context, `<div class="c2a-context">{{${mapping.context}}}</div>`)}
`,
      Back: `
{{FrontSide}}
<hr id="answer">
<div class="c2a-meaning">{{${mapping.meaning}}}</div>
${fieldBlock(mapping.notes, `<div class="c2a-notes">{{${mapping.notes}}}</div>`)}
${source}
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

function assertValidMapping(mapping: AnkiFieldMapping, fieldNames?: string[]): void {
  const errors = validateAnkiFieldMap(mapping, fieldNames);
  if (errors.length > 0) {
    throw new PublicError('ANKI_SETUP_FAILED', errors[0] ?? 'Anki 字段映射无效。');
  }
}

async function connect(client: AnkiConnectClient): Promise<number> {
  await client.invoke('requestPermission');
  return client.invoke<number>('version');
}

export async function getAnkiMetadata(
  ankiUrl: string,
  modelName: string
): Promise<AnkiMetadata> {
  const client = new AnkiConnectClient(ankiUrl);
  const version = await connect(client);
  const [deckNames, modelNames] = await Promise.all([
    client.invoke<string[]>('deckNames'),
    client.invoke<string[]>('modelNames')
  ]);
  const fieldNames = modelName && modelNames.includes(modelName)
    ? await client.invoke<string[]>('modelFieldNames', { modelName })
    : [];
  return {
    version,
    deckNames,
    modelNames,
    modelName,
    fieldNames
  };
}

export async function setupAnki(settings: Settings): Promise<AnkiMetadata> {
  const client = new AnkiConnectClient(settings.ankiUrl);
  const version = await connect(client);
  const decks = await client.invoke<string[]>('deckNames');
  const models = await client.invoke<string[]>('modelNames');
  const modelExists = models.includes(settings.modelName);
  let fields: string[];
  if (modelExists) {
    fields = await client.invoke<string[]>('modelFieldNames', { modelName: settings.modelName });
    assertValidMapping(settings.ankiFieldMap, fields);
  } else {
    assertValidMapping(settings.ankiFieldMap);
    fields = Object.values(settings.ankiFieldMap).filter(Boolean);
  }

  if (!decks.includes(settings.deckName)) {
    await client.invoke('createDeck', { deck: settings.deckName });
    decks.push(settings.deckName);
  }

  if (!modelExists) {
    const inOrderFields = Object.values(settings.ankiFieldMap).filter(Boolean);
    await client.invoke('createModel', {
      modelName: settings.modelName,
      inOrderFields,
      css: modelCss,
      cardTemplates: modelTemplates(settings.ankiFieldMap),
      isCloze: false
    });
    models.push(settings.modelName);
    fields = await client.invoke<string[]>('modelFieldNames', { modelName: settings.modelName });
    assertValidMapping(settings.ankiFieldMap, fields);
  }

  return {
    version,
    deckNames: decks,
    modelNames: models,
    modelName: settings.modelName,
    fieldNames: fields
  };
}

async function toBase64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Audio download failed');
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function storeAudio(client: AnkiConnectClient, draft: CardDraft, settings: Settings): Promise<string> {
  if (draft.source !== 'dictionary') return '';
  try {
    if (settings.pronunciationProvider === 'azure') {
      const contentHash = (await sha256(`azure:${settings.azureSpeechRegion}:${settings.azureSpeechVoice}:${draft.text}`)).slice(0, 16);
      const filename = `context2anki-us-${contentHash}.mp3`;
      const speech = await synthesizeAzureSpeech(draft.text, settings);
      await client.invoke('storeMediaFile', {
        filename,
        data: speech.base64,
        deleteExisting: false
      });
      return `[sound:${filename}]`;
    }
    const audioUrl = buildYoudaoAudioUrl(draft.text);
    if (!isSupportedDictionaryAudioUrl(audioUrl)) return '';
    const contentHash = (await sha256(audioUrl)).slice(0, 16);
    const filename = `context2anki-us-${contentHash}.mp3`;
    await client.invoke('storeMediaFile', {
      filename,
      data: await toBase64(audioUrl),
      deleteExisting: false
    });
    return `[sound:${filename}]`;
  } catch {
    return '';
  }
}

export function mapAnkiFields(
  mapping: AnkiFieldMapping,
  values: Record<AnkiFieldKey, string>
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(mapping)
      .filter((entry): entry is [AnkiFieldKey, string] => Boolean(entry[1]))
      .map(([key, field]) => [field, values[key]])
  );
}

export function buildAnkiTags(draft: CardDraft): string[] {
  let sourceHost = 'unknown-source';
  try {
    sourceHost = new URL(draft.pageUrl).hostname.replace(/[^A-Za-z0-9_-]/g, '_');
  } catch {
    // Preserve a stable fallback tag for malformed source URLs.
  }
  return [
    'context2anki',
    draft.source,
    ...(draft.dictionaryId ? [`dictionary-${draft.dictionaryId}`] : []),
    sourceHost
  ];
}

export async function addToAnki(draft: CardDraft, settings: Settings): Promise<AddToAnkiResult> {
  assertValidMapping(settings.ankiFieldMap);
  const client = new AnkiConnectClient(settings.ankiUrl);
  const uniqueKey = await sha256(`${normalizeForKey(draft.text)}\n${normalizeForKey(draft.context)}`);
  const uniqueKeyField = settings.ankiFieldMap.uniqueKey;
  if (uniqueKeyField) {
    const escapedModelName = settings.modelName.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
    const escapedField = uniqueKeyField.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
    const existing = await client.invoke<number[]>('findNotes', {
      query: `note:"${escapedModelName}" "${escapedField}:${uniqueKey}"`
    });
    if (existing.length > 0) return { status: 'duplicate' };
  }

  const audio = await storeAudio(client, draft, settings);
  const context = normalizeForKey(draft.context) === normalizeForKey(draft.text) ? '' : draft.context;
  const capturedAt = new Date().toISOString();
  const tags = buildAnkiTags(draft);
  const noteId = await client.invoke<number>('addNote', {
    note: {
      deckName: settings.deckName,
      modelName: settings.modelName,
      fields: mapAnkiFields(settings.ankiFieldMap, {
        text: toAnkiHtml(draft.text),
        pronunciation: toAnkiHtml(draft.pronunciation ?? ''),
        audio,
        meaning: draft.formattedMeaning?.length ? toAnkiRichHtml(draft.formattedMeaning) : toAnkiHtml(draft.meaning),
        notes: draft.formattedNotes?.length ? toAnkiRichHtml(draft.formattedNotes) : toAnkiHtml(draft.notes.join('\n')),
        context: toAnkiContextHtml(
          context,
          draft.text,
          draft.contextSelectionStart,
          draft.contextSelectionEnd
        ),
        sourceTitle: toAnkiHtml(draft.pageTitle),
        sourceUrl: toAnkiHtml(draft.pageUrl),
        capturedAt,
        uniqueKey
      }),
      tags,
      options: { allowDuplicate: true }
    }
  });
  return { status: 'added', noteId };
}
