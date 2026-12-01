# Product C CN snapshot-C — Rust handler

Two Rust artifacts contain the optimize handler:

- `modules/ai-agent/ai_agent.dll` — the live IDE ai-agent module; confirmed by
  runtime log (see `05-runtime-log-correlation.md`).
- `modules/ai-agent/harness.dll` — harness server build with the same route and
  template key. Likely the newer/agent-runtime implementation.

## 1. ai_agent.dll — live handler

### 1.1 Method registration

`ai_agent.dll` byte 162093701, handler method list:

```
create_session create_lite_session get_sessions ... stop_chat jump_queue_task
optimize_user_input chat_turn_cost_detail append_msg ...
```

`ai_agent.dll` byte 163159984 contains the standalone string
`optimize_user_input` in the ChatService string region.

### 1.2 Request/response types

- `OptimizeUserInputArgs` has 5 elements — `ai_agent.dll` byte 163545167:
  ```
  placeholder_map struct OptimizeUserInputArgs with 5 elements
  ```
  The five fields match the frontend payload: `user_input`, `placeholder_map`,
  `agent_type`, `custom_model_id`, `provider`.
- `OptimizeUserInputResponse` — `ai_agent.dll` byte 164868730:
  ```
  GetPinnedSessionsResponse OptimizeUserInputResponse optimized_input ...
  ```
  Response carries `optimized_input`; frontend also reads `trace_id`.

### 1.3 Cloud path and system prompt template

`ai_agent.dll` byte 163368920:

```
rust: optimize_user_input_cloud: entering cloud path
system
input_optimization
Cloud LLM returned error during input optimization:
Cloud stream error during input optimization:
Cloud llm_utils_chat failed for input optimization:
event apps\icube_server_rs\modules\ai-agent\src\domain\chat\service.rs:2193
```

`ai_agent.dll` byte 160726794, prompt-template name enum:

```
prompt_template_optimize_user_input_system_prompt
prompt_template_plan_base_prompt
prompt_template_plan_base_prompt_ext
...
```

So the system prompt is selected by key
`prompt_template_optimize_user_input_system_prompt`; the cloud call uses
function/scene `input_optimization`; messages have a `system` role plus the
user input.

## 2. harness.dll — same route, explicit optimize.rs

`harness.dll` byte 252158320, route table:

```
chat.optimize_user_input optimize_user_input harness\server\src\modules\chat\routes.rs
```

`harness.dll` byte 260126600, `optimize.rs:132` string cluster:

```
prompt_template_optimize_user_input_system_prompt
system
input_optimization
user_input
placeholder_map
event harness\server\src\modules\chat\optimize.rs:132
```

`harness.dll` byte 251444300: `OptimizeUserInputRequest` is a registered
request type.

`harness.dll` byte 251960534-251960700:

```
text user_input OptimizeUserInputRequest placeholder_map custom_model_id provider
optimized_input trace_id
```

Request fields: `user_input`, `placeholder_map`, `custom_model_id`, `provider`
(plus `agent_type` carried in common params). Response fields:
`optimized_input`, `trace_id`.

`harness.dll` byte 252159232 and 252159328, validation and error strings:

```
user_input cannot be empty
optimize_user_input llm_utils_chat failed
```

## 3. Prompt template content is not compiled in

The key is present in both DLLs, but no prompt body is adjacent. The template
is an `IDEPromptTemplate` item (`PromptKey`, `PromptVersion`, `PromptLabel`,
`MetaData`, `PromptList`) delivered through cloud function/model config:

- `harness.dll` byte 263511336:
  `struct IDEPromptTemplate with 5 elements`
- `harness.dll` byte 263298019:
  `IDEPromptTemplate PromptKey PromptVersion PromptLabel MetaData PromptListName
  Temperature PromptMaxTokens ...`

`ai_agent.dll` also has the error string
`build prompt template failed, prompt config:` (byte 160979xxx region), which
confirms rendering from a fetched prompt config.

Therefore the exact system-prompt text is server-side. See open questions.

## 4. Handler behavior (inferred)

1. Validate `user_input` is not empty (`user_input cannot be empty`).
2. Load system prompt by key `prompt_template_optimize_user_input_system_prompt`.
3. Render it with `user_input` and `placeholder_map`.
4. Call cloud `llm_utils_chat` with function `input_optimization`.
5. Aggregate streamed output into `optimized_input`, return `{optimized_input, trace_id}`.

Level: L2 for strings/routes/fields; L3 for the exact message assembly and
prompt rendering order.

## 5. Prompt fetching path (server-side template)

`ai_agent.dll` byte 173253126 contains the IDE API path table including:

```
api/ide/v1/chat_prompt
api/ide/v1/llm_raw_chat_prompt
```

`ai_agent.dll` byte 163627331, dynamic config `DynamicConfigAiFeatures`:

```
disablePromptFetching functionFilters ... customPromptTokenLimit ...
```

`ai_agent.dll` byte 162794405: `PlanPromptRenderServiceImpl`.
`ai_agent.dll` byte 164271431: `prompt_renderer`.
`ai_agent.dll` byte 163870022: `disable_prompt_fetching`.

Conclusion: prompt templates are fetched from the IDE prompt API
(`/api/ide/v1/chat_prompt`) and rendered by the prompt renderer, with
`disable_prompt_fetching` / `functionFilters` able to turn fetching off per
function. The optimize template body therefore lives on the server.
Level: L2 for endpoint/config strings; L3 for "optimize uses this exact
endpoint" (the generic prompt fetch path is shared; no optimize-specific call
site string was found).

## 6. Additional response/context types

`ai_agent.dll` byte 162527483:

```
OptimizeUserInputContext placeholder_map
```

`ai_agent.dll` byte 164868705:

```
GetPinnedSessionsResponse OptimizeUserInputResponse optimized_input
```

The context object carries `placeholder_map`, consistent with the renderer's
mention metadata being rendered into the prompt.
