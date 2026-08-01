# 翻译约定

英文文档是规范版本（canonical），`zh-CN/` 下为简体中文翻译。新增或修改英文文档时，请同步更新对应译文，并遵守以下约定。

## 通用规则

- 代码标识符（字段名、设置键、标签、命令、路径）保留英文并加反引号，例如 `` `UniqueKey` ``、`` `chrome.storage.local` ``。
- UI 文案必须与选项页、浮动卡片中的实际字符串逐字一致（含全角括号），例如 **读取 Anki**、**笔记类型（Note Type）**、**创建 / 校验所选 Note Type**。
- 每份译文第 3 行保留语言切换链接：英文版指向 `zh-CN` 译文，译文指回英文原文。

## 术语表

| 英文 | 中文 | 备注 |
| --- | --- | --- |
| deck | 牌组 | |
| Note Type | 笔记类型 | |
| Card Template | 卡片模板 | |
| (AI/dictionary) provider | 服务方 | 不用“服务商”“提供商” |
| capture | 采集 | “本页划词”专指 page capture 开关模式；不用“抓取” |
| added to Anki / collected | 已收录 | 与 UI 提示“该内容已收录到 Anki。”一致 |
| original text | 原文 | |
| meaning | 释义 | |
| (learning) notes | 学习笔记 | |
| context | 语境 | UI 字段标签为“上下文”，正文统一用“语境” |
| captured at | 采集时间 | 与 UI 字段标签一致 |
| UniqueKey | 去重标识 | 与 UI 字段标签一致；指 Anki 字段本身时用 `` `UniqueKey` `` |
| normalize | 归一化 | |
| Anki collection | Anki 集合 | 不用“收藏” |
| background worker | 后台 service worker | 首次出现后可用“后台 worker” |
| host permission prompt | 主机权限提示 | 指 Chrome 授权弹窗，不用“申请” |
| API Key | API Key | 不译作“API 密钥” |
| Security Advisory | Security Advisory（安全公告） | |
| unofficial public web endpoint | 非官方公开网络端点 | |
