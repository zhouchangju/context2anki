# Privacy

[简体中文](docs/i18n/zh-CN/privacy.md) | **English**

Context2Anki has no telemetry, analytics, advertising, account system, or remote project server.

## Data processed

- Selecting one word sends that word only to the configured Youdao or Bing dictionary. Context2Anki does not query both providers for one selection. Playing or saving its pronunciation requests the corresponding audio from that same provider.
- Clicking the AI trigger sends the selected text and its nearby sentence to the configured AI provider: DeepSeek, OpenAI, Kimi, or Gemini. Context2Anki does not send the full page, cookies, browsing history, or Anki collection.
- Opening the Anki configuration reads deck names, Note Type names, and field names from the user's loopback AnkiConnect instance. This metadata is not sent to any remote service.
- Adding a card sends the edited result, context, source title, and source URL to the user's local AnkiConnect instance.

## Local storage

The configured AI API key and extension settings—including the selected provider, model, Anki deck, Note Type, and field mapping—are stored in `chrome.storage.local`, restricted to trusted extension contexts. They are not synced by Context2Anki. Removing the extension clears its Chrome-managed local storage.

The WXT development profile under `.wxt/chrome-data` may contain normal browser state. It is ignored by Git and must never be committed or attached to an issue.

## User control

AI analysis happens only after an explicit click. Users should not select confidential material for AI analysis. Removing the extension deletes its locally stored configuration; Anki cards already written to the user's collection remain under the user's control.

Third-party services process requests under their own terms and privacy policies. See [Third-party services](docs/third-party-services.md).
