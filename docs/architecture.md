# Architecture

[简体中文](i18n/zh-CN/architecture.md) | **English**

Context2Anki is a Manifest V3 Chrome extension built with WXT, React, TypeScript, and Zod.

## Runtime flow

```text
Toolbar icon or context-menu toggle → activeTab script injection / page mode → selection → background service worker → provider / AnkiConnect
```

The background worker creates the page/selection context-menu item. On the first toolbar or context-menu click for a document, Chrome's `activeTab` grant lets it inject the packaged page-capture script into that tab; later clicks toggle the already-running script. The script keeps page-capture mode in document memory, so it is absent until the user acts, starts off again after navigation, and is never stored in user settings. Only while enabled does it capture the active selection, nearby sentence, title, and URL. It renders the floating card inside a Shadow DOM root so page CSS does not affect the extension UI.

The `_execute_action` command binds a global keyboard shortcut (`Ctrl+Shift+D`) to the same toolbar click, so the shortcut reuses the entire toggle path without a separate handler.

## Site allowlist

Allowlisted domains skip the manual toggle: `chrome.scripting.registerContentScripts` registers the same page-capture script against match patterns derived from `Settings.allowlistDomains`, so Chrome injects it on load and capture starts enabled. Domains are normalized to their registrable domain via `tldts` (`www.reddit.com` → `reddit.com`), so one entry covers all subdomains.

Dynamic registration is replayed on service-worker wake-up and on every `SAVE_OPTIONS`, because an evicted worker drops its registered scripts. The right-click menu item **将本站加入白名单** adds the current tab's registrable domain; when the all-sites optional permission is already granted it writes directly, otherwise it opens the options page with the domain pre-filled for a one-click confirmation—`chrome.permissions.request` cannot run in a service worker.

Because allowlisted pages are injected by the browser rather than by the toolbar-click path, the background worker also listens for `tabs.onUpdated` `complete` and sets the `ON` badge for allowlisted tabs so the toolbar reflects the enabled state.

- A single English word automatically calls the selected Youdao or Bing adapter.
- A multi-word selection shows an explicit AI trigger; only that click calls the configured AI provider.
- The background worker owns network requests, API keys, audio retrieval, AnkiConnect calls, and settings. Content scripts never read the API key.
- The compact AI trigger loads a packaged, web-accessible icon through `chrome.runtime.getURL`; it is not fetched from the page or a remote host.
- Disabling page capture clears the visible card and invalidates its active request ID; late provider responses cannot reopen it. A tab navigation also clears the toolbar `ON` badge.

## Floating UI lifecycle

The content UI positions the compact multi-word trigger at the drag end and clamps it to the viewport. Result cards choose the side of the selection with more vertical space, then cap their height to the available viewport.

The card stays open while the page scrolls or the pointer leaves it. It closes only when the user presses Escape, clicks outside the Shadow DOM UI, or makes a new selection. Network actions retain the existing surface and replace only the affected control with a spinner. Successful or duplicate Anki writes replace the add icon with a checkmark instead of rebuilding the card.

If Chrome reloads the extension while a page is open, the content script detects the invalidated extension context and offers a page refresh instead of exposing Chrome's raw error.

## Modules

- `src/domain/`: shared types, Zod schemas, escaping, and normalization. `allowlist.ts` normalizes hostnames to registrable domains and converts them to match patterns.
- `src/services/`: provider and storage boundaries. `ai.ts` normalizes the supported AI providers to one result contract. `storage.ts` persists `allowlistDomains` alongside other settings.
- `src/entrypoints/`: browser lifecycle and React UI. `background/allowlist-scripts.ts` keeps the dynamic content-script registration in sync with the allowlist.

## Dictionary selection

The saved `wordDictionaryId` selects exactly one provider for future word lookups. The background worker routes through `services/dictionary.ts`; the floating UI and Anki writer consume the same `LookupResult` shape regardless of provider. The experimental Wiktionary provider returns English definitions and can add Chinese translations through the user's Azure Translator resource. Pronunciation is an independent setting: Youdao audio or Azure Speech neural synthesis. This preserves the single-result product boundary instead of turning the card into a multi-dictionary aggregator.

## AI provider selection

Settings hold one `aiProviderId`, one API key, and one model ID. DeepSeek, OpenAI, Kimi, and Gemini use fixed HTTPS endpoints owned by the extension; webpage messages cannot supply request URLs. DeepSeek remains the backward-compatible default for settings saved before provider selection existed.

Only DeepSeek is an install-time host permission. The other provider origins are optional and requested from the settings page when the user saves or tests that provider.

See [AI provider configuration](ai-provider-configuration.md) for setup, switching semantics, and troubleshooting.

## Anki model

The options page reads `deckNames`, `modelNames`, and `modelFieldNames` from the user's local Anki collection. A saved Anki target contains:

- one deck name;
- one Note Type name;
- a mapping from Context2Anki's semantic fields to fields owned by that Note Type.

`Text` and `Meaning` are required mappings. Pronunciation, audio, notes, context, source metadata, timestamp, and the deduplication key are optional. Common Note Types such as `Basic` are inferred as `Text → Front` and `Meaning → Back`, but the user confirms the mapping before saving.

`setupAnki` does not modify an existing Note Type or its card templates. It only validates that the mapped fields exist. If the selected deck or Note Type does not exist, the explicit setup action creates it from the selected mapping.

Duplicate detection uses normalized selected text plus context when `UniqueKey` is mapped. Without that mapping, capture still works but extension-level exact duplicate detection is unavailable. Word notes receive a `dictionary-youdao`, `dictionary-bing`, or `dictionary-wiktionary` tag. Anki card templates are owned by the selected Note Type; Context2Anki does not select an individual card template when adding a note. See [Anki configuration](anki-configuration.md) for the user-facing mapping contract.

## Security boundaries

Dictionary and AI requests use allowlisted HTTPS endpoints. AnkiConnect is restricted to loopback HTTP addresses. Webpage, dictionary, and model output are treated as data and escaped before insertion into Anki fields. User emphasis in meaning and notes crosses the background boundary only as structured, allowlisted bold, color, and size marks; arbitrary HTML and CSS are not accepted.

The allowlist feature adds `http://*/*` and `https://*/*` as **optional** host permissions. They are not granted at install time; the user must explicitly approve a one-time prompt before any domain is auto-enabled. Granting them does not auto-enable capture everywhere—only domains explicitly added to the allowlist are injected. Other AI and Azure origins remain optional permissions requested from the settings page.
