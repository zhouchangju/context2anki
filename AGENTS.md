# Repository Guidelines

## Working Principles

Apply these principles to every non-trivial change:

- **Think before coding.** State material assumptions, surface trade-offs, and ask when an ambiguity would change the implementation. Do not silently choose a product behavior.
- **Simplicity first.** Implement the smallest solution that meets the stated outcome. Avoid speculative providers, configuration, abstractions, and error paths.
- **Make surgical changes.** Every changed line must trace to the request. Do not refactor adjacent code or alter unrelated formatting. Remove only imports or code made obsolete by your own change.
- **Work toward verifiable goals.** Define the behavior to prove, add or update focused tests where practical, and run the relevant checks before handoff.

## Project Structure

- `src/entrypoints/` contains Manifest V3 entrypoints: `background.ts`, the content script, and the React options page.
- `src/entrypoints/content/` owns selection capture, floating-card state, and page interaction.
- `src/services/` contains external boundaries: Youdao, DeepSeek, AnkiConnect, audio, and extension storage.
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

The repository has no established Git history. Use focused Conventional Commit-style messages, e.g. `fix: retain card while scrolling`. PRs should describe the user-visible behavior, verification commands, permission or Anki schema changes, and screenshots for floating-card UI work.
