# Security Policy

[简体中文](docs/i18n/zh-CN/security.md) | **English**

## Supported versions

Context2Anki is a small personal project. Security fixes target the latest revision on `main`; older builds are not supported.

## Reporting

Do not open a public issue for suspected credential exposure, extension-origin bypasses, prompt injection that changes privileged behavior, or unsafe AnkiConnect access. Use GitHub's private vulnerability reporting or a private Security Advisory for this repository.

Include reproduction steps, affected revision, impact, and the smallest safe proof. Never include a real API key, private webpage content, Chrome profile, or Anki collection.

## Security boundaries

- AI provider keys stay in extension-local storage and are never returned to content scripts.
- AnkiConnect is expected on loopback (`127.0.0.1` or `localhost`).
- Deck, Note Type, and field metadata read from AnkiConnect remains in trusted extension contexts and is never forwarded to dictionary or model providers.
- Existing Anki Note Types are treated as user-owned: setup validates them but does not rewrite their fields or card templates.
- Webpage and model output are treated as data and escaped before entering Anki HTML.
- Development browser profiles, `.env` files, and generated build directories are excluded from Git.
