# Product C CN snapshot-C — 优化输入内容的原生实现

取证日期：2026-12-01
产物：`D:\ProgramFiles\Product C CN\resources\app\modules\ai-agent\harness.dll`（337 MB）、`ai_agent.dll`（278 MB）

## 1. JS 层没有这个功能

`resources/app/out`、`extensions/` 内检索 `优化输入`，只命中 `nls.zh-cn.messages.json` 的一条「无结果，请优化输入并重试」，与本功能无关。功能标签不在本地 i18n。

## 2. 实现位于 Rust 模块

`harness.dll` 内含 Rust 源路径字符串与错误消息：

```
harness\server\src\modules\chat\optimize.rs
chat.optimize_user_input
optimize_user_input
user_input cannot be empty
optimize_user_input llm_utils_chat failed
prompt_template_optimize_user_input_system_prompt
```

同一字符串表相邻出现字段名：`system`、`input_optimization`、`user_input`、`placeholder_map`。

## 3. 数据结构

`ai_agent.dll` 中：

```
struct OptimizeUserInputArgs with 5 elements   (末字段 placeholder_map)
struct OptimizeUserInputContext
OptimizeUserInputResponseoptimized_input
```

即请求参数 5 个字段，响应字段名为 `optimized_input`。

## 4. 提示词模板来自服务端

模板名 `optimize_user_input_system_prompt` 是配置键，不是内联字符串。`harness.dll` 的接口表包含：

```
/api/ide/v1/chat_prompt
/api/ide/v1/llm_raw_chat_prompt
```

结论：客户端按模板名向 `/api/ide/v1/chat_prompt` 取模板，再交给 `llm_utils_chat` 发起改写。提示词正文在服务端，本地不可得。

## 5. 待补

- `OptimizeUserInputArgs` 五个字段的完整名单（当前只确认 `placeholder_map` 为末位）
- 模板请求的鉴权方式与缓存策略
- 改写使用的模型标识
