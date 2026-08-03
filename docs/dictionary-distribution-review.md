# Dictionary Distribution Review

[简体中文](i18n/zh-CN/dictionary-distribution-review.md) | **English**

> Reviewed on 2026-08-01. This is a technical distribution review, not legal advice.

## Decision

The current Youdao and Bing webpage endpoints are not cleared for a Chrome Web Store release. Publicly available official materials do not grant Context2Anki permission to parse and redistribute results or audio from those consumer endpoints. A disclaimer can explain the boundary to users, but it cannot create a license or replace provider authorization.

Before a store release, either obtain written permission for the current endpoints or replace them with officially licensed APIs.

The experimental branch also includes a Wiktionary provider. It uses Wikimedia's documented REST endpoint rather than scraping a consumer page, does not bundle dictionary data, and can use Azure Translator plus Azure Speech with the user's own resources. Wiktionary text still carries the applicable Wikimedia/page license and attribution obligations; this is a lower-risk open-data path, not a blanket waiver of those obligations.

## Youdao

Context2Anki currently calls `https://dict.youdao.com/jsonapi` and the associated consumer audio path. Youdao's official [Dictionary API documentation](https://ai.youdao.com/DOCSIRMA/html/dictionary/api/ydcd/index.html) instead documents `https://openapi.youdao.com/v2/dict`, requires an application ID, secret, and signed requests, and says the service must be enabled through Youdao business support. The same page prohibits caching, reuse, and resale of returned data.

The documented contact channels are `010-8255-8901` and `AIcloud_Business@corp.youdao.com`. Store distribution should use an agreement obtained through that channel and the documented API, not the undocumented consumer endpoint.

## Bing

The Bing Dictionary consumer page links to the general [Microsoft Services Agreement](https://www.microsoft.com/en-us/servicesagreement/) and does not publish an API license for parsing `/dict/search` HTML or `/dict/mediamp3` audio into a third-party extension.

Microsoft's officially documented dictionary alternative is [Azure Translator Dictionary Lookup](https://learn.microsoft.com/en-us/azure/ai-services/translator/text-translation/reference/v3/dictionary-lookup). If pronunciation audio is required, use a separately licensed speech or text-to-speech service rather than the consumer Bing media path.

## Why a disclaimer is insufficient

A disclaimer is useful for stating that provider names and content belong to their owners and that users must follow provider terms. It does not:

- authorize automated access to an undocumented endpoint;
- grant rights to display, store, or copy dictionary content or audio;
- override a provider's contract, robots policy, technical restrictions, or copyright;
- reduce Chrome Web Store review requirements for third-party content.

The repository should retain its third-party notices, but those notices are not a substitute for an official API agreement.
