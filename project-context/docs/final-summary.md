SPDX-License-Identifier: GPL-3.0-or-later
> AI-Generated: true

# 研究交付摘要

日期：2026-12-01
仓库：`D:\prompt-optimizer-research`

## 交付内容

针对 Product A One-click Prompt Optimization、Product B Boost Prompt、Product C「优化输入内容」三个功能，完成机制层面的静态拆解与横向对比。三个工具的提示词位置、调用链、上下文边界、请求形态都已落到证据文件。

## 最重要的三个结论

1. **提示词位置决定了可研究性**。Product B 明文硬编码在 `app.asar`，Product A 存在混淆字符串数组里（已解码），Product C 放在服务端模板里且本地只有键名。只有 Product C 的正文无法离线取得。
2. **架构取向各不相同**。Product A 把润色做成 12 类 `businessSubTask` 之一，共用通用 worker；Product B 为它建了专用 agent 和本机 sidecar，凭据隔离最完整；Product C 把主体放进 Rust 动态库，JS 层只收 5 个字段。
3. **上下文都很克制**。三家都只传当前输入。Product C 额外传提及占位符元数据，Product B 会丢掉非文本块，Product A 只取编辑器快照。

## 证据强度

- Product A：L2 完整提示词与调用链，UI 文案与回填行为已独立核对
- Product B：L2 完整提示词与调用链，22 项独立复核中 21 项确认
- Product C：L2 调用链与端点，20 项独立复核中 17 项确认；另有 snapshot-C-legacy 历史日志端到端印证

## 未完成项

- 108 次受控对照实验未执行。用户要求不做 UI 验证，协议层请求的最后三段（Product A 开关、Product B 临时端口、Product C 模板嵌套）在无 UI 触发时无法补齐，详见 `project-context/research/05-experiment-status.md`。
- Open Code Review 门禁判定 BLOCKED。本地 `ocr` CLI 可用且规则已生成，但 LLM endpoint 未配置，正式审查未能运行，详见 `project-context/research/06-review.md`。

这两项属于明确的能力边界，报告没有给出任何未经实测的效果或延迟结论。
