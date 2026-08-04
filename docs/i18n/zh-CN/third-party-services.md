# 第三方服务边界

[English](../../third-party-services.md) | **简体中文**

Context2Anki 直接从扩展后台 service worker 与外部服务通信，没有中继服务器。

| 服务 | 端点边界 | 触发条件 | 发送的数据 | Context2Anki 存储 |
| --- | --- | --- | --- | --- |
| 有道词典 | `https://dict.youdao.com/jsonapi` | 在配置了有道时选中一个单词 | 选中的单词 | 不缓存词典响应 |
| 必应词典 | `https://cn.bing.com/dict/search` | 在配置了必应时选中一个单词 | 选中的单词 | 不缓存词典响应 |
| Wiktionary | `https://en.wiktionary.org/api/rest_v1/page/definition/{word}` | 在配置了 Wiktionary 时选中一个单词 | 选中的单词 | 不缓存词典响应 |
| Azure Translator | `https://api.cognitive.microsofttranslator.com/Dictionary/Lookup` 和 `/translate` | 配置 Azure Translator Key 后选中一个单词 | 选中的单词 | 不缓存翻译响应 |
| 词典音频 | 选择有道发音时使用白名单内的有道音频路径 | 播放音频或保存带音频的单词 | 选中的单词或发音标识 | 仅显式保存到用户 Anki 媒体的那份副本 |
| Azure Speech | `https://{region}.tts.speech.microsoft.com/cognitiveservices/v1` | 选择 Azure Speech 后播放或保存单词 | 选中的单词 | 仅显式保存到用户 Anki 媒体的合成音频 |
| DeepSeek | `https://api.deepseek.com/chat/completions` | 选中后点击 AI 触发器，或连接测试 | 选中文本及附近句子 | 单个已配置的 API Key 与模型设置 |
| OpenAI | `https://api.openai.com/v1/chat/completions` | 同上，在选中状态下 | 选中文本及附近句子 | 单个已配置的 API Key 与模型设置 |
| Kimi | `https://api.moonshot.cn/v1/chat/completions` | 同上，在选中状态下 | 选中文本及附近句子 | 单个已配置的 API Key 与模型设置 |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | 同上，在选中状态下 | 选中文本及附近句子 | 单个已配置的 API Key 与模型设置 |
| AnkiConnect | 仅限本机回环 HTTP | 读取配置、设置、重复检测或添加卡片 | 读取本地版本/牌组/笔记类型/字段元数据；发送显式的创建、搜索、笔记与媒体请求 | Context2Anki 保存所选名称和字段映射；笔记与媒体归 Anki 所有 |

任何第三方响应或音频都不会提交到本仓库。词典选择在扩展设置中是显式的。Context2Anki 不会同时查询两个服务方、聚合其响应，或静默回退到其他词典；服务方失败会展示给用户，以便保存到 Anki 的来源保持准确。

服务方失败被隔离在 `src/services/` 之后；将来新增已文档化的服务方可以扩展固定的服务方定义，而无需改动选区采集或 Anki 卡片行为。

从 AnkiConnect 读取的牌组名、笔记类型名和字段名始终保留在本机，永远不会包含在词典或 AI 请求中。

服务方设置、权限行为和故障排查详见 [AI 服务方配置](ai-provider-configuration.md)。

DeepSeek 账号与 Key 的配置步骤，以及其客户端 API Key 限制目前存在的分发不确定性，详见 [DeepSeek API Key 申请与配置](deepseek-api-setup.md)。

首次申请 Azure 资源时，请参阅 [Azure 翻译与发音服务配置](azure-services-setup.md)，其中列出了 Portal 中应该选择的 Microsoft 服务和 Key 获取位置。

## 开放词典实验

Wiktionary 服务方使用 Wikimedia 官方 REST 接口，返回英文释义。配置后，Azure Translator 会补充中文词典翻译。发音服务独立选择：有道选项使用当前有道音频端点，Azure Speech 选项使用选择的神经语音。Wiktionary 内容适用 Wikimedia 及对应来源页面标示的许可证；如果用户再分发包含 Wiktionary 文本的卡片，需要自行保留适用的署名和相同方式共享声明。

## 非官方词典与音频端点

Context2Anki 使用的有道词典响应、必应词典页面，以及有道或必应的发音音频路径，都是非官方公开网络端点。它们并非在公开 API 协议下提供，Context2Anki 也不会在本仓库中打包词典释义或音频。

- 这些端点面向阅读过程中的单次、由用户主动发起的查词。Context2Anki 不会对其响应进行批量、缓存、聚合或再分发。
- 保存到 Anki 媒体的音频是用户为个人卡片显式采集的那份副本。本仓库不授予对第三方响应、音频、名称或商标的任何权利。
- 对这些端点的商业使用、再分发或大规模自动化查询，需要用户或分发方事先向服务方取得授权。无论本扩展如何，服务方条款都可能限制或禁止此类使用。

2026-08-01 完成的公开资料核查没有发现当前消费者端点授予分发权限的依据；免责声明也不能创造这种授权。除非服务方提供书面许可，否则不要在 Chrome Web Store 版本中发布这些端点；应改用文档化的有道词典 API 和获得正式许可的微软词典、语音服务。详见[词典分发合规核查](dictionary-distribution-review.md)。
