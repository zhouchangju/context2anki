# Chrome Web Store 发布说明

这是一份发布清单，不构成法律意见。Chrome Web Store 的政策、费用和审核要求可能变化，提交前请以官方文档为准。

## 通常需要什么

- 一个 Google 账号和 Chrome Web Store 开发者账号。
- 一次性 Chrome Web Store 开发者注册费用。
- 已验证的发布者邮箱和发布者名称；某些情况下（例如收费功能或订阅）还需要实体地址。
- Trader / Non-Trader（商家 / 非商家）声明。如果你在欧盟以 Trader 身份发布，可能需要额外提供身份、电话和地址信息，而且这些信息可能公开显示在列表页。
- 一个包含扩展根目录和 `manifest.json` 的生产 ZIP。
- 在开发者后台准确填写单一用途、隐私、权限和数据使用说明。
- 一个公开可访问的隐私政策 URL。仓库公开后可以使用 `https://github.com/zhouchangju/context2anki/blob/main/PRIVACY.md`，也可以把同一份政策放到项目站点。
- 商店素材：图标、截图、描述、分类、语言和支持联系方式。
- 经过测试的扩展，不能包含 API Key 或私有数据，并且要符合 Chrome Web Store 政策。

## Context2Anki 需要特别确认的事项

提交前请确认并准备解释：

1. 为什么需要网页访问权限和词典域名权限。
2. 为什么会申请 AI 服务权限，以及请求只在用户主动操作后发生。
3. 哪些选中文字和附近上下文会发送给第三方词典和 AI 服务。
4. AnkiConnect 请求只允许回环地址。
5. 词典和音频服务是否正式许可用于商店分发。2026-08-01 的[词典分发合规核查](dictionary-distribution-review.md)未确认当前有道、必应消费者端点可用于商店发布。
6. AI Key 架构是否得到各服务方允许。当前《DeepSeek 开放平台服务协议》限制在浏览器或其他客户端代码中暴露 API Key，而公开资料没有明确说明本地 BYOK 扩展场景；详见 [DeepSeek API Key 申请与配置](deepseek-api-setup.md)。
7. 产品描述不承诺整页翻译、批量抓取、云端 Anki 或后台自动划词。

## 商店展示素材

已准备的素材保存在 [`docs/assets/chrome-web-store/`](../../assets/chrome-web-store/)：

- [`store-icon-128x128.png`](../../assets/chrome-web-store/store-icon-128x128.png)
- [`screenshot-reading-to-memory-1280x800.png`](../../assets/chrome-web-store/screenshot-reading-to-memory-1280x800.png)
- [`small-promo-tile-440x280.png`](../../assets/chrome-web-store/small-promo-tile-440x280.png)

商店素材使用原创的书本、放大镜和记忆卡片视觉。现有扩展安装包图标与第三方角色相似，提交前应替换为获准分发的原创图标整套尺寸；免责声明不能解决角色著作权或商标权问题。

## 版本与发布流程

`package.json` 是扩展版本号的唯一来源，WXT 会把该值写入生成的 Chrome manifest。发布版本遵循语义化版本，Git Tag 使用 `vX.Y.Z` 格式。`CHANGELOG.md` 是人工维护、面向用户的版本历史；GitHub Release 还会自动生成基于提交记录的发布说明。

1. 确定下一个补丁、次版本或主版本号。运行 `npm version X.Y.Z --no-git-tag-version`，同时更新 `package.json` 和 `package-lock.json`。首次发布 `0.1.0` 时，如果两个文件已经是 `0.1.0`，可跳过这条命令。
2. 把 `CHANGELOG.md` 中本次发布的 `Unreleased` 条目移到 `## X.Y.Z - YYYY-MM-DD` 下，并在顶部保留一个新的 `Unreleased` 小节。
3. 运行 `npm run version:check`。它会校验两个 package 文件与 CHANGELOG；在 Tag 构建中还会要求 Tag 与 `vX.Y.Z` 完全一致。
4. 运行 `npm run verify`，再运行 `npm run zip` 并检查 ZIP 内容，确保里面是构建后的扩展，不包含源码仓库或 `.wxt` 浏览器配置。
5. 将版本元数据与计划发布的改动一起提交，例如 `git commit -m "chore: release vX.Y.Z"`，并把该提交合并到 `main`。
6. 为该提交创建附注 Tag：`git tag -a vX.Y.Z -m "Context2Anki vX.Y.Z"`，然后运行 `git push origin vX.Y.Z`。发布工作流会自动校验版本、构建 ZIP 并创建 GitHub Release。
7. 在干净的 Chrome 配置文件中把发布 ZIP 作为未打包扩展加载，测试首次安装、权限申请、AnkiConnect、单词查词、短语 AI、重复检测和扩展重载恢复。
8. 将同一个 ZIP 上传到 Chrome Web Store Developer Dashboard，并在审核备注中解释权限和第三方服务边界。

官方参考：

- [Chrome 扩展分发](https://developer.chrome.com/docs/extensions/how-to/distribute)
- [Chrome Web Store 文档](https://developer.chrome.com/docs/webstore/)
- [Chrome Web Store 政策](https://developer.chrome.com/docs/webstore/program-policies/)
- [AnkiConnect](https://ankiweb.net/shared/info/2055492159)
