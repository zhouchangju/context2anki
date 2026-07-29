# Architecture

Context2Anki is a Manifest V3 Chrome extension built with WXT, React, TypeScript, and Zod.

## Runtime flow

```text
Page selection → content script → background service worker → provider / AnkiConnect
```

The content script captures only the active selection, nearby sentence, title, and URL. It renders the floating card inside a Shadow DOM root so page CSS does not affect the extension UI.

- A single English word automatically calls the Youdao adapter.
- A multi-word selection shows an explicit AI trigger; only that click calls DeepSeek.
- The background worker owns network requests, API keys, audio retrieval, AnkiConnect calls, and settings. Content scripts never read the API key.

## Modules

- `src/domain/`: shared types, Zod schemas, escaping, and normalization.
- `src/services/`: provider and storage boundaries. Add a future model provider here, behind a narrow service API.
- `src/entrypoints/`: browser lifecycle and React UI.

## Anki model

`setupAnki` creates or validates one `Context2Anki` Note Type. It stores selected text, pronunciation, downloaded US audio, meaning, notes, context, source metadata, timestamp, and a deduplication key. Duplicate detection uses normalized selected text plus context.

## Security boundaries

DeepSeek requests use the official HTTPS endpoint. AnkiConnect and localhost development endpoints are the only HTTP permissions. Webpage and model output are treated as data and escaped before insertion into Anki fields.
