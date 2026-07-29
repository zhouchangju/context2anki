# Manual Testing Checklist

Run `npm run verify` before this checklist. Use `npm run dev` for fast iteration, or load `.output/chrome-mv3` after a production build.

## Setup

1. Open the extension options page.
2. Enter a valid DeepSeek API key and click **测试 DeepSeek**.
3. Open Anki Desktop with AnkiConnect enabled, then click **创建 / 校验 Anki 模板**.

## Reading flow

- Select one English word: a compact card should appear with concise Youdao meanings, American IPA, and playable US audio. The audio control uses a speaker icon and must not resize or rebuild the card.
- Select a phrase or sentence: the transparent Context2Anki trigger icon should appear at the drag end. No DeepSeek request should occur until it is clicked.
- Verify the trigger remains sharp against both light and dark pages and has no square navy background.
- Click the trigger and the in-card AI action: the clicked control should show a spinner in place, without the card or button flashing.
- Confirm the AI card does not repeat a long selected sentence as a heading.
- Verify the card remains visible while scrolling or moving the pointer, and closes only after clicking outside it or pressing Escape.
- Check that the card chooses the side of the selection with more vertical space.
- With a narrow viewport, select content near the bottom edge and confirm the card opens above when that side has more room.

## Anki flow

- Edit meaning or learning notes, add the card, and confirm the plus icon becomes a checkmark in place rather than replacing the card.
- Add the identical text and context again; confirm it is reported as already collected and the card does not flash.
- Inspect the created note: its source, context, fields, and US audio should be present. Remove any manual test cards after testing.

## Extension reload recovery

1. Open a page with the extension active, then reload the extension from `chrome://extensions`.
2. Try a lookup on the already-open page.
3. Confirm Context2Anki explains that the extension was updated or reloaded and offers **刷新当前页面**, rather than displaying `Extension context invalidated`.
