# Third-party Notices

[简体中文](docs/i18n/zh-CN/third-party-notices.md) | **English**

## Source dependencies

Runtime dependencies are declared in `package.json`; their license metadata is retained in `package-lock.json`. Context2Anki's direct runtime dependencies currently declare the MIT license. Development tooling also includes Apache-2.0 and MPL-2.0 components.

ODH and Saladict informed product and browser-edge-case research. Context2Anki is a separate Manifest V3 implementation and does not intentionally copy their branding or bundled dictionary content. See `docs/2026.07.29-context2anki-reference-analysis.md`.

## Runtime services

Context2Anki does not bundle dictionary definitions or pronunciation audio. It requests them at runtime and uses them only for the user's lookup or personal Anki card. DeepSeek requests use the user's own API key.

Use of DeepSeek, Bing Dictionary, Youdao, Wiktionary, Anki, and AnkiConnect remains subject to their respective terms. This repository does not grant rights to third-party responses, audio, names, or trademarks. A public-source review completed on 2026-08-01 found no distribution authorization for the current Youdao and Bing consumer endpoints; see the [dictionary distribution review](docs/dictionary-distribution-review.md).

The experimental Wiktionary provider calls Wikimedia's documented REST endpoint and does not bundle its content. When configured, Azure Translator supplies Chinese translations and Azure Speech supplies neural pronunciation audio using the user's own resource keys. The applicable license and attribution requirements are determined by each provider and individual Wiktionary page; users redistributing generated cards must comply with them.

The Youdao and Bing dictionary and audio endpoints are unofficial public web endpoints, not a public API agreement. They are intended for single, user-initiated lookups; this extension does not batch, cache, aggregate, or redistribute their responses. A disclaimer cannot authorize automated access or content use. Store distribution requires written provider permission or migration to officially licensed APIs. See [Third-party service boundaries](docs/third-party-services.md).

## Branding

The MIT license covers the project source code and documentation, but does not grant trademark rights in the Context2Anki name or branding. Files under `public/icon/`, `docs/assets/`, and `docs/logo-candidates.*` are excluded from the MIT license unless separately stated.
