export type SourceKind = 'dictionary' | 'ai';

export interface SelectionSnapshot {
  requestId: string;
  text: string;
  context: string;
  pageTitle: string;
  pageUrl: string;
  isWord: boolean;
}

export interface LookupResult {
  source: SourceKind;
  text: string;
  pronunciation?: string;
  audioUrl?: string;
  meaning: string;
  notes: string[];
}

export interface CardDraft extends LookupResult {
  context: string;
  pageTitle: string;
  pageUrl: string;
}

export interface Settings {
  apiKey: string;
  modelId: 'deepseek-v4-flash' | 'deepseek-v4-pro';
  ankiUrl: string;
  deckName: string;
  modelName: string;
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
  | { type: 'GET_AUDIO'; audioUrl: string }
  | { type: 'ANALYZE_SELECTION'; selection: SelectionSnapshot }
  | { type: 'ADD_TO_ANKI'; draft: CardDraft }
  | { type: 'GET_OPTIONS' }
  | { type: 'SAVE_OPTIONS'; patch: Partial<Settings> }
  | { type: 'SETUP_ANKI' }
  | { type: 'TEST_DEEPSEEK' }
  | { type: 'OPEN_OPTIONS' };

export type ResponseMessage<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: PublicErrorCode; message: string; retryable: boolean } };

export interface AddToAnkiResult {
  status: 'added' | 'duplicate';
  noteId?: number;
}
