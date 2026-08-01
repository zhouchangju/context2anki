# Chrome Web Store publishing notes

This document is a release checklist, not legal advice. Chrome Web Store policies, fees, and review requirements can change; verify the current official documentation before submitting.

## What is required

- A Google account with a Chrome Web Store developer account.
- A one-time Chrome Web Store developer registration fee.
- A verified publisher email and publisher name; a physical address is required in some cases, such as paid features or subscriptions.
- A Trader/Non-Trader declaration. If you publish as a Trader in the EU, additional identity, phone, and address information may be required and can be shown publicly on the listing.
- A production ZIP containing the extension root and `manifest.json`.
- Accurate single-purpose, privacy, permission, and data-use disclosures in the Developer Dashboard.
- A public privacy policy URL. Once this repository is public, the canonical page can be `https://github.com/zhouchangju/context2anki/blob/main/PRIVACY.md`, or the same policy can be hosted on a project site.
- Store listing assets: icon, screenshots, description, category, language, and support contact.
- A tested extension that follows Chrome Web Store program policies and does not ship API keys or private data.

## Context2Anki-specific review items

Before submitting, verify and document:

1. Why the extension needs page access and dictionary host permissions.
2. Why AI provider permissions are requested and that requests happen only after user action.
3. What text and nearby context are sent to third-party dictionary and AI services.
4. That AnkiConnect traffic is restricted to loopback addresses.
5. That dictionary and audio providers are officially licensed for store distribution. The 2026-08-01 [dictionary distribution review](dictionary-distribution-review.md) did not clear the current Youdao and Bing consumer endpoints.
6. That the product description does not promise full-page translation, bulk scraping, cloud Anki, or automatic background capture.

## Store listing assets

Prepared assets are stored in [`docs/assets/chrome-web-store/`](assets/chrome-web-store/):

- [`store-icon-128x128.png`](assets/chrome-web-store/store-icon-128x128.png)
- [`screenshot-reading-to-memory-1280x800.png`](assets/chrome-web-store/screenshot-reading-to-memory-1280x800.png)
- [`small-promo-tile-440x280.png`](assets/chrome-web-store/small-promo-tile-440x280.png)

The store assets use an original book, magnifying-glass, and flashcard identity. The existing extension package icon resembles a third-party character and should be replaced with an approved original icon set before submission; a disclaimer does not resolve character or trademark rights.

## Versioning and release flow

`package.json` is the single source of truth for the extension version. WXT copies that value into the generated Chrome manifest. Releases use Semantic Versioning and `vX.Y.Z` Git tags. `CHANGELOG.md` is the curated user-visible version history; GitHub also generates commit-based notes for each Release.

1. Choose the next patch, minor, or major version. Run `npm version X.Y.Z --no-git-tag-version` to update both `package.json` and `package-lock.json`. For the initial `0.1.0` release, skip this command if both files already contain `0.1.0`.
2. Move the relevant `Unreleased` entries in `CHANGELOG.md` under `## X.Y.Z - YYYY-MM-DD`, then leave a fresh `Unreleased` section at the top.
3. Run `npm run version:check`. It verifies the package files and CHANGELOG; on a tag build it also requires the tag to equal `vX.Y.Z`.
4. Run `npm run verify`, then `npm run zip` and inspect the ZIP contents. It should contain the built extension, not the source repository or `.wxt` profile.
5. Commit the release metadata with the intended release changes, for example `git commit -m "chore: release vX.Y.Z"`, and merge that commit into `main`.
6. Tag that exact commit with `git tag -a vX.Y.Z -m "Context2Anki vX.Y.Z"`, then push it with `git push origin vX.Y.Z`. The release workflow verifies the version, builds the ZIP, and creates the GitHub Release automatically.
7. Install the release ZIP as an unpacked extension in a clean Chrome profile. Test first install, permissions, AnkiConnect, one-word lookup, AI phrase lookup, duplicate detection, and extension reload recovery.
8. Upload the same ZIP to the Chrome Web Store Developer Dashboard and explain the permission and third-party service boundaries in the review notes.

Official references:

- [Distribute Chrome extensions](https://developer.chrome.com/docs/extensions/how-to/distribute)
- [Chrome Web Store documentation](https://developer.chrome.com/docs/webstore/)
- [Chrome Web Store program policies](https://developer.chrome.com/docs/webstore/program-policies/)
- [AnkiConnect on AnkiWeb](https://ankiweb.net/shared/info/2055492159)
