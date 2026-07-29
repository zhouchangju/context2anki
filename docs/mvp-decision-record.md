# Context2Anki MVP decision record

This record supersedes any conflicting scope in the earlier v1.1 PRD and technical-design drafts.

## Product behavior

- Selecting one English word automatically queries the Youdao JSON endpoint. It does not call an AI model automatically.
- Selecting two or more words shows only an **AI 解析** button. DeepSeek is called only after the user presses it.
- The MVP treats phrases and sentences alike; it does not classify them into separate workflows.
- A result is concise Chinese meaning plus at most three learning notes. The user can edit both before saving.

## Card and Anki behavior

- All captures use one Note Type: `Context2Anki`.
- The default deck is `10-Active::English::Language-Repair`.
- Single-word cards include American IPA and downloaded American audio. The audio is stored in Anki media rather than linked remotely.
- Duplicate detection is the normalized selected text plus its normalized context. Source URL is preserved but does not affect duplication.

## Technology boundaries

- The extension is Manifest V3, built with WXT, React, TypeScript and Zod.
- DeepSeek is the only configured AI endpoint in this MVP: `https://api.deepseek.com/chat/completions`, default model `deepseek-v4-flash`.
- The code retains an explicit AI service boundary so other providers can be added later without reshaping the UI.
- The API key is kept only in `chrome.storage.local`, with storage access restricted to trusted extension contexts.
- The MVP is a personal unpacked Chrome extension. Chrome Web Store release, provider switching UI, PDF/OCR and whole-page translation are out of scope.
