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
- The compact AI trigger loads a packaged, web-accessible icon through `chrome.runtime.getURL`; it is not fetched from the page or a remote host.

## Floating UI lifecycle

The content UI positions the compact multi-word trigger at the drag end and clamps it to the viewport. Result cards choose the side of the selection with more vertical space, then cap their height to the available viewport.

The card stays open while the page scrolls or the pointer leaves it. It closes only when the user presses Escape, clicks outside the Shadow DOM UI, or makes a new selection. Network actions retain the existing surface and replace only the affected control with a spinner. Successful or duplicate Anki writes replace the add icon with a checkmark instead of rebuilding the card.

If Chrome reloads the extension while a page is open, the content script detects the invalidated extension context and offers a page refresh instead of exposing Chrome's raw error.

## Modules

- `src/domain/`: shared types, Zod schemas, escaping, and normalization.
- `src/services/`: provider and storage boundaries. Add a future model provider here, behind a narrow service API.
- `src/entrypoints/`: browser lifecycle and React UI.

## Anki model

`setupAnki` creates or validates one `Context2Anki` Note Type. It stores selected text, pronunciation, downloaded US audio, meaning, notes, context, source metadata, timestamp, and a deduplication key. Duplicate detection uses normalized selected text plus context.

## Security boundaries

DeepSeek requests use the official HTTPS endpoint. AnkiConnect and localhost development endpoints are the only HTTP permissions. Webpage and model output are treated as data and escaped before insertion into Anki fields.
