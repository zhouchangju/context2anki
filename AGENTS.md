# Repository Guidelines

## Working Principles

Apply these principles to every non-trivial change. They intentionally favor caution over speed; use judgment for obvious typo fixes and similarly trivial edits.

### Think Before Coding

- State material assumptions explicitly. If uncertainty would change the implementation or product behavior, ask before coding.
- When a request has multiple reasonable interpretations, present them and their trade-offs instead of silently choosing one.
- Point out a simpler approach or push back when the requested direction adds unnecessary complexity.
- If something important is unclear, name the ambiguity and stop rather than hiding confusion behind an assumption.

### Simplicity First

- Implement the minimum code that meets the stated outcome; do not add features beyond the request.
- Avoid abstractions for single-use code and unrequested flexibility, configurability, providers, or error paths for impossible scenarios.
- Prefer a direct implementation that can be refactored when a real second use case appears.
- Before handoff, ask whether a senior engineer would consider the solution overcomplicated. If so, simplify it.

### Make Surgical Changes

- Every changed line must trace directly to the request.
- Do not refactor, reformat, rename, or otherwise "improve" adjacent code, comments, or files that are outside the task.
- Match the existing style and patterns even when you would choose differently in new code.
- Remove only imports, variables, functions, or other code made obsolete by your own change. Mention unrelated dead code instead of deleting it.

### Work Toward Verifiable Goals

- Translate the request into observable success criteria before implementation: reproduce a bug with a focused test, define invalid inputs for validation, or establish the checks that must remain green through a refactor.
- For multi-step work, use a brief sequence in the form `[step] -> verify: [check]` so each step has an explicit completion condition.
- Add or update focused tests where practical, run the relevant checks, and keep iterating until the defined behavior is verified.

## Project Structure

- `src/entrypoints/` contains Manifest V3 entrypoints: `background.ts`, the content script, and the React options page.
- `src/entrypoints/content/` owns selection capture, floating-card state, and page interaction.
- `src/services/` contains external boundaries: Youdao, Bing, DeepSeek, AnkiConnect, audio, and extension storage.
- `src/domain/` contains shared types, schemas, normalization, and escaping. Keep provider-specific logic out of it.
- `src/styles/content.css` styles the Shadow DOM UI; `tests/` holds Vitest tests; `docs/` records product decisions.

## Development Commands

- `npm run dev` starts WXT development mode and its dedicated Chrome profile.
- `npm run build` creates `.output/chrome-mv3`; `npm run zip` packages the extension ZIP.
- `npm run typecheck`, `npm run lint`, and `npm test` run individual quality gates.
- `npm run verify` is required before handoff: typecheck, lint, tests, then production build.

## Code and Tests

Use TypeScript, React function components, two-space indentation, single quotes, and semicolons. Use `camelCase` for values/functions, `PascalCase` for components and interfaces, and `c2a-`-prefixed kebab-case CSS classes. Keep runtime messages discriminated by `type` in `src/domain/types.ts`; constrain new payloads at the background boundary.

Use Vitest with `*.test.ts` names. Test observable parsing, mapping, and error behavior; do not require live DeepSeek credentials. Add a regression test for a reproducible bug when the behavior is logic-level rather than browser-layout-only.

## Security, Commits, and PRs

Never commit API keys, Anki collections, or Chrome profile data. Keep keys in `chrome.storage.local`, preserve minimal host permissions, and render webpage/model output as text rather than HTML.

Use the repository's focused Conventional Commit style, e.g. `fix: retain card while scrolling`. PRs should describe the user-visible behavior, verification commands, permission or Anki schema changes, and screenshots for floating-card UI work.
