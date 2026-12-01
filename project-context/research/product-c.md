SPDX-License-Identifier: GPL-3.0-or-later
> AI-Generated: true

# Product C CN · 优化输入内容机制拆解

版本：Product C CN snapshot-C（`D:\ProgramFiles\Product C CN`）
取证日期：2026-12-01
证据目录：`evidence/product-c/`（8 份文件，含历史运行日志印证）

## 1. 结论

「优化输入内容」的实现主体是一段 **Rust handler**，位于 `ai_agent.dll` / `harness.dll`，JS 层只负责收集输入与展示结果。它把当前输入框文本和提及占位符表交给云端模板 `prompt_template_optimize_user_input_system_prompt`，由云端渲染 system prompt 并调用 `llm_utils_chat`。提示词正文**不在客户端**，属于服务端配置。

## 2. 调用链

```text
聊天输入框按钮  chat-input-v2-prompt-optimize-button
  └─ handlePromptOptimize
       └─ chatService.optimizeUserInput({
            user_input, placeholder_map, agent_type,
            custom_model_id, provider
          })
            └─ 本地 local RPC  packet {service:"chat", method:"optimize_user_input"}
                 └─ Rust ChatHandler::optimize_user_input
                      ├─ 渲染模板 prompt_template_optimize_user_input_system_prompt
                      │    输入：user_input + placeholder_map
                      └─ POST https://api.product-c.example/api/agent/v3/llm_utils_chat
                           function: input_optimization
                           HTTP streaming
                           └─ 聚合 → { optimized_input, trace_id }
  └─ 渲染进程替换输入框，按钮变「撤销优化」
```

## 3. 前端输入处理

`node_modules/@product-c/ai-modules-chat/dist/index.mjs` 里，点击时只发 5 个字段：

| 字段 | 内容 |
|---|---|
| `user_input` | 当前输入框纯文本，提及已替换为占位符 `${__file_1__}` 之类 |
| `placeholder_map` | 占位符元数据：文件/代码/文件夹只留 `{type,name,relatePath}`，终端选中留 `{type,selection}` |
| `agent_type` | 当前 agent 类型 |
| `custom_model_id` | 自定义模型 id |
| `provider` | 模型提供方 |

客户端超时 50000 ms。返回后读 `optimized_input`，失败时保留原文。遥测事件 `PromptOptimizeShow` 记录耗时、原文前 250 字符、结果前 250 字符与 `traceId`。

**上下文边界**：`index.mjs` 变体按上述规则裁剪占位符元数据，不含文件内容、仓库内容、对话历史、用户画像或项目配置。snapshot-C 另有一份 `4442` ai-chat/v2 实现，它把 `variables` 全量 `JSON.stringify` 后透传，裁剪规则只适用于 `index.mjs` 变体。RPC 的 `context` 里虽有 `project_id`、`workspace_folder`、`git_repos`、`terminal_info` 等字段，它们用于路由与身份标识，没有证据表明进入改写提示词。

## 4. Rust handler 与提示词模板

`ai_agent.dll` 中的字符串证据：

```text
rust: optimize_user_input_cloud: entering cloud path
system
input_optimization
Cloud LLM returned error during input optimization:
Cloud stream error during input optimization:
Cloud llm_utils_chat failed for input optimization:
```

模板键名枚举：`prompt_template_optimize_user_input_system_prompt`。

`harness.dll` 中同一模板键与字段名 `system`、`input_optimization`、`user_input`、`placeholder_map` 相邻出现，并指向源路径 `harness\server\src\modules\chat\optimize.rs`。

**模板正文不在本地**。它以 `IDEPromptTemplate` 形式通过云端 function/model 配置下发，字段包括 `PromptKey`、`PromptVersion`、`PromptLabel`、`MetaData`、`PromptList`。安装目录、用户配置、LevelDB、日志里都没有正文。

## 5. 云端请求

| 项 | 值 | 级别 |
|---|---|---|
| 完整 URL | `https://api.product-c.example/api/agent/v3/llm_utils_chat` | L2 |
| host 来源 | `resources/app/product.json` 的 `agent.product_c.normal`（构建号字段为 `tronBuildVersion`：`2.3.110868`） | L2 |
| 方法 | POST，HTTP streaming | L2 |
| function | `input_optimization` | L2 |
| 上游 | 不是 `api.product-c.example`，历史日志实测 `api.product-c.example` | L1（历史日志，版本 snapshot-C-legacy） |
| 请求体长度 | 历史日志 `body_len=8568` | L1 |
| 鉴权头 | `x-ide-token` / `Authorization` / `x-tt-token` 出现在 DLL 中；优化调用具体注入的头未完整记录 | L3 |

## 6. 历史日志的端到端印证

`AppData\Roaming\Product C CN\logs\20260624T145122\` 有一份 2026-06-24 的既有会话日志，客户端版本 snapshot-C-legacy。关键行：

```text
renderer.log:1136   executeRequest, chat optimize_user_input, cost: 0
renderer.log:1145   executeRequest success, chat optimize_user_input, cost: 5700
ai-agent stdout:1359  [RPC] service:"chat", method:"optimize_user_input"
ai-agent stdout:1363  rust: optimize_user_input_cloud: entering cloud path
ai-agent stdout:1366  request url https://api.product-c.example/api/agent/v3/llm_utils_chat
ai-agent stdout:1369  [native_net] POST, body_len=8568
ai-agent stdout:1370  Status: 200 OK
ai-agent stdout:1389  [NativeHTTPClient/Stream] EOF
```

一次点击对应一次本地 RPC、一次云端流式请求、约 5.7 秒总时长。版本 snapshot-C-legacy 与静态分析目标 snapshot-C 不同，但方法名、端点与流程一致。

## 7. 与另外两家的关键差异

Product C 把提示词放在服务端，靠模板键动态取；Product B 把提示词硬编码在客户端；Product A 的情况见 `product-a.md`。这决定了三家在「可离线还原程度」上的差别，也决定了版本升级后提示词是否会静默改变——服务端模板可以在客户端不变的情况下调整。

## 8. 未解问题

- 服务端模板正文。当前最高价值缺口。
- `{user_input}` / `{placeholder_map}` 的确切占位符语法与渲染顺序。
- 云端 JSON 的具体嵌套结构（顶层字段还是在 `scene_params` 内、消息角色、是否带 `stream:true`）。
- 是否携带对话历史。前端与 handler 参数层面看不到，判为高置信 L3。
- 鉴权头的实际注入集合。
- snapshot-C 中 `index.mjs` 与 `4442` ai-chat/v2 两套前端实现各自在什么模式下挂载。历史日志里 `is_solo_mode=true`，遥测参数只有 `{"duration":5730}`，与 `index.mjs` 的字段集合不同。
