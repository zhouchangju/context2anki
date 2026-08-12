# Context2Anki User Guide

Context2Anki is not another always-on dictionary popup. It is a small reading-to-memory workflow:

1. Select one English word for a quick dictionary lookup.
2. Select a phrase or sentence when the surrounding context matters.
3. Ask AI only when you choose to, edit the result, and save it to your own Anki note.

<table>
  <tr>
    <th width="33%">01 · Enable this page</th>
    <th width="33%">02 · Select English</th>
    <th width="33%">03 · Edit and save to Anki</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="assets/quick-start/01-enable-page.png" width="250" alt="Context2Anki toolbar icon with the ON badge" /></td>
    <td align="center" valign="top"><img src="assets/quick-start/02-select-english.png" width="250" alt="English text selected on a webpage" /></td>
    <td align="center" valign="top"><img src="assets/quick-start/03-edit-and-save.png" width="250" alt="Context2Anki card ready to be edited and saved to Anki" /></td>
  </tr>
</table>

## Why this exists when there are already many lookup extensions

Most lookup extensions optimize for the first half of the task: show a definition quickly. Context2Anki is designed for the second half, where a learner decides whether a phrase is worth remembering and turns that moment into a useful, reviewable note.

Its distinguishing choices are:

- **Context before explanation**: the selected phrase and nearby sentence stay visible, so an AI explanation has a reading context instead of an isolated translation.
- **AI on demand**: single-word lookups do not spend an AI request; phrase and sentence analysis happens only after an explicit click.
- **Human-in-the-loop cards**: meaning and learning notes remain editable before saving.
- **Your Anki structure**: existing decks, Note Types, fields, and templates are read and mapped; existing templates are not rewritten.
- **Small, local-first boundary**: the extension sends the selected text and nearby context, not the whole page, and keeps the API key in local extension storage.

The product is intentionally not a full-page translator, scraper, AnkiWeb synchronizer, or automatic card generator. Its job is to make one good card from one meaningful reading moment.

## Three-minute setup

### 1. Install the extension

Until Context2Anki is available through the Chrome Web Store, install it from a GitHub Release:

1. Open the [latest GitHub Release](https://github.com/zhouchangju/context2anki/releases/latest), expand **Assets**, and download `context2anki-X.Y.Z-chrome.zip`. The automatically generated **Source code** archives are not installable extension packages.
2. Extract the ZIP to a folder you plan to keep. Confirm that `manifest.json` is directly inside the folder you will select; Chrome continues loading the unpacked extension from that location.
3. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the extracted folder.

Do not select the ZIP itself, and do not delete or move the extracted folder after loading it. For a source checkout, follow the development setup in the main [README](../README.md).

### 2. Prepare Anki (optional for lookup, required for saving)

Start Anki Desktop and install [AnkiConnect](https://ankiweb.net/shared/info/2055492159) using add-on code `2055492159`. Keep Anki running while configuring the extension.

### 3. Configure the extension

Open the options page. The first-install page explains the same flow:

- Save an AI provider and model only if you want phrase/sentence analysis.
- Click **Read Anki**, select a target deck and Note Type, then map the required original-text and meaning fields.
- Click **Create / validate selected Note Type**, then **Save settings**.

For DeepSeek account registration, API key creation, balance, and connection testing, follow [Get and configure a DeepSeek API key](deepseek-api-setup.md).

The default Context2Anki deck and Note Type can be created explicitly. Existing Note Types are validated but not rewritten.

To add Chinese meanings to Wiktionary or use Azure Speech neural pronunciation, follow [Azure service setup](azure-services-setup.md) to create the corresponding resource, then enter its key and region under **词典、翻译与发音**. You can skip Azure and use Youdao pronunciation for a first lookup-only test.

### 4. Use it on a page

Open an English webpage and click the Context2Anki toolbar icon. The badge must show `ON` for the current page.

- Select one English word: the dictionary card opens automatically.
- Select a phrase or sentence: click the Context2Anki AI trigger to analyze it.
- Edit the meaning or learning notes if needed. Select text to make it bold, change its size or color, or clear formatting before saving.
- Click `+` to save the card to Anki.

The page toggle resets after navigation or refresh. This keeps capture explicit and prevents accidental lookups on every page.

## Sites you read often: the allowlist

If you always enable capture on certain sites (for example Reddit), add them to the allowlist so capture turns on automatically when the page loads.

- **From the options page**: under **04 · 白名单网站与快捷键**, enter a registrable domain such as `reddit.com` and click **加入白名单**. The first add requests a one-time optional permission to access all sites; only allowlisted domains are auto-enabled, other sites are unaffected.
- **From the right-click menu**: on any http(s) page, right-click and choose **Context2Anki：将本站加入白名单**. The current site's registrable domain is added directly when the optional permission is already granted; otherwise the options page opens with the domain pre-filled for a one-click confirmation.

All subdomains of an allowlisted domain are covered: adding `reddit.com` also covers `www.reddit.com`, `old.reddit.com`, and so on. Manage the list—add or remove entries—from the same options section.

## Keyboard shortcut

Use `Ctrl+Shift+D` (Mac: `⌃+Shift+D`) to toggle page capture on the current tab. It is equivalent to clicking the toolbar icon and shows the same on/off notice. Reassign it at `chrome://extensions/shortcuts`; the options page links there and warns if no shortcut is bound.

## What is sent where

| Action | Data sent | Destination |
| --- | --- | --- |
| Single-word lookup | Selected word | The selected Youdao, Bing, or Wiktionary endpoint; optionally Azure Translator |
| Pronunciation | Selected word | Youdao audio or Azure Speech, according to the selected provider |
| Phrase/sentence AI | Selected text and nearby sentence | The configured AI provider, after the explicit AI click |
| Read Anki | Deck, Note Type, and field names | Local AnkiConnect only |
| Save card | Edited card, context, title, and URL | Local AnkiConnect only |

The extension does not send the full page, cookies, browsing history, or Anki collection to the AI provider. See [Privacy](../PRIVACY.md) and [Third-party service boundaries](third-party-services.md).

## Common questions

### Nothing happens when I select text

Click the toolbar icon on that page and confirm the `ON` badge. The toggle is per page and resets after navigation.

### Do I need an AI API key for word lookup?

No. Dictionary lookup works without AI. An API key is needed for phrase/sentence analysis. For DeepSeek, follow [Get and configure a DeepSeek API key](deepseek-api-setup.md).

### Why does Anki not appear in the options page?

Start Anki Desktop, check that AnkiConnect is installed, then click **Read Anki** again. The default address is `http://127.0.0.1:8765`.

### Will this modify my existing Note Type?

No. Existing fields and card templates are read and validated. Only an explicit setup action creates a new deck or Note Type.

### Can I use a cloud AnkiConnect server?

No. The extension intentionally accepts only loopback `127.0.0.1` or `localhost` addresses.

### How does the allowlist permission work?

Auto-enabling capture on load requires the extension to hold host permission for those origins. The first add requests an optional all-sites permission so that any domain you add later works without another prompt. Granting it does **not** enable capture everywhere—only domains in your allowlist are auto-injected. The permission is optional and can be revoked from `chrome://extensions` → Details.

### The keyboard shortcut does nothing

The default `Ctrl+Shift+D` is only auto-assigned on first install. If you loaded the extension as an unpacked package or the shortcut was taken by another extension, open `chrome://extensions/shortcuts` and assign it manually. The options page detects an unassigned shortcut and links to that page.
