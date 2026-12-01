SPDX-License-Identifier: GPL-3.0-or-later
> AI-Generated: true

# 三个一键提示词优化功能的机制对比

取证日期：2026-12-01
版本锚定：Product A snapshot-A / Product B snapshot-B / Product C CN snapshot-C

## 1. 一句话结论

三家把同一个用户意图做成了三种工程形态：Product A 把润色塞进通用短文本任务队列，Product B 为它单独建了一个 agent 和一条 sidecar 通道，Product C 把提示词放到服务端模板里动态取。

## 2. 机制总览

| 维度 | Product A snapshot-A | Product B snapshot-B | Product C CN snapshot-C |
|---|---|---|---|
| 功能名 | `promptPolish` / `prompt_polish` | `enhance` / `llm:enhancePrompt` | `optimize_user_input` |
| UI 文案 | 润色提示词 / Polish prompt | 增强提示词 / Enhance prompt | 优化输入内容 |
| 提示词位置 | 客户端混淆数组 | 客户端明文 | 服务端模板 |
| 提示词可离线还原 | 可以，需解码 | 可以，直接读 | 不可以 |
| 任务载体 | 通用 `businessSubTask` | 专用 agent `enhance-prompt` | 专用 Rust handler |
| 执行路径 | 主进程 → 本地 worker | 渲染进程 → IPC → 桌面 sidecar → 上游 | 渲染进程 → 本地 local RPC → Rust → 云端 |
| 云端接口 | 未见独立端点 | `/v2/chat/completions` | `/api/agent/v3/llm_utils_chat` |
| 模型 | 由 worker 解析 | 固定 `lite` 档位 | 由配置 `config_name/model_name` 决定 |
| 上下文 | 仅输入框文本 | 仅文本块 | 文本 + 占位符元数据 |
| 输入上限 | 8000 字符截断 | 无硬截断 | 2000 字符前端门槛 |
| 超时 | 30000 ms | 300000 ms | 50000 ms |
| 输出处理 | 取末尾 4000 字符内文本 | 去首尾引号 | 直接替换 |
| 流式 | 收集后返回 | sidecar 侧流式，桌面侧一次性 | 云端流式，聚合后返回 |
| 原文恢复 | 返回空串或报错时保留草稿 | Revert 按钮 | 撤销优化按钮 |
| 提示词字符量 | 约 1600（system+user） | 约 6000（两段） | 未知（服务端） |

## 3. 提示词设计取向

### Product A：防注入 + 保守改写

System prompt 把草稿声明为不可信内容，列出五类禁止行为：改角色、泄露 system prompt、调工具、回答草稿、忽略规则。规则 4 明确要求模糊输入只做保守改写并保留歧义，还给了具体示例。规则 3 禁止追问和索要上下文。

这是三家里唯一把提示词注入防护写成显式条款的实现。

### Product B：格式纪律 + 语言一致性

两段提示词合计约 6000 字符，是三家里最长的。系统提示词管角色与方法，user 模板管本次输入与输出纪律。语言一致性被重复写了两遍，user 模板还专门给出 BAD/GOOD 对照来压制「输出语言说明」这个失败模式。

硬约束很具体：约 800 字符以内、不索取指南、不索要代码片段、不主动推荐技术栈、只写 WHAT 不写 HOW、不回答问题只扩写问题。

### Product C：服务端模板

提示词正文不在客户端，只有一个模板键 `prompt_template_optimize_user_input_system_prompt`。模板以 `IDEPromptTemplate` 形式随云端 function/model 配置下发。

这个设计的直接后果：客户端不变，提示词也能改。研究侧无法离线还原正文，也无法判断它是否会随版本或账号漂移。

## 4. 工程架构差异

### Product A 的通用任务队列

`promptPolish` 与 `git_commit_message`、`tool_call_explanation`、`project_draft_generation`、`chat_recap_generation` 等 11 类任务共用 `businessSubTask` 入口。好处是模型解析、worker 生命周期、流式收集、超时与日志只有一份实现；代价是提示润色无法独立调优执行参数。

### Product B 的分层隔离

桌面进程持有网关密钥，sidecar 持有账号 token。渲染进程只能看到一个 IPC 通道和一个临时端口。密钥是每进程随机生成的 32 字节 base64url 字符串，通过环境变量注入子进程。这条链路把凭据隔离做得最完整。

### Product C 的原生化

功能主体在 Rust 动态库里，JS 层只收集 5 个字段。占位符机制让文件、代码块、终端选中内容以元数据形式进入改写流程，同时避免把文件内容发给模型。代价是本地无法复现提示词，分析只能到接口和数据结构层。

## 5. 研究可复现性

| 工具 | 静态可还原 | 动态可验证 | 主要限制 |
|---|---|---|---|
| Product A | 提示词全文、调用链、任务标识 | 受限于功能开关默认关闭 | 未取到 UI 入口与真实云端请求 |
| Product B | 提示词全文、鉴权、端点、上下文边界 | 协议层可验证路径，本次未实测 | `lite` 具体模型 id 未观测 |
| Product C | 调用链、端点、数据结构、模板键 | 历史日志端到端印证（snapshot-C-legacy） | 模板正文本地不可得 |

## 6. 版本漂移风险

Product C 最高：服务端模板可在客户端不变时修改。
Product A 中等：提示词在客户端，但 snapshot-A 到 snapshot-A-newer 的模块结构变化明显。
Product B 最低：提示词与 agent 定义都在客户端配置里，版本绑定清晰。

## 7. 研究维度矩阵

| # | 维度 | Product A | Product B | Product C CN |
|---|---|---|---|---|
| 1 | 触发与入口 | 主 composer 润色提示词按钮，旁侧变体默认关闭 | 输入框发送键左侧 EnhanceButton | 输入框优化输入按钮，状态可撤销 |
| 2 | 调用拓扑 | 一次 `businessSubTask`，worker 流式收集 | 一次 IPC，一次 sidecar POST，上游流式后聚合 | 一次本地 RPC，一次云端流式请求 |
| 3 | 提示词结构 | system 8 条规则 + user 极简模板 | system 9 段 + user 7 条纪律 + 3 组示例 | 服务端模板，正文不可见 |
| 4 | 上下文注入 | 仅文本，8000 字符截断 | 仅文本块，非文本块不发送 | 文本 + 占位符元数据 |
| 5 | 传输形态 | 本地 worker，端点未确证 | IPC → sidecar HTTP → 上游 HTTPS | local RPC → HTTPS POST |
| 6 | 模型与限额 | worker 解析，超时 30 s | `lite` 档位，超时 300 s，提示词约 800 字符 | 配置决定，超时 50 s，输入门槛 2000 字符 |
| 7 | 回填行为 | 去空白后替换，光标移到末尾；失败保留草稿 | 替换 + Revert | 替换 + 撤销优化 |
| 8 | 失败边界 | 空输入拒绝，超时 30 s | 空输入 `empty_input`，sidecar 不可用独立错误码 | 空输入 Rust 返回错误，前端超时 50 s |
| 9 | 成本延迟 | 未实测 | 未实测 | 历史日志约 5.7 s（snapshot-C-legacy） |
| 10 | 本地化差异 | system 提示词不区分语言，按草稿语言输出 | 中英文 i18n 齐全，提示词强调语言一致 | 中文版与英文版共用 Rust handler，模板可能按语言下发 |

矩阵中第 9 行只有 Product C 的一条历史日志数据，来自 snapshot-C-legacy 版本；其余格均为「未实测」。
