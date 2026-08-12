# Anki Configuration Guide

[简体中文](i18n/zh-CN/anki-configuration.md) | **English**

Context2Anki writes reading results into the user's own Anki structure through the local AnkiConnect. The extension does not require a fixed deck, nor does it require a specific Note Type.

## Three Anki concepts to understand first

- **Deck**: where notes are ultimately stored and reviewed.
- **Note Type**: defines which fields a note has.
- **Card Template**: belongs to a Note Type and determines how fields generate front/back cards.

When Context2Anki saves a note it selects a deck and a Note Type; it does not select an individual card template. If a Note Type contains multiple card templates, Anki generates the corresponding cards by its own rules.

## Configuration steps

1. Start Anki Desktop and confirm AnkiConnect is installed.
2. Open the Context2Anki options page and click **读取 Anki** (Read Anki).
3. Under **目标牌组** (Target deck), select an existing deck or enter a new deck name.
4. Under **笔记类型（Note Type）**, select an existing type or enter a new name.
5. Confirm the required field mappings and configure optional fields as needed.
6. Click **创建 / 校验所选 Note Type** (Create / validate selected Note Type).
7. Click **保存设置** (Save settings). Only after saving will subsequent captures use the new configuration.

"Create / validate" does not add any test notes.

## Field mapping

| Context2Anki data | Required | Content |
| --- | --- | --- |
| Original text | Yes | The selected word, phrase, or sentence |
| Meaning | Yes | Chinese meaning from the dictionary or AI, editable by the user |
| Pronunciation | No | American IPA of the word |
| Audio | No | Pronunciation reference written to Anki media |
| Notes | No | Up to three learning hints |
| Context | No | The sentence containing the selection; left empty when same as the original text |
| Source title | No | Page title |
| Source URL | No | Page address |
| Captured at | No | ISO timestamp at save time |
| Unique key | No | Stable hash generated from the original text and context |

Each piece of data can be mapped to only one distinct Anki field, so that later-written data does not overwrite earlier-written data.

## Two common configurations

### Default Context2Anki

The default Note Type contains the full set of fields:

```text
Text
Pronunciation
Audio
Meaning
Notes
Context
SourceTitle
SourceUrl
CapturedAt
UniqueKey
```

If it does not yet exist, explicitly running "Create / validate" creates the Note Type with these fields and a Recognition card template.

### Anki Basic

For a Basic Note Type that only has `Front` and `Back`, the recommendation is:

```text
Original text → Front
Meaning       → Back
Others        → not saved
```

This configuration can add notes normally but will not save audio, context, source, or `UniqueKey`. Context2Anki preserves the Basic Note Type's existing card templates and does not overwrite them.

## Existing types vs new types

### Existing Note Type

- Reads the real fields;
- Infers common names automatically, for example `Text/Meaning`, `Front/Back`;
- Validates required fields, field existence, and duplicate mappings;
- Does not add, delete, or rename fields;
- Does not modify existing card templates.

### New Note Type

- Created using the non-empty fields in the current mapping;
- Uses the Context2Anki template with "original text on the front, meaning on the back";
- Written to Anki only when the user clicks "Create / validate";
- A new deck name entered is also created during that action.

## Deduplication behavior

After mapping `Unique key`, Context2Anki generates a hash from:

```text
normalize(original text) + "\n" + normalize(context)
```

Before saving it queries the corresponding field of the same Note Type through `findNotes`:

- Same original text, same context: reported as already collected;
- Same original text, different context: allowed to be saved separately;
- Source URL does not participate in deduplication.

When `Unique key` is not mapped, the extension still calls `addNote` but cannot provide the precise duplicate detection above. The options page shows this degraded notice.

## Security and data boundaries

- The AnkiConnect address allows only `http://127.0.0.1` or `http://localhost`.
- Deck, Note Type, and field lists are exchanged only between the local extension and AnkiConnect.
- This Anki metadata is never sent to the dictionary or the configured AI service.
- Webpage, dictionary, and model text is escaped before being written to Anki HTML fields. Meaning and notes may additionally contain only the bold, color, and size marks produced by the built-in editor; arbitrary HTML and CSS are not accepted.
- Extension settings are stored only in `chrome.storage.local`.

## FAQ

### Cannot read Anki

Confirm that Anki Desktop is running, AnkiConnect is installed, and grant the extension access when Anki prompts for it.

### Field is not in the current Note Type

Click **读取 Anki** again, select the correct Note Type, and remap the fields. Context2Anki does not automatically modify an existing type to fix a missing field.

### Selected a Note Type but the fields did not refresh

After selecting a Note Type from the drop-down, the extension immediately reads that type's fields; you can also click **读取 Anki** again.

### Why is there no separate card template drop-down

Card templates belong to a Note Type in Anki. Context2Anki adds a Note, and Anki generates cards according to the selected Note Type's templates.
