# Bold Selected Text in Anki Context

## Goal

Make the exact word, phrase, or sentence selected on the source page bold in the context saved to Anki, so the captured expression is immediately visible.

## Behavior

- A lexical single-word selection is always eligible for bold formatting, regardless of its character count.
- A phrase or sentence is eligible only when its normalized selection is at most 30 characters long, including spaces and punctuation.
- A 30-character phrase is eligible; a 31-character phrase is not.
- Only the occurrence covered by the user's actual selection is bold. Identical text elsewhere in the same context remains unchanged.
- Matching a word never bolds that word as part of a larger word.
- If the selected occurrence cannot be located reliably inside the captured context, the context is saved without bold formatting.
- Existing behavior that omits the context field when it equals the selected text remains unchanged.

## Design

Selection capture records the selected text's start and end offsets relative to the normalized context. The offsets travel with `SelectionSnapshot` and `CardDraft` through the existing content-to-background message path.

The domain text module owns a small formatter that accepts the plain context, selected text, and recorded offsets. It validates that:

1. the selection is eligible under the word or 30-character rule;
2. the offsets are in bounds; and
3. the context slice at those offsets equals the selected text after the same normalization used during capture.

If validation succeeds, the formatter HTML-escapes the context's prefix, selected slice, and suffix independently, wrapping only the selected slice in `<strong>`. If validation fails, it returns the existing fully escaped context HTML.

`addToAnki` uses this formatter only for the mapped context field. No Anki model, field mapping, setting, permission, or UI option changes are required.

## Capture and Normalization

The context extractor already identifies the sentence containing the selection. It will also retain the selected occurrence's offset within that returned sentence. Any trimming or sentence slicing must adjust the offset accordingly.

Offsets are authoritative. The implementation must not fall back to searching for the first or all equal strings, because repeated text would make that behavior incorrect.

## Security and Failure Handling

Webpage text remains data rather than trusted HTML. The formatter escapes every plain-text segment before adding the extension-owned `<strong>` tag.

Invalid, stale, or missing offsets cause a plain escaped context to be saved. Capture and Anki saving must continue normally; formatting failure is not a user-facing error.

## Verification

Focused tests will cover:

- an eligible word is bolded as one complete word;
- only the selected occurrence is bolded when text repeats;
- phrases of 30 and 31 characters follow the threshold boundary;
- HTML-significant webpage text remains escaped;
- invalid or unavailable offsets degrade to plain context;
- context extraction returns the correct offset after normalization;
- existing behavior for context equal to selected text remains unchanged.

The repository's complete `npm run verify` gate must pass before handoff.
