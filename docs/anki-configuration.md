# Anki 配置指南

Context2Anki 通过本机 AnkiConnect 把阅读结果写入用户自己的 Anki 数据结构。扩展不要求固定牌组，也不要求使用默认 Note Type。

## 先理解三个 Anki 概念

- **牌组（Deck）**：笔记最终保存和复习的位置。
- **笔记类型（Note Type）**：定义一条笔记有哪些字段。
- **卡片模板（Card Template）**：属于 Note Type，决定如何用字段生成正反面卡片。

Context2Anki 保存笔记时选择牌组和 Note Type，不单独选择某张卡片模板。一个 Note Type 如果包含多个卡片模板，Anki 会按自己的规则生成对应卡片。

## 配置步骤

1. 启动 Anki Desktop，并确认 AnkiConnect 已安装。
2. 打开 Context2Anki 设置页，点击 **读取 Anki**。
3. 在 **目标牌组** 中选择已有牌组，或输入新牌组名称。
4. 在 **笔记类型（Note Type）** 中选择已有类型，或输入新名称。
5. 确认必填字段映射，按需配置可选字段。
6. 点击 **创建 / 校验所选 Note Type**。
7. 点击 **保存设置**。只有保存后，后续采集才会使用新配置。

“创建 / 校验”不会添加测试笔记。

## 字段映射

| Context2Anki 数据 | 是否必填 | 内容 |
| --- | --- | --- |
| 原文 | 是 | 选中的单词、短语或句子 |
| 释义 | 是 | 词典或 AI 生成并允许用户编辑的中文释义 |
| 发音 | 否 | 单词的美式音标 |
| 音频 | 否 | 写入 Anki 媒体库的发音引用 |
| 学习笔记 | 否 | 最多三条学习提示 |
| 上下文 | 否 | 选区所在句子；与原文相同时留空 |
| 来源标题 | 否 | 网页标题 |
| 来源链接 | 否 | 网页地址 |
| 采集时间 | 否 | 保存时的 ISO 时间 |
| 去重标识 | 否 | 原文与上下文生成的稳定哈希 |

每项数据只能映射到一个独立的 Anki 字段，避免后写入的数据覆盖先写入的数据。

## 两种常见配置

### 默认 Context2Anki

默认 Note Type 包含完整字段：

```text
Text
Pronunciation
Audio
Meaning
Notes
Context
SourceTitle
SourceUrl
CapturedAt
UniqueKey
```

如果它尚不存在，显式执行“创建 / 校验”会按这些字段创建 Note Type 和一张 Recognition 卡片模板。

### Anki Basic

对于只有 `Front` 和 `Back` 的 Basic Note Type，推荐：

```text
原文  → Front
释义  → Back
其他  → 不保存
```

这种配置可以正常添加笔记，但不会保存音频、上下文、来源或 `UniqueKey`。Context2Anki 会保留 Basic 原有的卡片模板，不会覆盖它。

## 已有类型与新类型

### 已有 Note Type

- 读取真实字段；
- 自动推断常见名称，例如 `Text/Meaning`、`Front/Back`；
- 校验必填字段、字段是否存在以及是否重复映射；
- 不增加、删除或重命名字段；
- 不修改已有卡片模板。

### 新 Note Type

- 使用当前映射中的非空字段创建；
- 使用“原文在正面、释义在背面”的 Context2Anki 模板；
- 只有用户点击“创建 / 校验”时才会写入 Anki；
- 输入的新牌组名称也会在该操作中创建。

## 去重行为

映射 `去重标识` 后，Context2Anki 使用以下内容生成哈希：

```text
normalize(原文) + "\n" + normalize(上下文)
```

保存前通过 `findNotes` 查询同一 Note Type 的对应字段：

- 相同原文、相同上下文：提示已经收录；
- 相同原文、不同上下文：允许分别保存；
- 来源 URL 不参与去重。

不映射 `去重标识` 时，扩展仍会调用 `addNote`，但无法提供上述精确重复检测。设置页会显示这一降级提示。

## 安全与数据边界

- AnkiConnect 地址只允许 `http://127.0.0.1` 或 `http://localhost`。
- 牌组、Note Type 和字段列表只在本机扩展与 AnkiConnect 之间传递。
- 这些 Anki 元数据不会发送给词典或配置的 AI 服务。
- 网页、词典和模型文本在写入 Anki HTML 字段前会转义。
- 扩展设置只保存在 `chrome.storage.local`。

## 常见问题

### 无法读取 Anki

确认 Anki Desktop 正在运行、AnkiConnect 已安装，并处理 Anki 弹出的扩展访问授权。

### 字段不在当前 Note Type 中

重新点击 **读取 Anki**，选择正确的 Note Type，并重新映射字段。Context2Anki 不会自动修改已有类型来修复缺失字段。

### 选择了 Note Type，但字段没有刷新

从下拉列表选择 Note Type 后，扩展会立即读取该类型的字段；也可以再次点击 **读取 Anki**。

### 为什么没有单独的卡片模板下拉框

Anki 的卡片模板属于 Note Type。Context2Anki 添加的是一条 Note，Anki 会根据所选 Note Type 的模板生成卡片。
