# Product C CN snapshot-C — Cloud request construction

## 1. Endpoint constant

`harness.dll` byte 263597889, endpoint path table:

```
/api/agent/v5/generate
/api/agent/v5/invoke
/api/agent/v5/compact
/api/agent/v5/stop
/api/agent/v3/llm_utils_chat
```

`ai_agent.dll` byte 165574272 contains `text/event-stream`; the same DLL has
`fetch_stream_v2` and `native_net::stream` log sites used by the optimize path.

Endpoint: `POST /api/agent/v3/llm_utils_chat`.

## 2. Base host

`resources/app/product.json`:

- line 1692-1694:
  ```
  "agent": {
      "product-c": {
          "normal": "https://api.product-c.example"
  ```
- line 1638-1640 (for comparison):
  ```
  "iCubeAgent": {
      "normal": "https://api.product-c.example"
  ```

Runtime log confirms the LLM call uses the `agent` host
`api.product-c.example`, not `api.product-c.example`
(see `05-runtime-log-correlation.md`, ai-agent log line 1366/1369).

Full URL: `https://api.product-c.example/api/agent/v3/llm_utils_chat`.

## 3. Request body fields

`harness.dll` byte 252715572, cloud request struct field run:

```
log_id trace_id function usage messages message scene_params
session_id conversation_id user_input chat_mode access_type request_type
tools tool_choice queue_id request_seq metadata config_name
is_custom_model provider config_source custom_model_uniq_id biz_context
api agent v3 llm_utils_chat
POST
```

`harness.dll` byte 251189600, a second copy of the same shape:

```
is_remote_req usage function scene_params conversation_id metadata
config_name model_name queue_id request_seq
...
text role user from search_replace_fix messages config_source
is_custom_model provider
```

So the body is a chat-completions-style object with:
- `function` = `input_optimization` (scene selector)
- `messages` = system prompt + user input
- `scene_params` = scene parameters
- `user_input`, `placeholder_map` (optimize-specific)
- model selection fields: `config_name`, `model_name`, `is_custom_model`,
  `provider`, `custom_model_uniq_id`, `config_source`
- routing/telemetry fields: `session_id`, `conversation_id`, `queue_id`,
  `request_seq`, `metadata`, `biz_context`, `usage`
- `POST` method

Exact JSON nesting is not logged; treat field presence as L2 and nesting as L3.

## 4. Authentication

`ai_agent.dll` byte 160903213:

```
Authorization x-ide-token x-tt-token
[HubNetService] auth headers updated
[HubNetService] invalid credential header
```

`harness.dll` byte 254379948, header-name table:

```
authorization x-ide-token x-app-id x-app-version User-Agent x-device-id
x-ide-version X-Request-ID Last-Event-ID X-IDE-Request-ID x-ide-version-code
...
```

Runtime log (line 1365) shows the non-secret client headers actually attached
for the optimize call:

```
x-app-id, x-app-version, x-ide-version-code, x-app-version-code,
x-custom-trace-id, x-flow-traceparent, x-device-brand, x-device-cpu,
x-device-id, x-machine-id, x-os-version, x-device-type,
x-ide-version, x-ide-version-type, request-traffic-type
```

The log line reports `headers_count=27` while the printed subset is 15, so
auth headers (`x-ide-token` / `Authorization`) are added outside the logged
subset. Exact injection point is L3.

## 5. Streaming behavior

Local renderer -> ai-agent: non-streaming request (`sendRequest("request")`).

ai-agent -> cloud: HTTP streaming.

`ai_agent.dll` byte 163368920 and runtime log lines 1364-1389:

```
[HTTP/Stream] start fetch_stream_v2
[NativeHTTPClient/Stream] Generated request_id ...
[NativeHTTPClient/Stream] ... Status: 200, LogID: ...
[NativeHTTPClient/Stream] DONE
[NativeHTTPClient/Stream] EOF
```

Observed body size: `body_len=8568`; response assembled size:
`response_size_bytes: Some(789)`. Total wall time about 5.7 s.

The optimize handler consumes a stream, aggregates it, and returns one JSON
object `{optimized_input, trace_id}` to the renderer. The presence of
`text/event-stream` in `ai_agent.dll` plus `Cloud stream error during input
optimization` indicates SSE/chunked streaming; the exact media type is L3.

Level: L2 for endpoint, host, fields, headers; L3 for body nesting and SSE type.

## 6. Scene/function enum

`ai_agent.dll` byte 165742209 contains the complete cloud function/scene list:

```
chat
fast_apply_fix
fast_apply
git_ai
plan
plan_fix_json
proposal
proposal_intent
search_replace_fix
query_rewrite
input_optimization
title_generation
icon_generation
custom_agent_generation
image_ocr
utils
system_diagnosis
```

`input_optimization` is a first-class function name, sibling of `title_generation`
and `query_rewrite`; it selects the server-side task.

`ai_agent.dll` byte 165228745 lists it in `ModelConfigInfo` / `ModelDetailInfo`
adjacent enums (`default`, `input_optimization`, `title_generation`,
`image_ocr`, ...), so the model config can be selected per function.

Level: L2.
