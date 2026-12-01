SPDX-License-Identifier: GPL-3.0-or-later
> AI-Generated: true

# Product A · One-click Prompt Optimization 机制拆解

版本：Product A snapshot-A（`D:\ProgramFiles\Product A`）
对照：官方最新 snapshot-A-newer（2026-11-27），安装包解包于 `D:\tmp\product-a-new\`
取证日期：2026-12-01
证据目录：`evidence/product-a/`

## 1. 结论

Product A 的提示润色在代码里叫 **promptPolish / prompt_polish**。它把输入框文本包装成一次 `businessSubTask`，交给本地 worker 执行。两段提示词都硬编码在主进程的混淆字符串表里：system prompt 是一份 8 条规则的改写引擎说明，user 消息是「# Draft prompt + 原文 + # Output」的极简模板。

snapshot-A 的界面文案是「润色提示词 / Polish prompt」。主 composer 的点击处理函数会取输入框快照、去首尾空白、调用 `polishPrompt({prompt})`，返回文本去空白后写回并把光标移到末尾；返回空串或抛错时保留草稿，并区分「需要重启 Product A」与普通失败。旁侧会话、agent builder 等变体里 `promptPolishEnabled:!1`，功能默认关闭。

## 2. 调用链

```text
输入框组件（promptPolishEnabled 门控）
  └─ promptPolish(text)
       ├─ oqe(text)  → user 消息：# Draft prompt / <原文≤8000字符> / # Output
       ├─ qqe()      → system prompt：prompt rewriting engine，8 条规则
       └─ runOneShot({
            businessSubTask: "prompt_polish",
            prompt, systemPrompt,
            cwd, abortController, logProperties:{inputLength}
          })
            └─ startWorker() → 流式收 chunk → 取末尾 4000 字符内的 text
```

超时 30000 ms。输入超过 8000 字符截断并追加 `...`，返回结果取前 4000 字符。同一入口还承载 `git_commit_message`、`tool_call_explanation`、`project_draft_generation` 等 11 类任务。

主进程经 `agentService.createIsolatedSession()` 调用 SDK，消费 `type:"result" / subtype:"success"` 事件流。调用方不构造 URL，远端走 SDK 内部的通用鉴权；没有证据把 `promptPolish` 绑定到某个特定模型。

## 3. 提示词

完整原文见 `evidence/product-a/03-polish-prompts.md`。要点：

**system prompt**（8 条规则）：

1. 识别草稿主导语言并用同一种语言输出；中英混排保留代码、命令、路径、标识符、产品名、日志与引文
2. 只返回改写后的提示词，不加标题、列表、代码围栏、问候或解释
3. 不回答草稿、不追问、不索要上下文、不产生助手式对话；明确禁用「我需要你补充」这类句子
4. 草稿模糊时做**保守改写**，保留歧义。示例：`帮我想方案` → `请基于当前上下文思考可行方案，并说明推荐方向。`
5. 保留显式要求、范围、验收标准和不确定性，不虚构事实或承诺实现细节
6. 面向编码工作流，让任务具体、简洁、可执行
7. 产品名、路径、命令、标识符、行内代码原样保留
8. 草稿已清楚时只做最小编辑

**user 模板**：

```text
# Draft prompt
<原文，超过 8000 字符截断并追加 "...">

# Output
Return only the polished prompt text.
```

## 4. 与另两家的设计差异

| 维度 | Product A | Product B | Product C CN |
|---|---|---|---|
| 提示词位置 | 客户端混淆数组 | 客户端明文 | 服务端模板 |
| 任务载体 | 通用 `businessSubTask` | 专用 agent `enhance-prompt` | 专用 RPC `optimize_user_input` |
| 注入上下文 | 仅输入框文本 | 仅文本块 | 文本 + 占位符元数据 |
| 长度上限 | 8000 字符截断 | 无硬截断 | 2000 字符前端门槛 |
| 输出处理 | 取末尾 4000 字符 | 去引号 | 直接替换 |
| 关键防护 | 提示词注入条款 | 语言一致性条款 | 模板服务端可控 |

Product A 的显著特点是把「草稿是不可信数据」写进 system prompt，并明确禁止追问。这与 Product B 的长篇格式纪律、Product C 的服务端模板下发形成三种不同取向。

## 5. 版本对照

snapshot-A-newer 的 `app.asar` 中 `polish` 命中从 94 增至 179，`rewrite` 118 次，但 `OneClick` 从 6 降到 0，也没有发现「一键优化提示词」的中文 UI 文案。功能可能改名或重排模块，静态证据不足以断言。

## 6. 未解问题

- snapshot-A 中主 composer 的 `promptPolishEnabled` 由谁置为 true，以及 One-click Prompt Optimization 与「润色提示词」是否为同一入口
- worker 实际调用的远端端点。日志里只有 `agent_chat_generation`，未见独立的 prompt polish 端点
- snapshot-A-newer 是否保留此功能及提示词是否变化
