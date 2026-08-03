# Configure Azure translation and pronunciation

[简体中文](i18n/zh-CN/azure-services-setup.md) | **English**

Context2Anki can use Azure Translator to add Chinese meanings to Wiktionary results and Azure Speech neural voices to pronounce words. You can configure either service independently.

If you only want to try Chinese meanings, create a Translator resource first. Pronunciation continues to work through Youdao until Azure Speech is configured.

## Prepare an Azure account

1. If you do not have an Azure subscription, start with the [Azure free account](https://azure.microsoft.com/free/).
2. Sign in to the [Azure Portal](https://portal.azure.com/).
3. Your Azure subscription owns the resulting usage and charges. If the resource form offers an `F0` free tier, use it for initial testing; verify current quota and pricing in the Portal.

## 1. Create a Translator resource

### Pick the correct service

In Azure Portal, choose **Create a resource** and search for `Translator`. Select:

- Name: `Translator` or `Azure Translator`
- Publisher: `Microsoft`
- Type: Azure service / single-service Translator

Do not select third-party Marketplace products such as `AI Easy Translator`, `Jint Translator`, or SaaS translator applications.

You can also open [Create an Azure Translator resource](https://portal.azure.com/#create/Microsoft.CognitiveServicesTextTranslation) directly.

### Fill the resource form

1. Subscription: choose your Azure subscription.
2. Resource group: create one such as `Context2Anki`, or reuse an existing group.
3. Region: choose **East Asia**.
4. Name: use a unique name such as `Context2Anki-Translator`.
5. Pricing tier: choose `F0` for testing when it is available.
6. Select **Review + create**, then **Create**.

This extension currently sends a regional Translator key, so use a geographic region and enter its region identifier in the extension. Do not choose `Global` unless you have confirmed that the client is configured for a global resource.

### Copy the key

After deployment:

1. Select **Go to resource**.
2. Open **Resource Management → Keys and Endpoint**.
3. Copy `KEY 1`.

Enter the following in the extension:

```text
Dictionary: Wiktionary
Azure Translator Key: paste KEY 1
Translator Region: eastasia
```

## 2. Create a Speech resource

### Pick the correct service

In Azure Portal, choose **Create a resource**, search for `speech` or `语音`, and enable **Azure services only** at the top of the results. Select:

- Name: `Speech` / `语音`
- Publisher: `Microsoft`
- Type: `Azure Service`

Do not select third-party SaaS products such as `Canary Speech`, `Speech AI`, or `BitFractal Text to Speech`.

### Fill the resource form

1. Subscription: choose your Azure subscription.
2. Resource group: preferably reuse `Context2Anki`.
3. Region: choose **East Asia**.
4. Name: use a unique name such as `Context2Anki-Speech`.
5. Pricing tier: choose `F0` for testing when it is available.
6. Select **Review + create**, then **Create**.

### Copy the key

After deployment:

1. Select **Go to resource**.
2. Open **Resource Management → Keys and Endpoint**.
3. Copy `KEY 1`.

Enter the following in the extension:

```text
Pronunciation: Azure Speech neural voice
Azure Speech Key: paste KEY 1
Speech Region: eastasia
Voice: en-US-JennyNeural
```

The Speech region must match the region of the Speech resource. For English words, `en-US-JennyNeural` is a good first voice; the extension offers other neural voices as well.

## 3. Save the extension settings

1. Open the Context2Anki options page.
2. In **词典、翻译与发音**, enter the keys and regions above.
3. Select **保存设置**.
4. Approve the optional Azure host permissions if Chrome asks.
5. Reload the extension and refresh the English webpage.
6. Select an English word to test the Chinese meaning and pronunciation.

For the first test, configure Translator first and verify Chinese meanings before adding Speech. This makes failures easier to isolate.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No Chinese meaning | Select `Wiktionary`, provide the Translator key, and enter `eastasia` |
| It still uses Youdao | Select Azure Speech neural voice and provide the Speech key and region |
| `401` / `403` | Check the copied key and make sure the key and region belong to the same resource |
| `429` | Check quota or rate limits in Azure and retry later |
| Chrome permission denied | Save the settings again and approve the Azure Translator or Speech permission |
| You do not want Azure Speech | Switch pronunciation back to Youdao; no Speech key is needed |

## Security and cost reminders

- Enter keys only in the extension options. Never post them in chat, screenshots, GitHub, or a repository.
- Keys are stored in local Chrome extension storage and are not written to project files.
- Translator and Speech have separate resources and quotas; one free quota does not cover the other service.
- Set a budget and cost alerts in Azure Cost Management.
- Deleting a resource does not change the code, but requests using that resource will stop working.

Official references:

- [Create an Azure Translator resource](https://learn.microsoft.com/en-us/azure/ai-services/translator/how-to/create-translator-resource)
- [Azure Speech text to speech](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-started-text-to-speech)
- [Azure Speech regions](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/regions)
