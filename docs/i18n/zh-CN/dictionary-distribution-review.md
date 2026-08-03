# 词典分发合规核查

[English](../../../docs/dictionary-distribution-review.md) | **简体中文**

> 核查日期：2026-08-01。本文是技术分发核查，不构成法律意见。

## 结论

当前使用的有道和必应网页端点尚不能视为已获准用于 Chrome Web Store 发布。公开可查的官方材料没有授予 Context2Anki 解析这些面向消费者的端点并展示或保存其结果、音频的权限。免责声明可以向用户说明边界，但不能创造许可，也不能代替服务方授权。

发布商店版本之前，应取得当前端点的书面许可，或者改用有正式授权的官方 API。

实验分支还加入了 Wiktionary 服务方。它调用 Wikimedia 文档化的 REST 接口，不抓取消费者网页，也不把词典数据打包进扩展；可以配合用户自己的 Azure Translator 和 Azure Speech 资源。Wiktionary 文本仍然带有适用的 Wikimedia/页面许可证和署名义务，这是风险更低的开放数据路径，不代表免除这些义务。

## 有道

Context2Anki 当前调用 `https://dict.youdao.com/jsonapi` 及其面向消费者的音频路径。有道官方的[有道词典 API 文档](https://ai.youdao.com/DOCSIRMA/html/dictionary/api/ydcd/index.html)记录的端点则是 `https://openapi.youdao.com/v2/dict`，要求应用 ID、应用密钥和请求签名，并说明该服务需要联系有道商务支持开通。同一页面还明确禁止缓存、再利用和转卖返回数据。

官方公开的联系渠道为 `010-8255-8901` 和 `AIcloud_Business@corp.youdao.com`。商店分发应通过该渠道取得协议并使用文档化 API，而不是继续使用未文档化的消费者端点。

## 必应

必应词典消费者页面只链接到通用的 [Microsoft 服务协议](https://www.microsoft.com/en-us/servicesagreement/)，没有发布允许第三方扩展解析 `/dict/search` HTML 或 `/dict/mediamp3` 音频的 API 许可。

微软正式记录的词典替代方案是 [Azure Translator Dictionary Lookup](https://learn.microsoft.com/en-us/azure/ai-services/translator/text-translation/reference/v3/dictionary-lookup)。如果需要发音音频，应另行使用有明确许可的语音或文本转语音服务，而不是消费者版必应媒体路径。

## 为什么免责声明不能解决授权问题

免责声明可以说明服务方名称和内容归各自权利人所有，并提醒用户遵守服务条款，但它不能：

- 授权自动访问未文档化的端点；
- 授予展示、保存或复制词典内容和音频的权利；
- 覆盖服务方合同、robots 规则、技术限制或著作权；
- 降低 Chrome Web Store 对第三方内容的审核要求。

仓库应继续保留第三方声明，但这些声明不能代替正式 API 协议。
