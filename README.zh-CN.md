# Context2Anki

[English](README.md) | **简体中文**

把一次有价值的阅读瞬间，变成一张 Anki 卡片。

Context2Anki 是一个用于上下文英语查词和“有意识地把 AI 结果写入 Anki”的 Chrome 扩展。选中单词，快速查词；选中短语或句子，在上下文中理解；只在你决定值得记忆时调用 AI；编辑结果；保存到自己的 Anki 结构中。

<table>
  <tr>
    <th width="33%">01 · 打开本页划词</th>
    <th width="33%">02 · 选中英文内容</th>
    <th width="33%">03 · 编辑并保存到 Anki</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/assets/quick-start/01-enable-page.png" width="250" alt="Context2Anki 扩展图标显示 ON 角标" /></td>
    <td align="center" valign="top"><img src="docs/assets/quick-start/02-select-english.png" width="250" alt="在网页中选中英文内容" /></td>
    <td align="center" valign="top"><img src="docs/assets/quick-start/03-edit-and-save.png" width="250" alt="编辑 Context2Anki 卡片并保存到 Anki" /></td>
  </tr>
</table>

## 已经有这么多查词插件，为什么还要做这个？

我做 Context2Anki，起因其实很简单：学英语需要大量的可理解输入，而真正的理解往往离不开上下文。

阅读时，我经常遇到这样的情况：每个单词都认识，词典里的释义也看得懂，但放回原句里，还是不确定作者到底想表达什么。传统词典更擅长解释一个词通常是什么意思，却不一定能告诉我，它在眼前这句话里是什么意思。

所以我想借助 AI，让它结合当前句子和附近的上下文来解释选中的内容。但查懂一次还不够。很多表达当时觉得明白了，过几天还是会忘。于是我又把 Anki 接了进来，让这些在真实阅读中遇到的句子可以直接变成卡片，在后面的复习中逐渐变成自己真正掌握的表达。

这就是为什么已经有很多查词和翻译工具，我还是做了 Context2Anki。它想解决的不只是“这句话是什么意思”，还有“怎样才能在以后真正记住它”。

## 三分钟开始使用

### 普通用户

在 Context2Anki 上架 Chrome 应用商店之前，需要通过 GitHub Release 以“已解压扩展程序”的方式安装：

1. 打开[最新 GitHub Release](https://github.com/zhouchangju/context2anki/releases/latest)，在 **Assets** 中下载 `context2anki-X.Y.Z-chrome.zip`；不要下载 GitHub 自动生成的两个 **Source code** 压缩包。
2. 把 ZIP 解压到一个准备长期保留的目录。要选择的目录中应当直接包含 `manifest.json`；Chrome 会一直从这里读取扩展文件，安装后不要删除该目录。
3. 打开 `chrome://extensions`，启用**开发者模式**，点击**加载已解压的扩展程序**，选择刚才解压的目录。
4. 如果要保存卡片，启动 Anki Desktop，并按照 [AnkiConnect 安装说明](https://ankiweb.net/shared/info/2055492159)安装插件，代码为 `2055492159`。
5. 打开 Context2Anki 选项页。只有需要短语/句子 AI 解析时才需要保存 AI 服务和 API Key；单词查词不依赖 AI。使用 DeepSeek 时，请按照 [DeepSeek API Key 申请与配置](docs/i18n/zh-CN/deepseek-api-setup.md)操作。
6. 点击**读取 Anki**，选择牌组和笔记类型，至少映射“原文”和“含义”，然后点击**创建 / 校验**和**保存设置**。
7. 打开英文网页，点击 Context2Anki 工具栏图标，直到徽章显示 `ON`，再开始选中文字。

选中单词会自动打开词典卡片。选中短语或句子后，点击 AI 图标，按需编辑结果，再点击 `+` 保存到 Anki。

### 开发者

环境要求：Node.js 22+、npm 和 Chrome 120+。

```bash
npm ci
npm run dev
```

`npm run dev` 会打开一个独立的 Chrome 配置文件。生成生产构建：

```bash
npm run verify
npm run zip
```

生成的 ZIP 可以上传到 GitHub Release，也可以解压后作为未打包扩展加载。窄范围改动和测试要求见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 功能概览

- 选中一个英文单词：查询配置的有道、必应或实验性的 Wiktionary，显示简洁释义；配置 Azure Translator 后补充中文翻译。
- 选中多个单词：在拖选结束位置显示紧凑的 AI 触发器；只有点击后才会请求 AI。
- 将精确选中的短语或句子以只读原文保留，同时允许编辑 AI 释义和学习提示。
- 通过本机 AnkiConnect 将编辑后的结果写入目标牌组和笔记类型。
- 可选择使用有道音频或 Azure Speech 神经语音播放，并将音频保存到 Anki 媒体。
- 在单词笔记上记录所用词典标签。
- 读取已有牌组、笔记类型和字段，不改写已有卡片模板。

## 文档

- [使用指南](docs/i18n/zh-CN/user-guide.md)：产品定位、上手流程、数据边界和常见问题。
- [DeepSeek API Key 申请与配置](docs/i18n/zh-CN/deepseek-api-setup.md)：账号、API Key、余额、扩展配置和常见问题。
- [Azure 服务申请与配置](docs/i18n/zh-CN/azure-services-setup.md)：Translator 中文释义、Speech 神经语音、Key、Region 和常见误区。
- [AI 服务配置](docs/i18n/zh-CN/ai-provider-configuration.md)：支持的服务、模型、权限和排错。
- [Anki 配置](docs/i18n/zh-CN/anki-configuration.md)：牌组、笔记类型、字段映射、创建和去重。
- [浮动 UI 与视觉资源](docs/i18n/zh-CN/floating-ui.md)：选区行为、关闭规则和反馈状态。
- [隐私说明](docs/i18n/zh-CN/privacy.md)：数据流、本地存储和用户控制。
- [版本记录](CHANGELOG.md)：各版本面向用户的主要变更。
- [Chrome Web Store 发布说明](docs/i18n/zh-CN/chrome-web-store.md)：发布流程和权限审核清单。
- [第三方服务边界](docs/i18n/zh-CN/third-party-services.md)：运行时请求和服务方职责。
- [手动测试清单](docs/i18n/zh-CN/manual-testing.md)：浏览器、AI、音频和 Anki 验收检查。
- [贡献](docs/i18n/zh-CN/contributing.md)、[支持](docs/i18n/zh-CN/support.md)、[安全](docs/i18n/zh-CN/security.md)和[行为准则](docs/i18n/zh-CN/code-of-conduct.md)。

`docs/2026.07.29-*` 下带日期的规划文档保留项目历史；当前行为以 [架构文档](docs/i18n/zh-CN/architecture.md)和 [MVP 决策记录](docs/i18n/zh-CN/mvp-decision-record.md)为准。

## 隐私与权限

Context2Anki 没有遥测、分析、广告、账号系统或远程项目服务器。它只读取当前选区和附近句子，不会把整页内容、Cookie、浏览历史或 Anki 集合发送给 AI 服务。API Key 保存在 `chrome.storage.local`，不会同步。

词典和音频请求会在运行时访问第三方端点。正式分发前请阅读[隐私说明](PRIVACY.md)和[第三方声明](THIRD_PARTY_NOTICES.md)。

## 许可证

源代码和文档采用 [MIT License](LICENSE)。品牌素材另行保留，见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
