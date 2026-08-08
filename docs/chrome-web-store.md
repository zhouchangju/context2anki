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
6. That the AI-key architecture is accepted by each provider. The current DeepSeek Open Platform Terms restrict exposing API keys in browser or other client code; public documentation does not clarify the local BYOK extension case. See [DeepSeek API setup](deepseek-api-setup.md).
7. That the product description does not promise full-page translation, bulk scraping, cloud Anki, or automatic background capture.
8. Why the allowlist requests optional all-sites host permissions, and that auto-injection is limited to user-added domains only.

The current page-access design does not request permanent access to every website at install time. The packaged
page-capture script is injected only after the user clicks the toolbar icon or the Context2Anki
context-menu item. `activeTab` grants temporary access to that tab, and `scripting` injects only the
JavaScript already contained in the extension package. The fixed host permissions are limited to
configured dictionaries, the default AI provider, and loopback AnkiConnect; other AI and Azure
origins are optional permissions requested only when configured. The site allowlist feature adds
`http://*/*` and `https://*/*` as optional host permissions, granted only after an explicit user
prompt, and used solely to auto-inject the same packaged script on domains the user has explicitly
added to their allowlist.

## Developer Dashboard copy (Simplified Chinese)

Keep these statements synchronized with the current manifest, privacy policy, and actual runtime
behavior. They are ready to paste into a Simplified Chinese Developer Dashboard submission.

### Single purpose

```text
Context2Anki 的唯一用途是帮助用户在网页阅读过程中学习英语：用户主动开启当前页面的划词功能后，可查询选中的英文单词，或请求 AI 结合邻近句子解释短语和句子；用户可以编辑结果，并将其保存到本机 Anki。
```

### `activeTab`

```text
activeTab 权限用于在用户点击 Context2Anki 工具栏图标或右键菜单后，临时访问当前标签页并开启该页面的划词功能。权限仅由用户明确操作触发，只作用于当前标签页；扩展不会持续访问所有网站，也不会在后台自动采集网页内容。
```

### `scripting`

```text
scripting 权限用于在用户主动开启当前页面的划词功能时，将扩展包内置的页面脚本注入当前标签页。该脚本负责读取用户主动选中的英文及邻近句子，并显示查词和 Anki 卡片界面。扩展不会注入远程代码，也不会在未经用户操作的页面执行脚本。
```

### `storage`

```text
storage 权限用于在 chrome.storage.local 中保存用户的扩展设置，包括词典和 AI 服务选择、模型配置、API Key、Azure 翻译与语音设置、AnkiConnect 地址、牌组、笔记类型及字段映射。这些数据仅保存在用户本机，不进行 Chrome 同步，也不会提供给扩展开发者。
```

### `contextMenus`

```text
contextMenus 权限用于在网页右键菜单中提供“开启/关闭本页划词”以及“将本站加入白名单”入口。只有用户主动点击该菜单项或扩展工具栏按钮后，当前页面的划词交互才会开启；白名单只在用户显式添加的域名上自动开启，扩展不会在后台自动采集网页内容。
```

### Optional host permissions (allowlist)

```text
http://*/* 和 https://*/* 为可选权限（optional_host_permissions），仅在用户首次将网站加入白名单时主动请求。授权后，只有用户明确添加到白名单的域名才会在打开时自动开启划词；其他网站不受影响，扩展不会在未加入白名单的网站上自动运行。用户可随时在 chrome://extensions 中撤回该权限。
```

### Host permissions

```text
dict.youdao.com、cn.bing.com 和 en.wiktionary.org 权限用于用户主动发起的单词释义或发音查询；api.deepseek.com 用于用户主动发起的语境解释；127.0.0.1 和 localhost 仅用于连接用户本机的 AnkiConnect。Azure、OpenAI、Kimi 和 Gemini 等可选服务的权限，只会在用户选择并配置相应服务后请求。扩展不会使用这些权限持续监控网页或采集浏览历史。
```

### Remote code

Select **No, I am not using remote code** (`不，我并未使用远程代码`). If an explanation is
still requested, use:

```text
本扩展的所有 JavaScript 代码均包含在提交的软件包中，不会下载或执行远程 JavaScript 或 WebAssembly，也不使用 eval、new Function 或外部脚本。扩展仅通过 HTTPS API 获取词典、AI 和语音数据，并将返回内容作为数据解析和显示，不会将其作为代码执行。
```

API responses are remote data, not remote code. Do not select “uses remote code” merely because
the extension calls dictionary, AI, translation, or speech APIs.

### Reviewer instructions

```text
安装后扩展会打开设置页。网页访问默认关闭；请打开一个普通 HTTPS 英文网页，点击 Context2Anki 工具栏图标或页面右键菜单中的“开启/关闭本页划词”，看到工具栏徽章显示 ON 后再选择英文文本。选择单个英文单词会使用已配置的词典；选择短语或句子后，只有点击浮动 AI 按钮才会请求已配置的 AI 服务。如需测试白名单自动开启功能，可在设置页 04 区块输入域名并加入白名单（首次会弹出可选权限确认框），或在网页右键选择“将本站加入白名单”；加入后刷新该网站会自动开启划词，未加入白名单的网站不受影响。AI 功能需要审核者自行配置相应服务的 API Key。写入卡片功能需要本机运行 Anki Desktop 并安装 AnkiConnect；扩展仅连接 127.0.0.1 或 localhost，不使用项目方服务器。
```

Adapt these instructions if the shipped defaults or setup flow changes. Do not claim that an
external provider or Anki workflow was tested when the reviewer cannot reproduce it without their
own credentials or local software.

## Data-use disclosure

Chrome uses *collects/handles* broadly: local processing and local storage still require disclosure,
even when the developer never receives the data. For the current build, select:

- **Authentication information (`身份验证信息`)**: configured API keys are stored locally and sent
  only to the corresponding provider when the user invokes that feature.
- **Web history (`网络记录`)**: a user-created Anki card can include the selected page title, source
  URL, and capture time. This is sent to the user's loopback AnkiConnect instance, not to the
  developer.
- **Website content (`网站内容`)**: the selected text and nearby sentence are processed for lookup,
  explanation, and card creation.

Do not select personal identity, health, financial/payment, personal communications, location, or
user activity for the current implementation. Reassess this list whenever runtime behavior changes.
Selecting the three categories above does **not** mean that the developer receives the data; it
accurately discloses what the extension itself processes.

The current privacy-policy URL is:

```text
https://github.com/zhouchangju/context2anki/blob/main/PRIVACY.md
```

It is valid only while the repository and that page remain publicly reachable. The Dashboard
disclosure and [`PRIVACY.md`](../PRIVACY.md) must remain consistent. The Limited Use certifications
may be affirmed only while the extension does not sell data, use it for advertising or unrelated
profiling, or use it for lending/credit decisions.

## Store listing assets

Prepared assets are stored in [`docs/assets/chrome-web-store/`](assets/chrome-web-store/):

- [`store-icon-128x128.png`](assets/chrome-web-store/store-icon-128x128.png)
- [`screenshot-reading-to-memory-1280x800.png`](assets/chrome-web-store/screenshot-reading-to-memory-1280x800.png)
- [`small-promo-tile-440x280.png`](assets/chrome-web-store/small-promo-tile-440x280.png)

The store assets use an original book, magnifying-glass, and flashcard identity. The existing extension package icon resembles a third-party character and should be replaced with an approved original icon set before submission; a disclaimer does not resolve character or trademark rights.

## Versioning and release flow

`package.json` is the single source of truth for the extension version. WXT copies that value into the generated Chrome manifest. Releases use Semantic Versioning and `vX.Y.Z` Git tags. `CHANGELOG.md` is the curated user-visible version history; GitHub also generates commit-based notes for each Release.

1. Choose the next patch, minor, or major version. Run `npm version X.Y.Z --no-git-tag-version` to update both `package.json` and `package-lock.json`. For the first package ever uploaded to a new item, the initial version may remain `0.1.0`. After a package has been uploaded to that item, every replacement upload must use a larger version—even when the previous package was only a draft and was never submitted for review.
2. Move the relevant `Unreleased` entries in `CHANGELOG.md` under `## X.Y.Z - YYYY-MM-DD`, then leave a fresh `Unreleased` section at the top.
3. Run `npm run version:check`. It verifies the package files and CHANGELOG; on a tag build it also requires the tag to equal `vX.Y.Z`.
4. Run `npm run verify`, then `npm run zip` and inspect the ZIP contents. It should contain the built extension, not the source repository or `.wxt` profile.
5. Commit the release metadata with the intended release changes, for example `git commit -m "chore: release vX.Y.Z"`, and merge that commit into `main`.
6. Tag that exact commit with `git tag -a vX.Y.Z -m "Context2Anki vX.Y.Z"`, then push it with `git push origin vX.Y.Z`. The release workflow verifies the version, builds the ZIP, and creates the GitHub Release automatically.
7. Install the release ZIP as an unpacked extension in a clean Chrome profile. Test first install, permissions, AnkiConnect, one-word lookup, AI phrase lookup, duplicate detection, and extension reload recovery.
8. Upload the same ZIP to the Chrome Web Store Developer Dashboard and explain the permission and third-party service boundaries in the review notes.

### Dashboard upload and submission checklist

1. Open the existing item and select **Package → Upload new package**. Do not create a duplicate
   listing merely to reuse an old version number.
2. Upload `.output/context2anki-X.Y.Z-chrome.zip`. Confirm that the Dashboard reports the expected
   version before editing the listing or privacy fields.
3. Fill in the single-purpose and permission explanations from this document. If the Dashboard
   still reports access to all websites, verify that the uploaded ZIP—not an older draft—has no
   `content_scripts` entry and no broad `host_permissions` pattern. A broad match under
   `web_accessible_resources` controls where a packaged icon may load; it does not itself grant the
   extension access to those pages.
4. Complete the data-use disclosure using the categories above, provide the public privacy-policy
   URL, and affirm only the Limited Use statements that remain true for the current code.
5. Recheck the store description, screenshots, support contact, category, language, distribution,
   and Trader/Non-Trader declaration.
6. Add reviewer instructions for the explicit toolbar/context-menu activation, dictionary/AI
   configuration, and local AnkiConnect dependency. Never provide real API keys or private Anki
   data in reviewer instructions.
7. Submit for review only after the provider/API-key distribution and icon-rights blockers in this document
   have been resolved. A technically valid ZIP and green repository gates do not prove those legal
   permissions.
8. Record the uploaded version, Git commit, ZIP SHA-256, upload date, and Dashboard status. If any
   packaged file changes after upload, increment the version, rebuild, upload the new ZIP, and
   recheck every affected disclosure before submitting.

### Useful artifact checks

```bash
npm run verify
npm run zip
unzip -t .output/context2anki-X.Y.Z-chrome.zip
unzip -p .output/context2anki-X.Y.Z-chrome.zip manifest.json \
  | jq '{version, permissions, host_permissions, optional_host_permissions, content_scripts}'
shasum -a 256 .output/context2anki-X.Y.Z-chrome.zip
```

For the current least-privilege design, the manifest inspection should show `activeTab` and
`scripting`, specific provider/loopback hosts, no static `content_scripts` entry, and
`http://*/*` + `https://*/*` under `optional_host_permissions`. The allowlist's dynamic content
script is registered at runtime via `chrome.scripting.registerContentScripts`, not declared in the
manifest. These static checks do not replace the clean-profile manual smoke test.

Official references:

- [Distribute Chrome extensions](https://developer.chrome.com/docs/extensions/how-to/distribute)
- [Chrome Web Store documentation](https://developer.chrome.com/docs/webstore/)
- [Chrome Web Store program policies](https://developer.chrome.com/docs/webstore/program-policies/)
- [AnkiConnect on AnkiWeb](https://ankiweb.net/shared/info/2055492159)
