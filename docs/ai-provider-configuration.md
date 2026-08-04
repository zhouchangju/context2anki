# AI provider configuration

[简体中文](i18n/zh-CN/ai-provider-configuration.md) | **English**

Context2Anki uses one AI provider, one API key, and one model ID at a time. Phrase and sentence analysis is sent only after the user presses the AI trigger.

## Supported providers

| Provider | Default model ID | Network permission |
| --- | --- | --- |
| DeepSeek | `deepseek-v4-flash` | Included in the base extension permissions for backward compatibility |
| OpenAI | `gpt-5.6` | Requested when OpenAI settings are saved or tested |
| Kimi | `kimi-k2.6` | Requested when Kimi settings are saved or tested |
| Gemini | `gemini-3.6-flash` | Requested when Gemini settings are saved or tested |

Model IDs are editable because provider model catalogs change independently of the extension. If a default ID is no longer available to an account, replace it with an ID currently enabled for that provider.

## Configure a provider

1. Open the extension options page.
2. Select **DeepSeek**, **OpenAI**, **Kimi**, or **Gemini** under **AI 模型**.
3. Confirm or edit the model ID.
4. Enter an API key issued by that provider.
5. Click **保存设置**.
6. For OpenAI, Kimi, or Gemini, accept the provider-specific Chrome host permission request.
7. Click **测试连接** after the settings are saved.

Changing the provider replaces the single saved API key. Context2Anki does not retain multiple provider accounts or model profiles. Switching providers therefore requires entering the new provider's key.

Use **清除 API Key** to remove the currently saved key from extension storage.

For DeepSeek account registration, API key creation, balance, and first connection testing, follow [Get and configure a DeepSeek API key](deepseek-api-setup.md).

## Request and response boundary

The background service worker owns all AI network requests. Content scripts cannot read API keys or supply request URLs.

Each request contains:

- the selected text;
- its nearby sentence context;
- the configured model ID;
- instructions to return one JSON object containing `meaning` and up to three `notes`.

Context2Anki does not send the full page, cookies, browsing history, or Anki collection data. All supported providers are normalized to the same validated result shape before the floating card or Anki writer receives the response.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| The settings page asks to save before testing | Save the selected provider, model ID, and key first |
| Chrome denies the provider permission | Save again and approve access to that provider's exact API origin |
| API Key is rejected | Create or copy a key from the selected provider and replace the saved key |
| HTTP 400 or 404 | Confirm that the model ID exists and is enabled for the account |
| HTTP 429 | Wait for the provider's rate limit to reset |
| Invalid or incomplete response | Retry once; if it persists, choose another model ID supported by the same provider |

Automated tests verify endpoint selection, request shape, response parsing, settings compatibility, and error mapping without using live credentials. Real connectivity remains a manual check because API keys are never stored in the repository or CI.

## Dictionary translation and pronunciation

Wiktionary returns English definitions. To add Chinese translations, enter an Azure Translator resource key and region under **词典、翻译与发音**. The extension uses Azure's Dictionary Lookup endpoint first and falls back to ordinary text translation when the dictionary has no entry.

Pronunciation is independent of the dictionary selection. Choose **Azure Speech 神经语音** and enter a Speech resource key, region, and voice, or choose **有道发音** to use the existing Youdao audio path. Azure host permissions are requested only when the corresponding key is configured and saved. Keys remain in local extension storage and are never sent to content scripts.

For a first-time Azure setup, follow [Configure Azure translation and pronunciation](azure-services-setup.md). It walks through the Azure Portal choices, the `East Asia` to `eastasia` region mapping, the `KEY 1` location, Chrome permissions, and common errors.
