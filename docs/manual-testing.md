# Manual Testing Checklist

Run `npm run verify` before this checklist. Use `npm run dev` for fast iteration, or load `.output/chrome-mv3` after a production build.

## Setup

1. Open the extension options page.
2. Enter a valid DeepSeek API key and click **测试 DeepSeek**.
3. Open Anki Desktop with AnkiConnect enabled, then click **创建 / 校验 Anki 模板**.

## Reading flow

- Select one English word: a compact card should appear with concise Youdao meanings, American IPA, and playable US audio.
- Select a phrase or sentence: only the compact AI icon should appear at the drag end. No DeepSeek request should occur until it is clicked.
- Confirm the AI card does not repeat a long selected sentence as a heading.
- Verify the card remains visible while scrolling or moving the pointer, and closes only after clicking outside it or pressing Escape.
- Check that the card chooses the side of the selection with more vertical space.

## Anki flow

- Edit meaning or learning notes, add the card, and confirm the success notice is in place rather than replacing the card.
- Add the identical text and context again; confirm it is reported as already collected.
- Inspect the created note: its source, context, fields, and US audio should be present. Remove any manual test cards after testing.
