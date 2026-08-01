# Contributing

[简体中文](docs/i18n/zh-CN/contributing.md) | **English**

Context2Anki welcomes focused fixes that preserve its minimal reading-to-Anki workflow.

## Local setup

Requirements: Node.js 22+, npm, Chrome 120+, and optionally Anki Desktop with AnkiConnect.

```bash
npm ci
npm run dev
```

Use the Chrome profile opened by WXT. Configure a personal DeepSeek API key only when manually testing AI behavior.

## Before submitting

```bash
npm run verify
```

Add a Vitest regression test for logic-level bugs. DeepSeek and AnkiConnect tests must not require live credentials. Floating-card changes should include before/after screenshots and the relevant checks from `docs/manual-testing.md`.

Keep pull requests narrow and use Conventional Commit-style titles such as `fix: anchor trigger to pointer end`. Explain user-visible behavior, permission or data-flow changes, and what remains manually tested.

Do not commit `.wxt/`, `.env`, API keys, browser data, Anki collections, or third-party dictionary/audio content.
