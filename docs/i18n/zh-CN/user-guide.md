# Context2Anki 使用指南

Context2Anki 不是又一个“始终弹窗的查词插件”，而是一条从阅读现场到长期记忆的工作流：

1. 选中单词，快速查词。
2. 选中短语或句子，在上下文中理解它。
3. 只在你决定值得记忆时调用 AI，编辑结果，再保存到自己的 Anki 笔记。

<table>
  <tr>
    <th width="33%">01 · 打开本页划词</th>
    <th width="33%">02 · 选中英文内容</th>
    <th width="33%">03 · 编辑并保存到 Anki</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="../../assets/quick-start/01-enable-page.png" width="250" alt="Context2Anki 扩展图标显示 ON 角标" /></td>
    <td align="center" valign="top"><img src="../../assets/quick-start/02-select-english.png" width="250" alt="在网页中选中英文内容" /></td>
    <td align="center" valign="top"><img src="../../assets/quick-start/03-edit-and-save.png" width="250" alt="编辑 Context2Anki 卡片并保存到 Anki" /></td>
  </tr>
</table>

## 已经有这么多查词插件，为什么还要做 Context2Anki？

大多数查词插件优化的是前半段：尽快显示释义。Context2Anki 关注的是后半段：学习者判断一个表达是否值得记住，并把这个阅读瞬间变成一张真正可复习的卡片。

它的差异在于：

- **先保留上下文，再解释**：选中的短语和附近句子会一直显示，AI 解释不会脱离阅读语境。
- **AI 按需调用**：单词查词不会消耗 AI 请求；短语和句子只有在你明确点击后才会解析。
- **人机共同完成卡片**：释义和学习提示在保存前仍可编辑。
- **使用你自己的 Anki 结构**：读取已有牌组、笔记类型、字段和模板并进行映射，不改写已有模板。
- **本地优先**：只发送选中的文字和附近上下文，不发送整页内容；API Key 保存在扩展本地存储。

它有意不做整页翻译、批量抓取、AnkiWeb 同步或全自动制卡。目标是把一次有价值的阅读瞬间，变成一张好卡片。

## 三分钟开始使用

### 1. 安装扩展

在 Context2Anki 上架 Chrome 应用商店之前，请通过 GitHub Release 安装：

1. 打开[最新 GitHub Release](https://github.com/zhouchangju/context2anki/releases/latest)，展开 **Assets**，下载 `context2anki-X.Y.Z-chrome.zip`。GitHub 自动生成的两个 **Source code** 压缩包不是可安装的扩展程序包。
2. 把 ZIP 解压到一个准备长期保留的目录，并确认要选择的目录中直接包含 `manifest.json`；Chrome 后续仍会从这个位置读取扩展文件。
3. 打开 `chrome://extensions`，启用**开发者模式**，点击**加载已解压的扩展程序**，选择刚才解压的目录。

不要直接选择 ZIP，也不要在加载后删除或移动解压目录。开发者从源码运行请参阅主 [README](../../../README.zh-CN.md)。

### 2. 准备 Anki（查词可选，保存卡片必需）

启动 Anki Desktop，安装 [AnkiConnect](https://ankiweb.net/shared/info/2055492159)，插件代码为 `2055492159`。配置扩展时请保持 Anki 运行。

### 3. 配置扩展

打开扩展选项页。首次安装页面会展示同样的流程：

- 只有需要短语/句子解析时才需要保存 AI 服务和模型。
- 点击**读取 Anki**，选择目标牌组和笔记类型，至少映射“原文”和“含义”。
- 点击**创建 / 校验所选 Note Type**，再点击**保存设置**。

使用 DeepSeek 时，请按照 [DeepSeek API Key 申请与配置](deepseek-api-setup.md)完成账号注册、Key 创建、余额检查和连接测试。

默认的 `Context2Anki` 牌组和笔记类型可以通过显式操作创建。已有笔记类型只会被读取和校验，不会被改写。

如果要使用 Wiktionary 的中文释义或 Azure Speech 神经语音，请先按 [Azure 服务申请与配置](azure-services-setup.md) 创建对应资源，再把 Key 和 Region 填入“词典、翻译与发音”。只想先体验查词时，可以跳过 Azure，使用有道发音。

### 4. 在网页中使用

打开英文网页，点击 Context2Anki 工具栏图标；当前页徽章显示 `ON` 后才能划词。

- 选中一个英文单词：自动打开词典卡片。
- 选中短语或句子：点击 Context2Anki AI 图标进行解析。
- 按需编辑释义或学习提示。保存前可以选中文字进行加粗、调整字号或颜色，也可以清除格式。
- 点击 `+` 保存到 Anki。

页面开关会在刷新或导航后重置，避免每个网页都自动触发查词。

## 哪些数据会发到哪里

| 操作 | 发送的数据 | 目的地 |
| --- | --- | --- |
| 单词查词 | 选中的单词 | 选定的有道、必应或 Wiktionary 端点；可选 Azure Translator |
| 短语/句子 AI | 选中文本和附近句子 | 你配置的 AI 服务，仅在明确点击 AI 后发送 |
| 读取 Anki | 牌组、笔记类型和字段名 | 仅发送到本机 AnkiConnect |
| 保存卡片 | 编辑后的卡片、上下文、标题和 URL | 仅发送到本机 AnkiConnect |

扩展不会把整页内容、Cookie、浏览历史或 Anki 集合发送给 AI 服务。详见[隐私说明](../../../PRIVACY.md)和[第三方服务边界](third-party-services.md)。

## 常见问题

### 选中文字没有反应

点击当前网页的工具栏图标，确认徽章显示 `ON`。这个开关按页面生效，刷新或跳转后会重置。

### 查单词需要 AI API Key 吗？

不需要 AI API Key。Wiktionary 的中文翻译和 Azure Speech 发音需要用户自己配置对应的 Azure Key；短语和句子解析仍需要 AI API Key。使用 DeepSeek 时，请按照 [DeepSeek API Key 申请与配置](deepseek-api-setup.md)操作。

### 选项页读取不到 Anki

启动 Anki Desktop，确认安装了 AnkiConnect，再点击**读取 Anki**。默认地址是 `http://127.0.0.1:8765`。

### 会修改我已有的 Note Type 吗？

不会。已有字段和卡片模板只会被读取和校验；只有显式的创建操作才会创建新的牌组或笔记类型。

### 可以使用云端 AnkiConnect 吗？

不可以。扩展有意只接受 `127.0.0.1` 或 `localhost` 回环地址。
