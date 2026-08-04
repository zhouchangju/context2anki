# Third-party Service Boundaries

[简体中文](i18n/zh-CN/third-party-services.md) | **English**

Context2Anki talks directly from the extension background worker to external services. It has no relay server.

| Service | Endpoint boundary | Trigger | Data sent | Stored by Context2Anki |
| --- | --- | --- | --- | --- |
| Youdao Dictionary | `https://dict.youdao.com/jsonapi` | Selecting one word while Youdao is configured | Selected word | No dictionary response cache |
| Bing Dictionary | `https://cn.bing.com/dict/search` | Selecting one word while Bing is configured | Selected word | No dictionary response cache |
| Wiktionary | `https://en.wiktionary.org/api/rest_v1/page/definition/{word}` | Selecting one word while Wiktionary is configured | Selected word | No dictionary response cache |
| Azure Translator | `https://api.cognitive.microsofttranslator.com/Dictionary/Lookup` and `/translate` | Selecting one word while an Azure Translator Key is configured | Selected word | No translation response cache |
| Dictionary audio | Allowlisted Youdao audio path, when Youdao pronunciation is selected | Play audio or save a word with audio | Selected word or pronunciation identifier | Only the copy explicitly saved to the user's Anki media |
| Azure Speech | `https://{region}.tts.speech.microsoft.com/cognitiveservices/v1` | Play audio or save a word with Azure Speech selected | Selected word | Only the synthesized copy explicitly saved to the user's Anki media |
| DeepSeek | `https://api.deepseek.com/chat/completions` | Clicking the AI trigger while selected, or connection test | Selected text and nearby sentence | The single configured API key and model setting |
| OpenAI | `https://api.openai.com/v1/chat/completions` | Same, while selected | Selected text and nearby sentence | The single configured API key and model setting |
| Kimi | `https://api.moonshot.cn/v1/chat/completions` | Same, while selected | Selected text and nearby sentence | The single configured API key and model setting |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | Same, while selected | Selected text and nearby sentence | The single configured API key and model setting |
| AnkiConnect | Loopback HTTP only | Read configuration, setup, duplicate check, or add card | Reads local version/deck/Note Type/field metadata; sends explicit create, search, note, and media requests | Context2Anki stores the selected names and field mapping; Anki owns notes and media |

No third-party response or audio is committed to this repository. Dictionary selection is explicit in extension settings. Context2Anki does not query both providers, aggregate their responses, or silently fall back to a different dictionary; a provider failure is shown to the user so the saved Anki provenance remains accurate.

Provider failures are isolated behind `src/services/`; a future documented provider can extend the fixed provider definitions without changing selection capture or Anki card behavior.

Deck names, Note Type names, and field names read from AnkiConnect remain on the local machine and are never included in dictionary or AI requests.

Provider setup, permission behavior, and troubleshooting are documented in [AI provider configuration](ai-provider-configuration.md).

For DeepSeek account and key setup—and the current uncertainty around DeepSeek's client-side API key restriction—see [Get and configure a DeepSeek API key](deepseek-api-setup.md).

For first-time Azure resource setup, see [Configure Azure translation and pronunciation](azure-services-setup.md), which lists the Microsoft services to select in the Portal and where to retrieve the keys.

## Open dictionary experiment

The Wiktionary provider uses the official Wikimedia REST endpoint and returns English definitions. When configured, Azure Translator adds Chinese dictionary translations. Pronunciation is selected independently: Youdao uses its current audio endpoint, while Azure Speech uses the selected neural voice. Wiktionary content is available under the licenses shown by Wikimedia and individual source pages. If a user redistributes cards containing Wiktionary text, the user is responsible for preserving the applicable attribution and share-alike notices.

## Unofficial dictionary and audio endpoints

The Youdao dictionary response, the Bing dictionary page, and the Youdao or Bing pronunciation audio paths used by Context2Anki are unofficial public web endpoints. They are not offered under a public API agreement, and Context2Anki does not bundle dictionary definitions or audio in this repository.

- These endpoints are intended for single, user-initiated lookups while reading. Context2Anki does not batch, cache, aggregate, or redistribute their responses.
- The audio saved to Anki media is the copy the user explicitly captured for a personal card. The repository grants no rights to third-party responses, audio, names, or trademarks.
- Commercial use, redistribution, or large-scale automated querying of these endpoints requires the user or distributor to obtain authorization from the provider first. Provider terms may restrict or prohibit such use regardless of this extension.

A public-source review completed on 2026-08-01 found no distribution authorization for the current consumer endpoints. A disclaimer does not create that authorization. Do not ship these endpoints in a Chrome Web Store build unless the provider grants written permission; otherwise migrate to the documented Youdao Dictionary API and an officially licensed Microsoft dictionary/speech service. See [Dictionary distribution review](dictionary-distribution-review.md).
