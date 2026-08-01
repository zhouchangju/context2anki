# Context2Anki

[English](README.md) | **简体中文**

一个极简的 Chrome 扩展，用于语境化英文查询和有意识的 AI 转 Anki 采集。

## MVP 行为

- 选中单个英文单词：自动使用已配置的有道或必应词典，显示简洁的中文释义。
- 选中多个单词：在光标抬起位置显示一个紧凑的 AI 触发器；只有按下图标后才会调用已配置的 AI 服务。
- 将精确选中的短语或句子以只读原文的形式保留显示，同时其 AI 释义和学习笔记保持可编辑。
- 通过 AnkiConnect 把选中内容添加到已配置的 Anki 牌组和笔记类型；默认牌组为 `Context2Anki`。
- 为单词卡片保存美式发音音频到 Anki 媒体库。
- 在单词笔记上用 Anki 标签记录所用的词典。
- 读取已有的 Anki 牌组、笔记类型和字段，再映射 Context2Anki 数据，不会改写已有的卡片模板。

## 环境要求

- Chrome 120 或更高版本
- Node.js 22 和 npm
- 安装了 AnkiConnect 的 Anki Desktop，用于卡片采集
- 一个支持的 AI 服务的个人 API Key：DeepSeek、OpenAI、Kimi 或 Gemini

## 从源码安装

```bash
npm ci
npm run build
```

打开 `chrome://extensions`，启用开发者模式，选择**加载已解压的扩展程序**，选中 `.output/chrome-mv3`。打开扩展选项页配置 AI 服务和 AnkiConnect。

## Anki 配置

在 Anki Desktop 运行的情况下：

1. 打开扩展选项页，点击**读取 Anki**。
2. 选择或输入目标牌组和笔记类型。
3. 映射必填的原文和释义字段；按需映射可选的音频、上下文、来源和去重字段。
4. 点击**创建 / 校验所选 Note Type**，然后点击**保存设置**。

已有的笔记类型会被校验但不会被改写。如果所选牌组或笔记类型不存在，显式的创建/校验操作会创建它。字段示例和去重行为见 [Anki 配置指南](docs/i18n/zh-CN/anki-configuration.md)。

## 开发

```bash
npm install
npm run dev
```

`npm run dev` 是开发工作流：WXT 会打开一个专用的 Chrome 配置文件，扩展已经装好。保存代码会触发扩展页面的热更新，以及对内容/后台脚本的快速重载，因此每次编辑后无需访问 `chrome://extensions`。专用配置文件存放在 `.wxt/chrome-data` 下，其扩展设置会持久化，不会影响你日常的 Chrome 配置文件。

请使用 WXT 打开的 Chrome 窗口来进行这套自动工作流。它有意与你的常规配置文件分开，因此日常 Chrome 中手动加载的 `.output/chrome-mv3` 扩展不会收到这些更新。

若要在你常规的已登录 Chrome 配置文件中测试，先启动 `npm run dev`，然后在那里把 `.output/chrome-mv3-dev` 作为已解压扩展加载一次。保持 dev 命令运行；后续的源码编辑会由 WXT dev 服务器提供。此工作流不要加载 `.output/chrome-mv3`：那是静态的生产构建，只在手动重载 Chrome 时才变化。

如需生产风格的产物，运行 `npm run build` 后再运行 `npm run zip`。加载 `.output/chrome-mv3` 获取构建好的已解压扩展，或使用生成的 ZIP 进行分发。

已确认的 MVP 范围记录在 [MVP 决策记录](docs/i18n/zh-CN/mvp-decision-record.md) 中，实现细节见 [架构文档](docs/i18n/zh-CN/architecture.md)。这两份文档覆盖早期 v1.1 PRD 和技术设计草稿中相冲突的假设。

## 文档

- [架构](docs/i18n/zh-CN/architecture.md)：运行时归属、卡片模型和安全边界。
- [AI 服务配置](docs/i18n/zh-CN/ai-provider-configuration.md)：DeepSeek、OpenAI、Kimi 和 Gemini 的设置、权限和排错。
- [Anki 配置](docs/i18n/zh-CN/anki-configuration.md)：牌组、笔记类型、字段映射、创建和去重行为。
- [浮动 UI 与视觉资源](docs/i18n/zh-CN/floating-ui.md)：选区行为、关闭规则、反馈状态和图标资源流程。
- [手动测试清单](docs/i18n/zh-CN/manual-testing.md)：浏览器、AI、音频和 Anki 的验收检查。
- [MVP 决策记录](docs/i18n/zh-CN/mvp-decision-record.md)：覆盖早期 v1.1 草稿的产品决策。
- [第三方服务边界](docs/i18n/zh-CN/third-party-services.md)：运行时请求、存储和服务方职责。

`docs/2026.07.29-*` 下带日期标记的 PRD、技术设计和参考分析保留了最初的规划和研究背景，它们不是当前行为的权威来源。

## 隐私

本扩展只读取当前选区及其邻近句子。它绝不向已配置的 AI 服务发送整页内容、Cookie、浏览历史或 Anki 集合内容。API Key 本地存储在扩展存储中，从不同步。完整的数据流披露见 [PRIVACY.md](docs/i18n/zh-CN/privacy.md)。

## 贡献与支持

参见 [CONTRIBUTING.md](docs/i18n/zh-CN/contributing.md)、[SUPPORT.md](docs/i18n/zh-CN/support.md)、[SECURITY.md](docs/i18n/zh-CN/security.md) 和 [CODE_OF_CONDUCT.md](docs/i18n/zh-CN/code-of-conduct.md)。CI 在每次推送和拉取请求时运行 `npm ci` 和 `npm run verify`。由于 CI 没有私有凭据或桌面 Anki 实例，真实的 AI 服务、词典、音频和 AnkiConnect 行为仍是手动清单的一部分。

## 许可证

源代码和文档在 [MIT License](LICENSE) 下提供。品牌资产不在其中；见 [THIRD_PARTY_NOTICES.md](docs/i18n/zh-CN/third-party-notices.md)。
