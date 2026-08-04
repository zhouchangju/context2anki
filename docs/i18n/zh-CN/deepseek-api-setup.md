# DeepSeek API Key 申请与配置

[English](../../deepseek-api-setup.md) | **简体中文**

Context2Anki 使用你自己的 DeepSeek Platform API Key 解析短语和句子。单词查词不需要这个 Key。

> 本文已于 2026-08-04 对照 DeepSeek 官方平台和 API 文档核对。账号页面、可用模型和价格可能变化，请始终以文中链接的官方页面为准。

> **分发边界：**当前《DeepSeek 开放平台服务协议》第 2.4 条要求妥善保管 API Key，并写明不得把 Key 暴露在浏览器或其他客户端代码中。Context2Anki 当前会把用户填写的 Key 保存在 Chrome 扩展本地存储中，并由扩展后台 service worker 调用 DeepSeek。公开条款没有明确说明这种本地 BYOK 扩展模式是否被允许。本文只记录当前个人使用方法，不能作为 DeepSeek 已授权公开分发浏览器扩展的证据；公开宣称该集成已获允许前，应取得书面确认或改用用户自控后端。

## 一、创建 DeepSeek API Key

1. 打开 [DeepSeek Platform](https://platform.deepseek.com/)，注册或登录账号。
2. 打开 [API Keys](https://platform.deepseek.com/api_keys)。如果页面跳转到登录界面，完成验证后再次打开该链接。
3. 创建一个新的 API Key，并复制到 Context2Anki 中使用。

请像保护密码一样保护 API Key。不要把它提交到 Git，也不要放进截图、Bug 报告、共享文档或聊天消息。如果 Key 已经泄露，请在 DeepSeek Platform 的 API Keys 页面替换它。

## 二、检查 API 余额和当前价格

DeepSeek API 按 Token 计费。根据官方价格文档，费用会从充值余额或赠送余额中扣除。

- 在[模型与价格](https://api-docs.deepseek.com/quick_start/pricing/)页面查看当前模型和实时价格。
- 账号没有可用余额时，在官方[充值](https://platform.deepseek.com/top_up)页面添加余额。

不要把某个价格长期抄写在配置文档中而不再核对。DeepSeek 可以独立于 Context2Anki 调整模型、价格、限制或赠送额度。

## 三、配置 Context2Anki

1. 打开 Context2Anki 选项页。
2. 在 **AI 模型** 下选择 **DeepSeek**。
3. 第一次测试建议保留 `deepseek-v4-flash`，也可以填写当前 DeepSeek 账号已启用的其他模型 ID。截至本文核对日期，官方模型页面列出了 `deepseek-v4-flash` 和 `deepseek-v4-pro`。
4. 把 API Key 粘贴到 **API Key**。
5. 点击 **保存设置**。
6. 点击 **测试连接**。

Context2Anki 使用 DeepSeek 的 OpenAI 兼容地址 `https://api.deepseek.com`，不需要手动填写接口地址。

## 四、测试短语或句子解析

1. 打开英文网页，点击 Context2Anki 工具栏图标，直到徽章显示 `ON`。
2. 选中一个短语或句子。
3. 点击浮动的 AI 触发器。
4. 确认界面显示可编辑的释义和学习笔记。

AI 请求会包含选中的文本及其附近句子语境，不会包含整页内容、Cookie、浏览历史或 Anki 集合数据。

## 常见问题

| 现象 | 检查方式 |
| --- | --- |
| 测试连接时提示先保存 | 先保存服务方、模型 ID 和 API Key，再执行测试 |
| HTTP `401` | API Key 缺失、无效、已停用或复制错误；从 DeepSeek Platform 创建或重新复制有效 Key |
| HTTP `402` | DeepSeek API 余额不足；检查账号余额和充值页面 |
| HTTP `400` 或 `404` | 确认模型 ID 出现在当前官方模型列表中，并且该账号可以使用 |
| HTTP `429` | 请求超过当前账号的并发或速率边界；稍后重试 |
| API Key 已泄露 | 在 DeepSeek Platform 的 API Keys 页面替换旧 Key，并更新 Context2Anki 配置 |

使用 Context2Anki 的 **清除 API Key** 可以从扩展存储中移除已保存的 Key。Key 保存在 `chrome.storage.local` 中，不会同步，也不会写入本仓库或 CI。

## DeepSeek 官方资料

- [API Keys](https://platform.deepseek.com/api_keys)
- [首次调用 API](https://api-docs.deepseek.com/)
- [模型与价格](https://api-docs.deepseek.com/quick_start/pricing/)
- [API 错误码](https://api-docs.deepseek.com/quick_start/error_codes/)
- [DeepSeek 开放平台服务条款](https://cdn.deepseek.com/policies/zh-CN/deepseek-open-platform-terms-of-service.html)
