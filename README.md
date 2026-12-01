SPDX-License-Identifier: GPL-3.0-or-later
> AI-Generated: true

# prompt-optimizer-research

三个 AI IDE 的「一键优化提示词」功能机制研究：

- **Product A** — One-click Prompt Optimization
- **Product B** — Boost Prompt
- **Product C CN** — 优化输入内容

三者在交互上是同一件事：把用户随手写的一句话改写成结构完整、可直接交给模型的提示词。本研究拆解它们各自怎么实现——客户端如何触发、请求如何构造、提示词长什么样。

## 核心结论

| | Product A snapshot-A | Product B snapshot-B | Product C CN snapshot-C |
|---|---|---|---|
| 内部名 | `prompt_polish` | `enhance` / `llm:enhancePrompt` | `optimize_user_input` |
| 提示词 | 客户端混淆数组，已解码 | 客户端明文，已提取 | 服务端模板，本地仅有模板键 |
| 架构 | 通用 `businessSubTask` 队列 | 专用 agent + 本机 sidecar | JS → 本地 local RPC → Rust handler → 云端 |

详细对比见 `project-context/research/04-comparison.md`。

## Agent Skill

仓库包含一个符合 Agent Skills 开放格式的可移植提示词增强 Skill：

- **[Prompt Enhancer](skills/prompt-enhancer/SKILL.md)** — 将用户草稿改写为清晰、具体、可直接交给编程 Agent 或其他 AI 助手执行的提示词。
- 设计综合 Product A 的保守改写与约束保留、Product B 的语言一致性与输出纪律，以及 Product C 已确认的当前输入/提及占位符边界。
- 只输出增强后的 Prompt；不执行草稿任务，不虚构项目上下文，不把产品特定的字符上限和超时当成通用规则。

Skill 采用标准目录结构，入口文件为 `SKILL.md`，可按目标 Agent 的 Skill 安装约定复制整个 `skills/prompt-enhancer/` 目录。

## 完成度

| 工作流 | 状态 |
|---|---|
| 仓库与设计 | 完成 |
| Product A 机制还原 | 完成（提示词与调用链已解码） |
| Product B 机制还原 | 完成（22 项结论经独立复核） |
| Product C CN 机制还原 | 完成（历史日志端到端印证） |
| 受控对照实验 | 未执行，见 `project-context/research/05-experiment-status.md` |
| 横向对比报告 | 完成 |
| Prompt Enhancer Skill | 已创建 |

## 目录

| 路径 | 内容 |
|---|---|
| `project-context/specs/` | 设计与规格 |
| `project-context/research/` | 每工具机制笔记、横向对比、实验状态 |
| `evidence/<tool>/` | 原始证据，含短摘录与字节偏移 |
| `tools/` | 可复现脚本，含 Product A 字符串解码器 |
| `experiments/` | 固定输入集、评分标准、协议层调用工具 |
| `skills/prompt-enhancer/` | 标准 Agent Skill |

## 方法

证据分四级：L1 实测抓包、L2 静态提取、L3 行为推断、L4 公开资料。每条结论标注级别，可追溯到 `evidence/` 下的具体文件。

取证顺序是静态定位 → 动态验证 → 行为交叉。本次受「不做 UI 验证」约束，动态侧停在协议层可行性检查，没有模拟点击或截图。

## 版本锚定

| 工具 | 版本 | 取证日期 |
|---|---|---|
| Product A | snapshot-A | 2026-12-01 |
| Product B | snapshot-B | 2026-12-01 |
| Product C CN | snapshot-C | 2026-12-01 |

## License

Original material in this repository is licensed under GPL-3.0-or-later. See
[LICENSE](LICENSE).

Quoted excerpts from the analyzed clients remain the property of their
respective owners and are included for research and interoperability
documentation. See [NOTICE](NOTICE).
