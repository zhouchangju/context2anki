# Floating UI and Visual Assets

[简体中文](i18n/zh-CN/floating-ui.md) | **English**

## Interaction contract

- **Page capture mode:** off by default. Use the browser toolbar icon or `Context2Anki：开启/关闭本页划词` from the page context menu to toggle the current document. The toolbar shows `ON` while enabled; no permanent in-page launcher is rendered.
- **One word:** open the lookup card automatically.
- **Multiple words:** place one AI trigger at the actual pointer-up coordinate, including right-to-left selections. The trigger does not call the configured AI provider until clicked.
- **Original-text anchor:** after analysis, keep the exact selected phrase or sentence visible in a read-only **原文** block. Provider-normalized text must not replace this source anchor; show the surrounding context separately only when it differs from the selection.
- **Card placement:** prefer the side of the selection with more vertical space, keep the card inside the viewport, and allow internal scrolling only when necessary.
- **Dismissal:** keep a card open during scrolling and pointer movement. Close it only on Escape, a new selection, or an explicit click outside the extension UI.

## Action feedback

Audio playback, AI analysis, and Anki writes retain the visible card. The active control shows a spinner while its request runs. A successful or duplicate Anki write changes the plus icon into a checkmark. Reloaded-extension errors are translated into a refresh-current-page action; raw Chrome context errors must never be shown to the learner.

## Icon assets

`public/icon/context2anki-{16,32,48,128}.png` are the Chrome toolbar and extension-management icons. `public/icon/context2anki-trigger-96.png` is the transparent, tightly cropped version of the selected logo for the 40px AI trigger. It is intentionally exported at 96px so browser downscaling stays sharp.

The trigger is declared in `wxt.config.ts` as a `web_accessible_resource` and loaded from the extension origin with `chrome.runtime.getURL`. It is packaged and browser-cached with the extension, not requested over the network.

`docs/assets/context2anki-icon-source.png` is the approved full source design; `docs/assets/context2anki-icon-transparent.png` records the transparent derivation. `docs/logo-candidates.{svg,png}` retain the five reviewed logo concepts, with option 5 selected.
