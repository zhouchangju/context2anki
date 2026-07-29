# Context2Anki

A personal Chrome extension for fast English lookup and deliberate AI-to-Anki capture.

## MVP behavior

- Select one English word: automatically look it up in Youdao and show concise Chinese meanings.
- Select more than one word: show an **AI 解析** button; DeepSeek is only called after the button is pressed.
- Add selected material to `10-Active::English::Language-Repair` through AnkiConnect.
- Store American pronunciation audio for single-word cards in Anki media.

## Development

```bash
npm install
npm run dev
```

`npm run dev` is the development workflow: WXT opens a dedicated Chrome profile with the extension already installed. Saving code triggers hot updates for extension pages and quick reloads for content/background scripts, so there is no need to visit `chrome://extensions` after each edit. The dedicated profile is stored under `.wxt/chrome-data`, so its extension settings persist without changing your everyday Chrome profile.

Use the Chrome window opened by WXT for this automatic workflow. It is intentionally separate from your normal profile, so a manually loaded `.output/chrome-mv3` extension in everyday Chrome will not receive these updates.

To keep testing in your normal logged-in Chrome profile, start `npm run dev` and load `.output/chrome-mv3-dev` there once as an unpacked extension. Keep the dev command running; subsequent source edits are then served by the WXT dev server. Do not load `.output/chrome-mv3` for this workflow: that is a static production build and only changes when Chrome is manually reloaded.

For a production-style artifact, run `npm run build` followed by `npm run zip`. Load `.output/chrome-mv3` for the built unpacked extension, or use the generated ZIP for transfer.

The confirmed MVP scope is recorded in [docs/mvp-decision-record.md](docs/mvp-decision-record.md); it overrides conflicting assumptions in the earlier design drafts.

## Documentation

- [Architecture](docs/architecture.md): runtime ownership, card model, and security boundaries.
- [Floating UI and visual assets](docs/floating-ui.md): selection behavior, close rules, feedback states, and icon asset pipeline.
- [Manual testing checklist](docs/manual-testing.md): browser, AI, audio, and Anki acceptance checks.
- [MVP decision record](docs/mvp-decision-record.md): the product decisions that override the earlier v1.1 drafts.

## Privacy

The extension reads only an active selection and its nearby sentence. It never sends a whole page, cookies, browsing history, or Anki collection content to DeepSeek. The API key is stored locally in extension storage and is never synced.
