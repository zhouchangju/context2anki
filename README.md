# Context2Anki

**English** | [简体中文](README.zh-CN.md)

A minimal Chrome extension for contextual English lookup and deliberate AI-to-Anki capture.

## MVP behavior

- Select one English word: automatically use the configured Youdao or Bing dictionary and show concise Chinese meanings.
- Select more than one word: show a compact AI trigger at the pointer-up position; the configured AI provider is called only after the icon is pressed.
- Keep the exact selected phrase or sentence visible as read-only original text while its AI meaning and learning notes remain editable.
- Add selected material to the configured Anki deck and Note Type through AnkiConnect; the default deck is `Context2Anki`.
- Store American pronunciation audio for single-word cards in Anki media.
- Record the selected dictionary on word notes with an Anki tag.
- Read existing Anki decks, Note Types, and fields, then map Context2Anki data without rewriting existing card templates.

## Requirements

- Chrome 120 or later
- Node.js 22 and npm
- Anki Desktop with AnkiConnect for card capture
- A personal API key for one supported AI provider: DeepSeek, OpenAI, Kimi, or Gemini

## Install from source

```bash
npm ci
npm run build
```

Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `.output/chrome-mv3`. Open the extension options to configure an AI provider and AnkiConnect.

## Anki configuration

With Anki Desktop running:

1. Open the extension options and click **读取 Anki**.
2. Select or enter a target deck and Note Type.
3. Map the required original-text and meaning fields; map optional audio, context, source, and deduplication fields as needed.
4. Click **创建 / 校验所选 Note Type**, then **保存设置**.

Existing Note Types are validated but never rewritten. If the selected deck or Note Type does not exist, the explicit setup action creates it. See the [Anki configuration guide](docs/anki-configuration.md) for field examples and duplicate behavior.

## Development

```bash
npm install
npm run dev
```

`npm run dev` is the development workflow: WXT opens a dedicated Chrome profile with the extension already installed. Saving code triggers hot updates for extension pages and quick reloads for content/background scripts, so there is no need to visit `chrome://extensions` after each edit. The dedicated profile is stored under `.wxt/chrome-data`, so its extension settings persist without changing your everyday Chrome profile.

Use the Chrome window opened by WXT for this automatic workflow. It is intentionally separate from your normal profile, so a manually loaded `.output/chrome-mv3` extension in everyday Chrome will not receive these updates.

To keep testing in your normal logged-in Chrome profile, start `npm run dev` and load `.output/chrome-mv3-dev` there once as an unpacked extension. Keep the dev command running; subsequent source edits are then served by the WXT dev server. Do not load `.output/chrome-mv3` for this workflow: that is a static production build and only changes when Chrome is manually reloaded.

For a production-style artifact, run `npm run build` followed by `npm run zip`. Load `.output/chrome-mv3` for the built unpacked extension, or use the generated ZIP for transfer.

The confirmed MVP scope is recorded in [docs/mvp-decision-record.md](docs/mvp-decision-record.md), with implementation details in [docs/architecture.md](docs/architecture.md). These two documents override conflicting assumptions in the dated v1.1 PRD and technical-design drafts.

## Documentation

- [Architecture](docs/architecture.md): runtime ownership, card model, and security boundaries.
- [AI provider configuration](docs/ai-provider-configuration.md): DeepSeek, OpenAI, Kimi, and Gemini setup, permissions, and troubleshooting.
- [Anki configuration](docs/anki-configuration.md): deck, Note Type, field mapping, creation, and duplicate behavior.
- [Floating UI and visual assets](docs/floating-ui.md): selection behavior, close rules, feedback states, and icon asset pipeline.
- [Manual testing checklist](docs/manual-testing.md): browser, AI, audio, and Anki acceptance checks.
- [MVP decision record](docs/mvp-decision-record.md): the product decisions that override the earlier v1.1 drafts.
- [Third-party service boundaries](docs/third-party-services.md): runtime requests, storage, and provider responsibilities.

The dated PRD, technical design, and reference analysis under `docs/2026.07.29-*` preserve the original planning and research context. They are not the source of truth for current behavior.

## Privacy

The extension reads only an active selection and its nearby sentence. It never sends a whole page, cookies, browsing history, or Anki collection content to the configured AI provider. The API key is stored locally in extension storage and is never synced. See [PRIVACY.md](PRIVACY.md) for the complete data-flow disclosure.

## Contributing and support

See [CONTRIBUTING.md](CONTRIBUTING.md), [SUPPORT.md](SUPPORT.md), [SECURITY.md](SECURITY.md), and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). CI runs `npm ci` and `npm run verify` for every push and pull request. Live AI provider, dictionary, audio, and AnkiConnect behavior remains part of the manual checklist because CI has no private credentials or desktop Anki instance.

## License

Source code and documentation are available under the [MIT License](LICENSE). Branding assets are excluded; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
