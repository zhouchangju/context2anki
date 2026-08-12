export type SourceKind = 'dictionary' | 'ai';
export type WordDictionaryId = 'youdao' | 'bing' | 'wiktionary';
export type PronunciationProviderId = 'youdao' | 'azure';
export type AiProviderId = 'deepseek' | 'openai' | 'kimi' | 'gemini';

export interface SelectionSnapshot {
  requestId: string;
  text: string;
  context: string;
  pageTitle: string;
  pageUrl: string;
  isWord: boolean;
  contextSelectionStart?: number;
  contextSelectionEnd?: number;
}

export interface LookupResult {
  source: SourceKind;
  dictionaryId?: WordDictionaryId;
  text: string;
  pronunciation?: string;
  audioUrl?: string;
  meaning: string;
  notes: string[];
}

export type RichTextColor = 'red' | 'amber' | 'blue';
export type RichTextSize = 'small' | 'large';

export interface RichTextRun {
  text: string;
  bold?: boolean;
  color?: RichTextColor;
  size?: RichTextSize;
}

export interface CardDraft extends LookupResult {
  context: string;
  pageTitle: string;
  pageUrl: string;
  contextSelectionStart?: number;
  contextSelectionEnd?: number;
  formattedMeaning?: RichTextRun[];
  formattedNotes?: RichTextRun[];
}

export interface AnkiFieldMapping {
  text: string;
  pronunciation: string;
  audio: string;
  meaning: string;
  notes: string;
  context: string;
  sourceTitle: string;
  sourceUrl: string;
  capturedAt: string;
  uniqueKey: string;
}

export type AnkiFieldKey = keyof AnkiFieldMapping;

export interface Settings {
  apiKey: string;
  azureTranslatorKey: string;
  azureTranslatorRegion: string;
  azureSpeechKey: string;
  azureSpeechRegion: string;
  azureSpeechVoice: string;
  aiProviderId: AiProviderId;
  modelId: string;
  wordDictionaryId: WordDictionaryId;
  pronunciationProvider: PronunciationProviderId;
  ankiUrl: string;
  deckName: string;
  modelName: string;
  ankiFieldMap: AnkiFieldMapping;
  allowlistDomains: string[];
}

export type SettingsPatch = Partial<Omit<Settings, 'apiKey' | 'azureTranslatorKey' | 'azureSpeechKey'>> & {
  apiKey?: string | null;
  azureTranslatorKey?: string | null;
  azureSpeechKey?: string | null;
};

export interface AnkiMetadata {
  version: number;
  deckNames: string[];
  modelNames: string[];
  modelName: string;
  fieldNames: string[];
}

export type PublicErrorCode =
  | 'INVALID_REQUEST'
  | 'NOT_CONFIGURED'
  | 'DICTIONARY_NOT_FOUND'
  | 'DICTIONARY_UNAVAILABLE'
  | 'AI_AUTH_FAILED'
  | 'AI_RATE_LIMITED'
  | 'AI_UNAVAILABLE'
  | 'AI_INVALID_RESPONSE'
  | 'ANKI_OFFLINE'
  | 'ANKI_SETUP_FAILED'
  | 'ANKI_WRITE_FAILED'
  | 'UNKNOWN';

export class PublicError extends Error {
  constructor(
    readonly code: PublicErrorCode,
    message: string,
    readonly retryable = false
  ) {
    super(message);
    this.name = 'PublicError';
  }
}

export type RequestMessage =
  | { type: 'LOOKUP_WORD'; selection: SelectionSnapshot }
  | { type: 'GET_AUDIO'; audioUrl?: string; text: string }
  | { type: 'ANALYZE_SELECTION'; selection: SelectionSnapshot }
  | { type: 'ADD_TO_ANKI'; draft: CardDraft }
  | { type: 'GET_OPTIONS' }
  | { type: 'SAVE_OPTIONS'; patch: SettingsPatch }
  | { type: 'GET_ANKI_METADATA'; ankiUrl: string; modelName: string }
  | {
      type: 'SETUP_ANKI';
      anki: Pick<Settings, 'ankiUrl' | 'deckName' | 'modelName' | 'ankiFieldMap'>;
    }
  | { type: 'TEST_AI' }
  | { type: 'OPEN_OPTIONS' };

export type ContentControlMessage =
  | { type: 'TOGGLE_PAGE_CAPTURE' };

export interface PageCaptureState {
  enabled: boolean;
}

export type ResponseMessage<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: PublicErrorCode; message: string; retryable: boolean } };

export interface AddToAnkiResult {
  status: 'added' | 'duplicate';
  noteId?: number;
}
