# Get and configure a DeepSeek API key

[简体中文](i18n/zh-CN/deepseek-api-setup.md) | **English**

Context2Anki uses your own DeepSeek Platform API key for phrase and sentence analysis. Single-word dictionary lookup does not require this key.

> Verified against the official DeepSeek Platform and API documentation on 2026-08-04. Account screens, model availability, and pricing can change; use the linked official pages as the current source of truth.

> **Distribution boundary:** Section 2.4 of the current DeepSeek Open Platform Terms says API keys must be protected and must not be exposed in browser or other client code. Context2Anki currently stores a user-supplied key in Chrome extension local storage and calls DeepSeek from its background service worker. The public terms do not clarify whether this local BYOK extension pattern is acceptable. This guide documents the current personal-use setup; it is not evidence of DeepSeek authorization for public browser-extension distribution. Obtain written confirmation or use a user-controlled backend before representing the integration as approved for public distribution.

## 1. Create a DeepSeek API key

1. Open the [DeepSeek Platform](https://platform.deepseek.com/) and sign up or sign in.
2. Open [API Keys](https://platform.deepseek.com/api_keys). If the page redirects to sign-in, finish authentication and open the link again.
3. Create a new API key and copy it for use in Context2Anki.

Treat the key like a password. Do not put it in Git, screenshots, bug reports, shared documents, or chat messages. If a key is exposed, replace it from the DeepSeek Platform API Keys page.

## 2. Check API balance and current pricing

DeepSeek API usage is metered by tokens. According to the official pricing documentation, charges are deducted from topped-up balance or granted balance.

- Check the [current models and pricing](https://api-docs.deepseek.com/quick_start/pricing/).
- Add funds on the official [Top Up](https://platform.deepseek.com/top_up) page if the account has no available balance.

Do not copy a price into long-lived setup notes without checking the official page again. DeepSeek may change models, prices, limits, or promotional balance independently of Context2Anki.

## 3. Configure Context2Anki

1. Open the Context2Anki options page.
2. Under **AI 模型**, select **DeepSeek**.
3. Keep `deepseek-v4-flash` for the first test, or enter another model ID currently enabled for your DeepSeek account. At the verification date, the official model page lists `deepseek-v4-flash` and `deepseek-v4-pro`.
4. Paste the API key into **API Key**.
5. Click **保存设置**.
6. Click **测试连接**.

Context2Anki uses DeepSeek's OpenAI-compatible base URL, `https://api.deepseek.com`. You do not need to enter an endpoint URL.

## 4. Test phrase or sentence analysis

1. Open an English webpage and click the Context2Anki toolbar icon until its badge shows `ON`.
2. Select a phrase or sentence.
3. Click the floating AI trigger.
4. Confirm that an editable meaning and learning notes appear.

The AI request contains the selected text and its nearby sentence context. It does not contain the whole page, cookies, browsing history, or Anki collection data.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Connection test asks you to save first | Save the provider, model ID, and API key before testing |
| HTTP `401` | The API key is missing, invalid, disabled, or copied incorrectly; create or copy a valid key from DeepSeek Platform |
| HTTP `402` | The DeepSeek account has insufficient API balance; check the account and Top Up page |
| HTTP `400` or `404` | Confirm that the model ID appears in the current official model list and is enabled for the account |
| HTTP `429` | Requests exceeded the current account concurrency or rate boundary; wait and retry |
| The key was exposed | Replace it from the DeepSeek Platform API Keys page and update Context2Anki |

Use **清除 API Key** in Context2Anki to remove the saved key from extension storage. The key is stored in `chrome.storage.local`, is not synced, and is never committed to this repository or used in CI.

## Official DeepSeek references

- [API Keys](https://platform.deepseek.com/api_keys)
- [Your First API Call](https://api-docs.deepseek.com/)
- [Models and pricing](https://api-docs.deepseek.com/quick_start/pricing/)
- [API error codes](https://api-docs.deepseek.com/quick_start/error_codes/)
- [DeepSeek Open Platform Terms of Service](https://cdn.deepseek.com/policies/en-US/deepseek-open-platform-terms-of-service.html)
