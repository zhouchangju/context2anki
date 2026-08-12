# 架构

[English](../../architecture.md) | **简体中文**

Context2Anki 是一个基于 Manifest V3 的 Chrome 扩展，使用 WXT、React、TypeScript 和 Zod 构建。

## 运行时流程

```text
工具栏图标或右键菜单开关 → activeTab 按需注入 / 页面模式 → 选区 → 后台 service worker → 服务方 / AnkiConnect
```

后台 worker 创建页面/选区右键菜单项。每个文档首次点击工具栏图标或右键菜单时，Chrome 的 `activeTab` 授权允许它把扩展包内的页面脚本注入当前标签页；后续点击只切换已经运行的脚本。页面模式仅保存在文档内存中，用户操作前不会注入，导航后会重新回到关闭状态，也不会写入用户设置。只有处于开启状态时，它才会采集当前选区、附近的句子、标题和 URL。它在 Shadow DOM 根节点内渲染浮动卡片，因此页面 CSS 不会影响扩展 UI。

- 单个英文单词会自动调用所选的有道或必应适配器。
- 多词选区会显示一个显式的 AI 触发器；只有点击它才会调用已配置的 AI 服务方。
- 后台 worker 负责网络请求、API Key、音频获取、AnkiConnect 调用以及设置。内容脚本永远不会读取 API Key。
- 紧凑的 AI 触发器通过 `chrome.runtime.getURL` 加载打包的、可被网页访问的图标；它不会从页面或远程主机获取。
- 关闭本页划词会清除可见的卡片并使其当前请求 ID 失效；迟到的服务方响应无法再次打开卡片。标签页导航也会清除工具栏的 `ON` 徽标。

## 浮动 UI 生命周期

内容 UI 把紧凑的多词触发器放置在拖拽结束点，并将其约束在视口内。结果卡片选择选区中垂直空间更大的一侧，然后把高度限制在可用视口范围内。

页面滚动或指针离开时，卡片保持打开。只有用户按下 Escape、在 Shadow DOM UI 之外点击，或发起新选区时才会关闭。网络动作会保留现有界面，仅把受影响的控件替换为转圈加载。Anki 写入成功或重复时，会用对勾替换加号图标，而不是重建整张卡片。

如果 Chrome 在页面打开期间重新加载扩展，内容脚本会检测到失效的扩展上下文，并提示用户刷新页面，而不是暴露 Chrome 的原始错误。

## 模块

- `src/domain/`：共享类型、Zod schema、转义与归一化。
- `src/services/`：服务方与存储边界。`ai.ts` 把支持的 AI 服务方归一化为同一个结果契约。
- `src/entrypoints/`：浏览器生命周期与 React UI。

## 词典选择

已保存的 `wordDictionaryId` 会为后续的单词查询精确选定一个服务方。后台 worker 通过 `services/dictionary.ts` 路由；浮动 UI 与 Anki 写入器消费同一个 `LookupResult` 结构，与服务方无关。实验性的 Wiktionary 服务方返回英文释义，也可以通过用户自己的 Azure Translator 资源补充中文翻译。发音是独立设置，可以选择有道音频或 Azure Speech 神经语音。这保留了单一结果的产品边界，而不是把卡片变成多词典聚合器。

## AI 服务方选择

设置中保存一个 `aiProviderId`、一个 API Key 和一个模型 ID。DeepSeek、OpenAI、Kimi 和 Gemini 使用由扩展持有的固定 HTTPS 端点；网页消息无法提供请求 URL。对于在服务方选择功能出现之前保存的设置，DeepSeek 仍是向后兼容的默认值。

只有 DeepSeek 是安装时的主机权限。其他服务方的源是可选的，会在用户从设置页保存或测试该服务方时再申请。

设置、切换语义和故障排查详见 [AI 服务方配置](ai-provider-configuration.md)。

## Anki 模型

选项页会从用户本地 Anki 集合中读取 `deckNames`、`modelNames` 和 `modelFieldNames`。已保存的 Anki 目标包含：

- 一个牌组名；
- 一个笔记类型名；
- 一份从 Context2Anki 的语义字段到该笔记类型所拥有字段的映射。

`Text` 和 `Meaning` 是必填映射。发音、音频、学习笔记、语境、来源元数据、时间戳以及 `去重标识` 是可选的。常见笔记类型如 `Basic` 会被推断为 `Text → Front`、`Meaning → Back`，但用户在保存前需确认映射。

`setupAnki` 不会修改已有笔记类型或其卡片模板。它只校验映射的字段是否存在。如果所选牌组或笔记类型不存在，显式的创建/校验操作会基于所选映射创建它。

当映射了 `去重标识` 时，重复检测使用归一化后的选中文本加上语境。没有该映射时，划词仍可工作，但扩展层面的精确重复检测不可用。单词笔记会收到 `dictionary-youdao`、`dictionary-bing` 或 `dictionary-wiktionary` 标签。Anki 卡片模板由所选笔记类型拥有；Context2Anki 添加笔记时不会单独选择某个卡片模板。面向用户的映射契约详见 [Anki 配置](anki-configuration.md)。

## 安全边界

词典与 AI 请求使用经白名单放行的 HTTPS 端点。AnkiConnect 被限制为本机回环 HTTP 地址。网页、词典和模型输出都被视为数据，在写入 Anki 字段前会被转义。用户在含义和学习提示中添加的强调样式，只会以结构化的加粗、颜色和字号白名单跨越后台边界；任意 HTML 和 CSS 都不会被接受。
