# Context2Anki

**[English](README.md)** | [简体中文](README.zh-CN.md)

Turn one meaningful reading moment into an Anki card.

Context2Anki is a Chrome extension for contextual English lookup and deliberate AI-to-Anki capture. Select a word for a fast dictionary lookup; select a phrase or sentence when context matters; ask AI only when you choose to; edit the result; save it to your own Anki structure.

<table>
  <tr>
    <th width="33%">01 · Enable this page</th>
    <th width="33%">02 · Select English</th>
    <th width="33%">03 · Edit and save to Anki</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/assets/quick-start/01-enable-page.png" width="250" alt="Context2Anki toolbar icon with the ON badge" /></td>
    <td align="center" valign="top"><img src="docs/assets/quick-start/02-select-english.png" width="250" alt="English text selected on a webpage" /></td>
    <td align="center" valign="top"><img src="docs/assets/quick-start/03-edit-and-save.png" width="250" alt="Context2Anki card ready to be edited and saved to Anki" /></td>
  </tr>
</table>

## Why another lookup extension?

I built Context2Anki for a simple reason: learning English takes a lot of comprehensible input, and real comprehension often depends on context.

While reading, I often recognize every word and understand the dictionary definitions, yet still cannot tell exactly what the writer means. A traditional dictionary is good at telling me what a word usually means. It is not always as good at telling me what that word or expression means in the sentence in front of me.

That is where AI helps: it can explain a selection together with the current sentence and its nearby context. But understanding something once is not enough. I would look up an expression, feel that I understood it, and then forget it a few days later. So I connected the extension to Anki. Sentences found in real reading can become cards and, through later review, gradually become expressions I actually know.

That is why I made Context2Anki even though plenty of lookup and translation tools already exist. It is meant to answer not only “What does this mean here?” but also “How can I make sure I still remember it later?”

## 3-minute quick start

### For users

Until Context2Anki is available through the Chrome Web Store, install the GitHub Release as an unpacked extension:

1. Open the [latest GitHub Release](https://github.com/zhouchangju/context2anki/releases/latest). Under **Assets**, download `context2anki-X.Y.Z-chrome.zip`—not either of the automatically generated **Source code** archives.
2. Extract the ZIP to a folder you plan to keep. The selected folder should directly contain `manifest.json`; Chrome loads the extension from this folder, so do not delete it after installation.
3. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select that extracted folder.
4. Start Anki Desktop and install [AnkiConnect](https://ankiweb.net/shared/info/2055492159) with add-on code `2055492159` if you want to save cards.
5. Open Context2Anki options. Save an AI provider only if you want phrase/sentence analysis; dictionary lookup works without an AI key. For DeepSeek, follow [Get and configure a DeepSeek API key](docs/deepseek-api-setup.md).
6. Click **Read Anki**, select a deck and Note Type, map at least the original-text and meaning fields, then click **Create / validate** and **Save settings**.
7. Open an English webpage, click the Context2Anki toolbar icon until the badge shows `ON`, and select text.

Single words open the dictionary card automatically. Phrases and sentences show an AI trigger; click it, edit the result if needed, and click `+` to save to Anki.

### For developers

Requirements: Node.js 22+, npm, and Chrome 120+.

```bash
npm ci
npm run dev
```

`npm run dev` opens a dedicated Chrome profile. For a production artifact:

```bash
npm run verify
npm run zip
```

The generated ZIP is suitable for a GitHub Release or for loading as an unpacked extension after extraction. See [CONTRIBUTING.md](CONTRIBUTING.md) for focused changes and testing expectations.

## What the extension does

- Select one English word: query the configured Youdao, Bing, or experimental Wiktionary provider and show concise definitions. Wiktionary results can be supplemented with Chinese translations from Azure Translator.
- Select multiple words: show a compact AI trigger at the pointer-up position; no AI request happens until the trigger is clicked.
- Keep the exact selected phrase or sentence visible as read-only original text while meaning and learning notes remain editable.
- Add the edited result to the configured Anki deck and Note Type through local AnkiConnect.
- Play and store pronunciation from either the current Youdao audio endpoint or an Azure Speech neural voice.
- Record the selected dictionary on word notes with an Anki tag.
- Read existing Anki decks, Note Types, and fields without rewriting existing card templates.

## Documentation

- [User guide](docs/user-guide.md): positioning, setup, workflow, data boundaries, and FAQ.
- [DeepSeek API setup](docs/deepseek-api-setup.md): account, API key, balance, extension configuration, and troubleshooting.
- [Azure service setup](docs/azure-services-setup.md): Translator meanings, Speech neural voices, keys, regions, and common mistakes.
- [AI provider configuration](docs/ai-provider-configuration.md): supported providers, model IDs, permissions, and troubleshooting.
- [Anki configuration](docs/anki-configuration.md): deck, Note Type, field mapping, creation, and duplicate behavior.
- [Floating UI and visual assets](docs/floating-ui.md): selection behavior, close rules, feedback states, and icon asset pipeline.
- [Privacy](PRIVACY.md): data flow, local storage, and user control.
- [Third-party service boundaries](docs/third-party-services.md): runtime requests and provider responsibilities.
- [Changelog](CHANGELOG.md): curated user-visible changes for each version.
- [Chrome Web Store publishing notes](docs/chrome-web-store.md): release checklist and permission review items.
- [Manual testing checklist](docs/manual-testing.md): browser, AI, audio, and Anki acceptance checks.
- [Contributing](CONTRIBUTING.md), [support](SUPPORT.md), [security](SECURITY.md), and [code of conduct](CODE_OF_CONDUCT.md).

The dated planning documents under `docs/2026.07.29-*` preserve project history. [docs/architecture.md](docs/architecture.md) and [docs/mvp-decision-record.md](docs/mvp-decision-record.md) describe current behavior.

## Privacy and permissions

Context2Anki has no telemetry, analytics, advertising, account system, or remote project server. It reads the active selection and nearby sentence only. It does not send a whole page, cookies, browsing history, or Anki collection content to the configured AI provider. API keys are stored in `chrome.storage.local` and are never synced.

Dictionary and audio requests use third-party endpoints at runtime. See [PRIVACY.md](PRIVACY.md) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) before distributing a build.

## License

Source code and documentation are available under the [MIT License](LICENSE). Branding assets are separately reserved; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
