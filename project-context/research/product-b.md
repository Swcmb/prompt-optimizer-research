SPDX-License-Identifier: GPL-3.0-or-later
> AI-Generated: true

# Product B · Boost Prompt 机制拆解

版本：Product B snapshot-B（`D:\ProgramFiles\Product B`）
取证日期：2026-12-01
产物指纹：`app.asar` sha256 `42e3c7cf05a21e1a…`，完整值见 `evidence/product-b/extraction.json`
验证状态：22 项结论经独立复核，21 项确认，1 项引用行号错误已修正（详见 `evidence/product-b/`）

## 1. 结论

Boost Prompt 的改写提示词**完整地硬编码在客户端**，两段合计约 6000 字符，明文可读。改写请求经本机 sidecar 转发到上游模型，模型档位固定为 `lite`。整条链路不注入任何仓库上下文、对话历史或用户画像，只传输入框里的纯文本。

## 2. 功能身份

界面叫 Boost Prompt，代码里叫 **enhance**。

| 键 | 简体中文 | 英文 |
|---|---|---|
| `input.enhance.title` | 增强提示词 | Enhance prompt |
| `input.enhance.enhancing` | 增强中... | Enhancing... |
| `input.enhance.revert` | 恢复原文 | Revert to original |
| `chatInput.enhance.tooltip` | 增强提示词 | Enhance prompt |
| `chatInput.enhance.failed` | 增强失败 | Enhance failed |

简体中文值在 `renderer/assets/i18n-Bddor7Di.js` 第 20 行、`resources/extensions/im-channels/ui/assets/im-cloud-assistant-host-CBWjt6mL.js` 第 70 行；英文在第 2 行与第 53 行。

`revert` 与 `enhancing` 两个状态说明：改写就地替换输入框内容，原文另存备份，用户可一键还原；改写与主对话是两条独立通道。

## 3. 调用链

```text
渲染进程 EnhanceButton（聊天输入框工具栏，发送键左侧）
  └─ handleEnhancePrompt()          守卫 minTextLength，取 toContentBlocks()
       └─ onTriggerEnhance(blocks)  → blocksToText()，只保留 type==='text' 的块
            └─ IPC invoke  llm:enhancePrompt
                 └─ 主进程 handleEnhancePrompt(service, { text })
                      ├─ text 为空 → { success:false, code:"empty_input" }
                      ├─ service.getSidecarEndpoint()  ← 失败即 sidecar_unavailable
                      ├─ service.createClient(endpoint) → CliPulseClient
                      ├─ client.runAgent({
                      │     systemPrompt: Ur,
                      │     userPrompt:   Wr.replace('{input}', text),
                      │     agentName:    'enhance-prompt',
                      │     model:        'lite'
                      │  })
                      │     └─ POST {sidecarEndpoint}/api/v1/llm/completions
                      ├─ 失败 → { success:false, code:"llm_error" }
                      └─ stripWrappingQuotes(text) → { success:true, text }
                           └─ 渲染进程 replace() 写回输入框，保留原文备份
```

## 4. 提示词

### 4.1 system prompt（`Ur`，2986 字符）

原文见 `evidence/product-b/prompt-full.txt`。骨架：

1. 角色设定：Prompt Engineering Expert，服务对象是「写代码的 AI 助手」
2. 任务：保持核心目的，把提示词改写得更有执行力
3. 分析流程：识别主目标、标注歧义与缺口、检查指令清晰度、补上下文
4. 七条改写原则：写清指令、补必要上下文、设显式参数与约束、结构化输出、加示例、匹配语气与复杂度、去冗余
5. 五条否定约束：不索取指南、不索要代码片段、不主动推荐技术栈、只写 WHAT 不写 HOW、不回答问题只扩写
6. 语言约束：严格跟随输入语言
7. 长度约束：约 800 字符以内
8. 格式：只输出改写结果
9. 两个 few-shot：产品需求扩写、语气改写

### 4.2 user 模板（`Wr`，3010 字符）

原文见 `evidence/product-b/prompt-lite.txt`，含 `{input}` 占位符。

结构与 system prompt 有重叠，但重心在格式纪律：六条语言一致性规则、禁止输出语言分析标签、必须做实质改写（原文已清楚也要轻度润色）、不得以未完成的列表或悬空冒号结尾。附三组中英混排示例和一组 BAD/GOOD 对照，专门压制「输出语言说明」这个失败模式。

两段并行下发：system 管角色与方法，user 管本次输入与输出纪律。

同一段 system prompt 另有一份副本注册在 `cli/product.json`，键名 `enhance-prompt-system-prompt`，与 agent 定义 `enhance-prompt` 绑定，`models:["lite"]`、`tools:[]`。

## 5. 请求形态

| 项 | 值 | 级别 |
|---|---|---|
| 通道 | IPC `llm:enhancePrompt` | L2 |
| HTTP | `POST {sidecarEndpoint}/api/v1/llm/completions` | L2 |
| 请求体 | `{ systemPrompt, userPrompt, agentName:"enhance-prompt", model:"lite" }` | L2 |
| temperature / maxTokens / maxTurns | 调用方未传，序列化时被丢弃，走 CLI 默认值 | L2 |
| 超时 | 300000 ms | L2 |
| 鉴权（桌面→sidecar） | `Authorization: Bearer <每进程随机 32 字节 base64url>`，密钥由 `main/gateway-secret.js` 的 `getGatewaySecret()` 生成并注入子进程环境 | L2 |
| 鉴权（sidecar→上游） | `Authorization: Bearer <账号 accessToken>` | L2 |
| 流式 | 桌面侧一次性响应；sidecar 向上游 `stream:true`，收集完再回包 | L2/L3 |
| 模型 | `lite`，按当前模型的 `relatedModels.lite` 解析 | L2/L3 |

## 6. 架构含义

改写请求先落到本机 sidecar（`main/sidecar-entry.js`，独立进程，启动参数带 `--token`），再由 sidecar 转发上游。三个可观测后果：

1. 改写依赖 sidecar 存活，`sidecar_unavailable` 是独立错误码，与网络失败分开。
2. 主进程独占 sidecar 端点与网关密钥，渲染进程拿不到。
3. 改写复用主对话的鉴权与配额通道，消耗与聊天同源。

## 7. 上下文注入

只有输入框的文本块。`blocksToText()` 过滤 `type==='text'` 后以换行拼接；非文本块留在编辑器里，应用改写时重新挂回，从不发送。

不注入对话历史、仓库文件、选中文件、用户画像、项目配置、MCP 上下文。渲染进程虽传入 `sessionId` 与 `model`，服务层只转发 `sessionId`，daemon 只读 `text`，两者都到不了模型。

## 8. 未解问题

- sidecar 向上游的实际 `productEndpoint` 与 wire 编码未实测（L3 推断：`${endpoint}/v2/chat/completions`，SSE 或分块 JSON）。
- `lite` 在运行时的具体模型 id 未观测，只有静态 `relatedModels.lite` 映射。
- preload `desktop:invoke` 到 daemon RPC handler 的中间跳转未完全追踪，两端已确认。
- 按钮可见性条件由 `enhancePromptConfig` 控制，`Ng`/`N()`/`rd` 三个门控量的确切含义未解。
