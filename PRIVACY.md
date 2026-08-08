# Privacy

[简体中文](docs/i18n/zh-CN/privacy.md) | **English**

Context2Anki has no telemetry, analytics, advertising, account system, or remote project server.

This policy is also the public privacy policy for the Chrome Web Store listing. The extension's single purpose is contextual English lookup and user-directed Anki capture. User-provided webpage text is used only to provide the lookup, explanation, and card-saving actions the user requests.

## Data processed

- Selecting one word sends that word only to the configured Youdao, Bing, or Wiktionary dictionary. If Azure Translator is configured for Wiktionary, the same selected word is also sent to Azure Translator. Context2Anki does not query multiple dictionaries for one selection. Playing or saving pronunciation requests audio from the selected Youdao or Azure Speech provider.
- Clicking the AI trigger sends the selected text and its nearby sentence to the configured AI provider: DeepSeek, OpenAI, Kimi, or Gemini. Context2Anki does not send the full page, cookies, browsing history, or Anki collection.
- Opening the Anki configuration reads deck names, Note Type names, and field names from the user's loopback AnkiConnect instance. This metadata is not sent to any remote service.
- Adding a card sends the edited result, context, source title, and source URL to the user's local AnkiConnect instance.

## Local storage

The configured AI, Azure Translator, and Azure Speech API keys and extension settings—including the selected providers, model, Azure regions/voice, Anki deck, Note Type, field mapping, and the site allowlist—are stored in `chrome.storage.local`, restricted to trusted extension contexts. They are not synced by Context2Anki. Removing the extension clears its Chrome-managed local storage.

The site allowlist is a user-managed list of registrable domains stored in local settings. It does not send browsing history anywhere; it only tells the extension which domains should auto-enable page capture. The optional all-sites host permission that enables this feature is requested explicitly and can be revoked from `chrome://extensions`.

The WXT development profile under `.wxt/chrome-data` may contain normal browser state. It is ignored by Git and must never be committed or attached to an issue.

## User control

AI analysis happens only after an explicit click. Users should not select confidential material for AI analysis. Removing the extension deletes its locally stored configuration; Anki cards already written to the user's collection remain under the user's control.

Context2Anki does not sell user data, use it for advertising, or use it for unrelated profiling. Third-party providers receive only the request data described above and process it under their own terms. Users can avoid AI processing by using single-word dictionary lookup only, and can remove locally stored settings by removing the extension or using the API key removal control.

Third-party services process requests under their own terms and privacy policies. See [Third-party services](docs/third-party-services.md).
