# AI 服务方配置

[English](../../ai-provider-configuration.md) | **简体中文**

Context2Anki 一次只使用一个 AI 服务方、一个 API Key 和一个模型 ID。短语和句子分析只有在用户按下 AI 触发器后才会发送。

## 支持的服务方

| 服务方 | 默认模型 ID | 网络权限 |
| --- | --- | --- |
| DeepSeek | `deepseek-v4-flash` | 为向后兼容，已包含在扩展基础权限中 |
| OpenAI | `gpt-5.6` | 在保存或测试 OpenAI 设置时申请 |
| Kimi | `kimi-k2.6` | 在保存或测试 Kimi 设置时申请 |
| Gemini | `gemini-3.6-flash` | 在保存或测试 Gemini 设置时申请 |

模型 ID 可编辑，因为服务方的模型目录会独立于本扩展发生变化。如果某个默认 ID 已不再对某账号可用，请改用该服务方当前可用的 ID。

## 配置某个服务方

1. 打开扩展选项页。
2. 在 **AI 模型** 下选择 **DeepSeek**、**OpenAI**、**Kimi** 或 **Gemini**。
3. 确认或编辑模型 ID。
4. 输入由该服务方签发的 API Key。
5. 点击 **保存设置**。
6. 对于 OpenAI、Kimi 或 Gemini，接受 Chrome 针对该服务方的主机权限提示。
7. 设置保存后点击 **测试连接**。

切换服务方会替换已保存的那一个 API Key。Context2Anki 不会保留多个服务方账号或模型配置。因此切换服务方需要重新输入新服务方的 Key。

使用 **清除 API Key** 可从扩展存储中移除当前保存的 Key。

第一次使用 DeepSeek 时，请按照 [DeepSeek API Key 申请与配置](deepseek-api-setup.md)完成账号注册、Key 创建、余额检查和首次连接测试。

## 请求与响应边界

所有 AI 网络请求都由后台 service worker 发起。内容脚本无法读取 API Key，也无法提供请求 URL。

每个请求包含：

- 选中的文本；
- 其附近的句子语境；
- 已配置的模型 ID；
- 要求返回一个 JSON 对象的指令，该对象包含 `meaning` 和最多三条 `notes`。

Context2Anki 不会发送整页内容、Cookie、浏览历史或 Anki 集合数据。所有支持的服务方在浮动卡片或 Anki 写入器收到响应前，都会被归一化为同一个已校验的结果结构。

## 故障排查

| 现象 | 处理方式 |
| --- | --- |
| 设置页要求先保存再测试 | 先保存所选服务方、模型 ID 和 Key |
| Chrome 拒绝授予服务方权限 | 再次保存，并批准对该服务方确切 API 源的访问 |
| API Key 被拒 | 从所选服务方创建或复制一个 Key，并替换已保存的 Key |
| HTTP 400 或 404 | 确认模型 ID 存在且对该账号已启用 |
| HTTP 429 | 等待服务方的速率限制重置 |
| 响应无效或不完整 | 重试一次；若持续，改选同一服务方支持的其他模型 ID |

自动化测试在不使用真实凭据的情况下，验证端点选择、请求结构、响应解析、设置兼容性以及错误映射。真实连通性仍需人工检查，因为 API Key 永远不会存储在仓库或 CI 中。

## 词典翻译与发音

Wiktionary 返回英文释义。要补充中文翻译，请在 **词典、翻译与发音** 中填写 Azure Translator 资源的 Key 和区域。扩展会优先调用 Azure 的 Dictionary Lookup；词典没有结果时再回退到普通文本翻译。

发音与词典选择独立。选择 **Azure Speech 神经语音** 并填写 Speech 资源的 Key、区域和语音，或者选择 **有道发音**，继续使用现有的有道音频端点。只有配置并保存对应 Key 时才会申请 Azure 主机权限。Key 保存在扩展本地存储中，不会发送给内容脚本。

第一次使用 Azure 时，建议先阅读 [Azure 翻译与发音服务配置](azure-services-setup.md)。文档按 Portal 页面顺序说明了应该选择的 Microsoft 资源、`East Asia` 与 `eastasia` 的对应关系、`KEY 1` 的位置、Chrome 权限和常见错误。
