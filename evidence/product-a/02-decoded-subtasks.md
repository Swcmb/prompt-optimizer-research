# Product A snapshot-A — businessSubTask 标识解码

工具：`tools/string-decoder/decode_electron_main.js`
目标：`D:\ProgramFiles\Product A\resources\app.asar!/out/main/electronMain.js`
方法：提取字符串数组函数 `OU()`、解码函数 `u0()` 与轮转 IIFE，在隔离 VM 中还原 `b(a,e)` 映射。

## 解码结果

源码中 `Bs` 对象的 12 个条目：

| JS 键 | b(a,e) 参数 | 解码值 |
|---|---|---|
| `gitCommitMessage` | `b(14630,26922)` | `git_commit_message` |
| `toolCallExplanation` | `b(21549,5674)` | `tool_call_explanation` |
| **`promptPolish`** | **`b(10449,-144)`** | **`prompt_polish`** |
| `projectImport` | `b(5807,17454)` | `project_import` |
| `projectDraftGeneration` | `b(33521,34810)` | `project_draft_generation` |
| `agentDraftGeneration` | `b(22859,10658)` | `agent_draft_generation` |
| `issueDraftGeneration` | `b(10332,14277)` | `issue_draft_generation` |
| `voiceDiscussionResearch` | `b(21209,36178)` | `voice_discussion_research` |
| `chatHandoffGeneration` | `b(30380,33386)` | `chat_handoff_generation` |
| `chatRecapGeneration` | `b(2035,-1924)` | `chat_recap_generation` |
| `sideChat` | `b(9076,25296)` | `side_chat` |
| `automationExecution` | `b(9058,25027)` | `automation_execution` |

## 含义

这是 12 类一次性后台任务的任务类型标识。每个标识对应 worker 侧的一套提示词模板。`prompt_polish` 与提交信息生成、工具调用解释、会话回顾并列，说明 Product A 把提示润色实现为**通用的短文本生成任务**，共用同一套 worker 调用、模型解析和流式收集框架。

复现命令：

```bash
node tools/string-decoder/decode_electron_main.js \
  evidence/product-a/extracted/out/main/electronMain.js \
  10449 -144 14630 26922
```
