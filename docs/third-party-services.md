# Third-party Service Boundaries

Context2Anki talks directly from the extension background worker to external services. It has no relay server.

| Service | Endpoint boundary | Trigger | Data sent | Stored by Context2Anki |
| --- | --- | --- | --- | --- |
| Youdao Dictionary | `https://dict.youdao.com/jsonapi` | Selecting one word while Youdao is configured | Selected word | No dictionary response cache |
| Bing Dictionary | `https://cn.bing.com/dict/search` | Selecting one word while Bing is configured | Selected word | No dictionary response cache |
| Dictionary audio | Allowlisted Youdao or Bing audio path | Play audio or save a word with audio | Pronunciation identifier | Only the copy explicitly saved to the user's Anki media |
| DeepSeek | `https://api.deepseek.com/chat/completions` | Clicking the AI trigger while selected, or connection test | Selected text and nearby sentence | The single configured API key and model setting |
| OpenAI | `https://api.openai.com/v1/chat/completions` | Same, while selected | Selected text and nearby sentence | The single configured API key and model setting |
| Kimi | `https://api.moonshot.cn/v1/chat/completions` | Same, while selected | Selected text and nearby sentence | The single configured API key and model setting |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | Same, while selected | Selected text and nearby sentence | The single configured API key and model setting |
| AnkiConnect | Loopback HTTP only | Read configuration, setup, duplicate check, or add card | Reads local version/deck/Note Type/field metadata; sends explicit create, search, note, and media requests | Context2Anki stores the selected names and field mapping; Anki owns notes and media |

No third-party response or audio is committed to this repository. Dictionary selection is explicit in extension settings. Context2Anki does not query both providers, aggregate their responses, or silently fall back to a different dictionary; a provider failure is shown to the user so the saved Anki provenance remains accurate.

Provider failures are isolated behind `src/services/`; a future documented provider can extend the fixed provider definitions without changing selection capture or Anki card behavior.

Deck names, Note Type names, and field names read from AnkiConnect remain on the local machine and are never included in dictionary or AI requests.

Provider setup, permission behavior, and troubleshooting are documented in [AI provider configuration](ai-provider-configuration.md).

Before a Chrome Web Store or packaged public release, maintainers must verify the current provider terms. This document records the technical boundary; it is not a statement that an undocumented endpoint grants redistribution rights.
