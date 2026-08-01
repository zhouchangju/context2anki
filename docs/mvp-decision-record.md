# Context2Anki MVP decision record

[简体中文](i18n/zh-CN/mvp-decision-record.md) | **English**

This record supersedes any conflicting scope in the earlier v1.1 PRD and technical-design drafts.

## Product behavior

- Page capture is off by default. The browser toolbar icon and a Context2Anki page/selection context-menu item toggle it only for the current document; refresh, navigation, and other tabs start off. While off, selection does not render UI or call a provider.
- Selecting one English word automatically queries the configured Youdao or Bing dictionary. It does not call an AI model automatically.
- Dictionary selection lives in settings and affects future lookups; the result card still shows one concise result rather than multiple dictionaries.
- Selecting two or more words shows only the compact Context2Anki AI trigger icon at the selection drag end. The configured AI provider is called only after the user presses it.
- The MVP treats phrases and sentences alike; it does not classify them into separate workflows.
- After analysis, phrase and sentence cards keep the exact selected text visible in a read-only original-text block. AI/provider normalization never replaces this source anchor; a different surrounding context is displayed separately.
- A result is concise Chinese meaning plus at most three learning notes. The user can edit both before saving.
- Result cards remain open during scrolling and pointer movement. Explicit outside clicks, Escape, and a new selection close them.
- Audio, AI, and Anki actions show in-place pending/success states; they do not rebuild the card.

## Card and Anki behavior

- All captures use one configured target deck and Note Type; `Context2Anki` remains the default Note Type that the extension can create.
- The default deck is `Context2Anki`.
- The options page reads local deck names, Note Type names, and fields from AnkiConnect. It stores only the selected target and field mapping.
- Original text and meaning are required mappings. Pronunciation, audio, notes, context, source metadata, capture time, and `UniqueKey` are optional.
- Existing Note Types are validated without changing their fields or card templates. An explicit setup action may create a missing deck or Note Type from the current mapping.
- Single-word cards include American IPA and downloaded American audio when those fields are mapped. The audio is stored in Anki media rather than linked remotely.
- Single-word cards receive a tag naming the dictionary that supplied the saved result.
- When `UniqueKey` is mapped, duplicate detection uses normalized selected text plus normalized context. Source URL is preserved but does not affect duplication.
- When `UniqueKey` is not mapped, saving still works but extension-level exact duplicate detection is unavailable.

## Technology boundaries

- The extension is Manifest V3, built with WXT, React, TypeScript and Zod.
- Settings select one provider, one API key, and one model ID. Supported providers are DeepSeek, OpenAI, Kimi, and Gemini.
- DeepSeek remains the default for existing settings. New provider origins are requested as optional host permissions when selected.
- AI providers share one result schema; the MVP does not include multiple saved profiles, custom endpoints, automatic fallback, or per-selection routing.
- The API key is kept only in `chrome.storage.local`, with storage access restricted to trusted extension contexts.
- The MVP is a personal unpacked Chrome extension. Chrome Web Store release, PDF/OCR and whole-page translation are out of scope.
