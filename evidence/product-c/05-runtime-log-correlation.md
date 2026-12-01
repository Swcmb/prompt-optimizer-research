# Product C CN — Runtime log correlation (historical, read-only)

Log root:
`C:\Users\<user>\AppData\Roaming\Product C CN\logs\20260624T145122\`

This is a pre-existing local log from a 2026-06-24 session. It is used only as
behavioral corroboration. The logged client reports `x-ide-version: snapshot-C-legacy`,
while the static target is snapshot-C; identifiers and flow match the snapshot-C code.

Session ids, device ids and machine ids are redacted below.

## 1. Renderer side

`window1\renderer.log` lines 1136 and 1145:

```
[TransportManager] executeRequest, chat optimize_user_input, <channel>, cost: 0
[TransportManager] executeRequest success, chat optimize_user_input, <channel>, cost: 5700
```

Confirms:
- local RPC service `chat`, method `optimize_user_input`
- one request/response, ~5.7 s total
- no renderer-side streaming

## 2. ai-agent side

`Modular\ai-agent_0_<id>_stdout.log` lines 1359-1391:

```
line 1359  [RPC] process_ipc_request called!, ... service: "chat", method: "optimize_user_input"
line 1361  route: service:"chat", method:"optimize_user_input", connect_session_id:"<redacted>"
line 1362  [ChatHandler::router] starting, method: optimize_user_input, session_id: Some("<redacted>")
line 1363  rust: optimize_user_input_cloud: entering cloud path
line 1364  [HTTP/Stream] start fetch_stream_v2
line 1365  [HTTPClient] add_header {"x-app-id": "...", "x-app-version": "default",
           "x-ide-version-code": "20260609", "x-custom-trace-id": "...",
           "x-device-id": "<redacted>", "x-machine-id": "<redacted>",
           "x-os-version": "Windows 11 Pro", "x-device-type": "windows",
           "x-ide-version": "snapshot-C-legacy", "x-ide-version-type": "stable",
           "request-traffic-type": "prod"}
line 1366  [HTTPClient] request url https://api.product-c.example/api/agent/v3/llm_utils_chat
line 1369  [native_net] send: calling Fetch ..., method=POST,
           url=https://api.product-c.example/api/agent/v3/llm_utils_chat,
           headers_count=27, body_len=8568
line 1370  OnResponseStarted ..., status=200 OK, headers_count=19
line 1371  Status: 200, LogID: ...
line 1387  [NativeHTTPClient/Stream] DONE
line 1389  [NativeHTTPClient/Stream] EOF
line 1390  [ChatHandler::router] handle completed, method: optimize_user_input
line 1391  route end: response_size_bytes: Some(789)
```

Confirms:
- handler: `ai_agent::handler::chat` -> `ai_agent::domain::chat::service`
- cloud path function: `optimize_user_input_cloud`
- cloud host/path: `https://api.product-c.example/api/agent/v3/llm_utils_chat`
- HTTP POST, streaming (`fetch_stream_v2`, `native_net::stream`)
- request body 8568 bytes for a short input, consistent with a system prompt
  plus messages being sent (exact body not logged)
- response 789 bytes, consistent with `{optimized_input, trace_id}`

## 3. Same cloud endpoint used by sibling generators

Same log, lines 1773-1780: session title/icon generation also POSTs to
`https://api.product-c.example/api/agent/v3/llm_utils_chat` with
`body_len=6676`. This shows `llm_utils_chat` is the shared cloud LLM utility,
and `function`/`scene_params` select the task.

Level: L3 (behavioral corroboration from a historical log; not a live capture).
