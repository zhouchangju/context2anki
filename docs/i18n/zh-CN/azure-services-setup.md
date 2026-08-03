# Azure 翻译与发音服务配置

[English](../../azure-services-setup.md) | **简体中文**

Context2Anki 可以使用 Azure Translator 补充 Wiktionary 的中文释义，也可以使用 Azure Speech 的神经语音播放单词。两项服务可以只配置一项，也可以同时配置。

如果你只想先体验中文释义，先申请 Translator 即可；发音不配置 Azure Speech 时，插件仍可使用有道发音。

## 先准备 Azure 账号

1. 没有 Azure 订阅时，先打开 [Azure 免费账号](https://azure.microsoft.com/free/) 注册。
2. 登录 [Azure Portal](https://portal.azure.com/)。
3. 后续费用由你的 Azure 订阅承担。创建资源时如果有 `F0` 免费层，测试时优先选择；免费额度和价格以 Portal 当前显示为准。

## 一、创建 Translator 资源（中文释义）

### 找到正确的服务

在 Azure Portal 中选择“创建资源”，搜索 `Translator`。请选择：

- 名称：`Translator` 或 `Azure Translator`
- 发布者：`Microsoft`
- 类型：Azure 服务 / 单服务 Translator

不要选择 Marketplace 中的第三方应用，例如 `AI Easy Translator`、`Jint Translator` 或其他带 SaaS 标识的服务。

也可以直接打开[创建 Azure Translator 资源](https://portal.azure.com/#create/Microsoft.CognitiveServicesTextTranslation)。

### 创建时怎么填

1. 订阅：选择自己的 Azure 订阅。
2. 资源组：新建一个，例如 `Context2Anki`，或者使用已有资源组。
3. 区域：选择 **East Asia**。
4. 名称：自定义，例如 `Context2Anki-Translator`。
5. 定价层：如果显示 `F0`，测试时优先选择 `F0`。
6. 点击“查看 + 创建”，确认后点击“创建”。

本项目当前使用区域型 Key，因此建议选择地理区域并在插件中填区域代码；不要在没有确认兼容性的情况下选择 `Global`。

### 复制 Key

部署完成后：

1. 点击“转到资源”。
2. 左侧选择 `资源管理 → 密钥和终结点`。
3. 复制 `KEY 1`。

插件中的配置是：

```text
词典：Wiktionary
Azure Translator Key：粘贴 KEY 1
Translator Region：eastasia
```

## 二、创建 Speech 资源（神经语音）

### 找到正确的服务

在 Azure Portal 中选择“创建资源”，搜索 `speech` 或 `语音`，先勾选顶部的 **仅 Azure 服务**。请选择：

- 名称：`语音` / `Speech`
- 发布者：`Microsoft`
- 类型：`Azure Service`

不要选择 `Canary Speech`、`Speech AI`、`BitFractal Text to Speech` 等第三方 SaaS 服务。

### 创建时怎么填

1. 订阅：选择自己的 Azure 订阅。
2. 资源组：建议继续使用 `Context2Anki`。
3. 区域：选择 **East Asia**。
4. 名称：自定义，例如 `Context2Anki-Speech`。
5. 定价层：如果显示 `F0`，测试时优先选择 `F0`。
6. 点击“查看 + 创建”，确认后点击“创建”。

### 复制 Key

部署完成后：

1. 点击“转到资源”。
2. 左侧选择 `资源管理 → 密钥和终结点`。
3. 复制 `KEY 1`。

插件中的配置是：

```text
发音服务：Azure Speech 神经语音
Azure Speech Key：粘贴 KEY 1
Speech Region：eastasia
声音：en-US-JennyNeural
```

`Speech Region` 必须和 Speech 资源的区域一致。英文单词建议先使用 `en-US-JennyNeural`；也可以在插件中选择其他可用的神经语音。

## 三、保存插件设置

1. 打开 Context2Anki 选项页。
2. 在“词典、翻译与发音”中填写上面的 Key 和 Region。
3. 点击“保存设置”。
4. Chrome 如果请求 Azure 主机权限，确认允许。
5. 重新加载扩展并刷新英文网页。
6. 选中一个英文单词测试中文释义和发音。

推荐第一次只配置 Translator，确认中文释义正常后再配置 Speech。这样更容易判断问题来自哪一项服务。

## 常见问题

| 现象 | 检查方式 |
| --- | --- |
| 没有中文释义 | 词典必须选择 `Wiktionary`，Translator Key 不能为空，并确认 Region 填 `eastasia` |
| 发音仍是有道 | 将发音服务改为 `Azure Speech 神经语音`，并填写 Speech Key、Region |
| `401` / `403` | Key 复制错误，或 Key 与 Region 不属于同一个资源 |
| `429` | 达到服务配额或速率限制，稍后重试并查看 Azure 用量 |
| Chrome 权限被拒绝 | 回到设置页重新保存，并批准 Azure Translator 或 Speech 的权限 |
| 不想使用 Azure Speech | 发音服务改回 `有道发音`，无需 Speech Key |

## 安全和费用提醒

- Key 只填写在扩展选项页，不要发到聊天、截图、GitHub 或 Git 仓库。
- Key 保存在本机 Chrome 扩展存储中，不会写入项目文件。
- Translator 和 Speech 是两项独立的服务和额度；一个资源的免费额度不会自动覆盖另一个资源。
- 建议在 Azure Portal 的 Cost Management 中设置预算和费用提醒。
- 删除资源不会删除代码，但会使插件对应的服务请求失效。

官方参考：

- [Azure Translator 资源创建](https://learn.microsoft.com/en-us/azure/ai-services/translator/how-to/create-translator-resource)
- [Azure Speech 文字转语音](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/get-started-text-to-speech)
- [Azure Speech 区域](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/regions)
