# Manual Testing Checklist

[简体中文](i18n/zh-CN/manual-testing.md) | **English**

Run `npm run verify` before this checklist. Use `npm run dev` for fast iteration, or load `.output/chrome-mv3` after a production build.
Field semantics and expected creation behavior are documented in [Anki configuration](anki-configuration.md).
Provider setup and permission behavior are documented in [AI provider configuration](ai-provider-configuration.md).

## Setup

1. Open the extension options page.
2. Select an AI provider, enter its API key and model ID, then save. For OpenAI, Kimi, or Gemini, accept the provider-specific host permission prompt.
3. Click the provider-specific **测试连接** action. Repeat for each provider for which test credentials are available.
4. Choose **有道词典**, save, then repeat the reading check later with **必应词典**.
5. Open Anki Desktop with AnkiConnect enabled, then click **读取 Anki**.
6. Select a target deck and Note Type. Confirm the required `原文` and `释义` field mappings.
7. Click **创建 / 校验所选 Note Type**, then click **保存设置**.

## Reading flow

- On a newly opened or refreshed page, select a word and a phrase: neither a card nor an AI trigger should appear, and no provider request should be made.
- Click the pinned Context2Anki toolbar icon: confirm a temporary `本页划词已开启` notice and an `ON` badge. Use the right-click page or selection menu item to turn it off and confirm the badge clears.
- With each dictionary selected and saved, select one English word: a compact card should show that provider's concise Chinese meanings, American IPA, and playable US audio. The audio control must not resize or rebuild the card.
- Select a phrase or sentence: the transparent Context2Anki trigger icon should appear at the drag end. No AI request should occur until it is clicked.
- Switch to another provider and save a new key. Confirm the next phrase analysis uses that provider without reloading the reading page.
- Repeat the selection from right to left; the trigger must follow the left-side pointer-up point rather than the text's visual right edge.
- Verify the trigger remains sharp against both light and dark pages and has no square navy background.
- Click the trigger and the in-card AI action: the clicked control should show a spinner in place, without the card or button flashing.
- Confirm the AI card keeps the exact selected phrase or sentence in the read-only **原文** block. Provider-normalized text must not replace it, and a different surrounding context should appear separately below the editable result.
- Verify the card remains visible while scrolling or moving the pointer, and closes only after clicking outside it or pressing Escape.
- While a dictionary or AI request is still pending, press Escape or click outside; confirm its late response does not reopen the card.
- While a dictionary or AI request is still pending, disable page capture from the toolbar or context menu; confirm the card closes and its late response does not reopen it.
- Right-click a selection while page capture is enabled; confirm opening the context menu does not itself trigger a lookup. Refresh or navigate the tab and confirm capture is off and the `ON` badge is cleared.
- Make two selections quickly while the first lookup is still pending; confirm an older response cannot replace the newer selection.
- Check that the card chooses the side of the selection with more vertical space.
- With a narrow viewport, select content near the bottom edge and confirm the card opens above when that side has more room.

## Site allowlist

- On the options page under **04 · 白名单网站与快捷键**, enter a registrable domain (e.g. `reddit.com`) and click **加入白名单**. The first add should prompt for an optional all-sites host permission; approve it. Confirm the domain appears in the allowlist list below.
- Open a page on that domain and refresh: capture should turn on automatically (on-page notice + `ON` badge) without clicking the toolbar icon.
- Open a subdomain (e.g. `old.reddit.com`): it should also auto-enable, confirming the registrable-domain match covers subdomains.
- Right-click on a non-allowlisted page and choose **Context2Anki：将本站加入白名单**. With permission already granted, the domain is added directly and the badge shows `★`. With permission not yet granted, the options page opens with the domain pre-filled for a one-click confirmation.
- Remove a domain from the options list and reload that site; confirm capture no longer auto-enables.
- Reload the extension from `chrome://extensions`; confirm allowlisted sites still auto-enable (dynamic script registration is replayed on service-worker wake-up).

## Keyboard shortcut

- Assign `Ctrl+Shift+D` at `chrome://extensions/shortcuts` if it is not bound (the options page should warn when unassigned).
- On a page without capture enabled, press the shortcut: confirm the on-page notice and `ON` badge appear, equivalent to clicking the toolbar icon.
- Press it again: confirm capture turns off. Confirm it works on allowlisted pages too (toggles off the auto-enabled state).

## Anki flow

- Reopen options and confirm the saved deck, Note Type, and field mappings are retained.
- After reading Anki metadata, change the AnkiConnect address; confirm the old decks, Note Types, and fields are cleared until the new address is read.
- Enter an empty, remote, HTTPS, or credential-bearing AnkiConnect address; confirm it is rejected instead of being reported as saved.
- Select an existing Note Type such as `Basic`; confirm `Front` and `Back` are inferred, and that validation does not replace its existing card templates.
- Enter a new deck or Note Type name; confirm the explicit create action creates it with the selected fields.
- Edit meaning or learning notes, add the card, and confirm the plus icon becomes a checkmark in place rather than replacing the card.
- Add the identical text and context again; confirm it is reported as already collected and the card does not flash.
- Inspect the created note: its source, context, mapped fields, and US audio should be present. Word notes should include `dictionary-youdao` or `dictionary-bing`. Remove any manual test cards after testing.
- Clear the optional `去重标识` mapping on a disposable Note Type and confirm saving still works while the options page warns that exact duplicate detection is unavailable.

## Extension reload recovery

1. Open a page with the extension active, then reload the extension from `chrome://extensions`.
2. Try a lookup on the already-open page.
3. Confirm Context2Anki explains that the extension was updated or reloaded and offers **刷新当前页面**, rather than displaying `Extension context invalidated`.
