# Changelog

All notable user-visible changes to Context2Anki are recorded here. The project
uses [Semantic Versioning](https://semver.org/); keep pending changes under
`Unreleased`, then move them to a dated version section when preparing a release.

## Unreleased

- Allow loopback hosts (`localhost`, `127.0.0.1`) in the site allowlist, matched exactly like any other entry, so local web apps (e.g. a dev server on `http://127.0.0.1:3080`) auto-enable page capture without the `/etc/hosts` workaround.
- Add a site allowlist: whitelisted domains auto-enable page capture on load, so frequently read sites (e.g. Reddit) no longer need a manual toggle each visit. Add domains from the options page or the right-click menu; the first add requests a one-time optional host permission.
- Add a global keyboard shortcut (`Ctrl+Shift+D` / `⌘+Shift+D` on Mac) to toggle page capture, equivalent to clicking the toolbar icon. Reassignable at `chrome://extensions/shortcuts`.
- Add a verified DeepSeek API key, balance, and first-connection setup guide.
- Clarify GitHub Release downloads and unpacked-extension installation in Chrome.
- Add a first-install options page and a three-step setup guide.
- Document the reading-to-memory positioning, user quick start, and Chrome Web Store release checklist.
- Add a quick-start workflow illustration and a GitHub Release build workflow.
- Add Chrome Web Store listing artwork and document the dictionary distribution review.

## 0.1.1 - 2026-08-03

- Replace persistent all-sites access with user-triggered `activeTab` injection.

## 0.1.0

- Initial public beta of Context2Anki.
