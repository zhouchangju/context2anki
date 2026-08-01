# 贡献指南

[English](../../../CONTRIBUTING.md) | **简体中文**

Context2Anki 欢迎那些保持其"从阅读到写入 Anki"最小化工作流的聚焦修复。

## 本地搭建

环境要求：Node.js 22+、npm、Chrome 120+，以及可选的 Anki Desktop 和 AnkiConnect。

```bash
npm ci
npm run dev
```

请使用 WXT 启动的 Chrome 配置文件。仅在手动测试 AI 行为时才配置个人的 DeepSeek API Key。

## 提交之前

```bash
npm run verify
```

为逻辑层面的 bug 添加 Vitest 回归测试。DeepSeek 和 AnkiConnect 的测试不得依赖真实凭据。涉及浮动卡片的改动应附上前/后对比截图，以及 `docs/manual-testing.md` 中相关的检查项。

保持 pull request 范围聚焦，并使用 Conventional Commit 风格的标题，例如 `fix: anchor trigger to pointer end`。请说明用户可见的行为、权限或数据流的变更，以及仍需手动测试的部分。

不要提交 `.wxt/`、`.env`、API Key、浏览器数据、Anki 集合或第三方词典/音频内容。
