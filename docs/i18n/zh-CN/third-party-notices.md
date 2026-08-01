# 第三方声明

[English](../../../THIRD_PARTY_NOTICES.md) | **简体中文**

## 源依赖

运行时依赖声明在 `package.json` 中，其许可证元数据保留在 `package-lock.json` 中。Context2Anki 的直接运行时依赖目前均声明为 MIT 许可证。开发工具链中还包含 Apache-2.0 和 MPL-2.0 组件。

ODH 和 Saladict 为本项目的产品形态与浏览器边界用例研究提供了参考。Context2Anki 是一个独立的 Manifest V3 实现，并未有意复制它们的品牌或内置的词典内容。参见 `docs/2026.07.29-context2anki-reference-analysis.md`。

## 运行时服务

Context2Anki 不内置词典释义或发音音频。它在运行时按需请求这些内容，并且仅用于用户本人的查词或个人 Anki 卡片。DeepSeek 请求使用用户自己的 API Key。

使用 DeepSeek、必应词典、有道、Anki 和 AnkiConnect 仍须遵守各自的服务方条款。本仓库不授予对第三方响应、音频、名称或商标的任何权利。维护者在分发商店版本之前，应先核实各服务方的条款。

有道和必应的词典及音频端点是非官方公开网络端点，并非在公开 API 协议下提供。它们面向单次、由用户主动发起的查词；本扩展不会对其响应进行批量、缓存、聚合或再分发。商业使用、再分发或大规模自动化查询，需由用户或分发方事先向服务方取得授权。参见[第三方服务边界](third-party-services.md)。

## 品牌

MIT 许可证覆盖本项目的源代码与文档，但不授予 Context2Anki 名称或品牌的商标权利。`public/icon/`、`docs/assets/` 以及 `docs/logo-candidates.*` 下的文件不在 MIT 许可证授权范围内，除非另有说明。
