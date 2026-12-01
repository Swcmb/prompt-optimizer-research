# Product C CN snapshot-C — One-click prompt optimize: evidence index

Target: `D:\ProgramFiles\Product C CN` (read-only static analysis).
Feature label: `优化输入内容` (`side_chat_input.prompt_optimize`).

## Call chain (short form)

1. Chat input button (`@product-c/ai-modules-chat`, `chat-input-v2-prompt-optimize-button`)
2. `handlePromptOptimize` -> `chatService.optimizeUserInput({user_input, placeholder_map, agent_type, custom_model_id, provider})`
3. Local local RPC packet `{packet_type:"request", service:"chat", method:"optimize_user_input"}`
4. ai-agent Rust `ChatHandler::optimize_user_input`
5. Render system prompt `prompt_template_optimize_user_input_system_prompt` with `user_input` + `placeholder_map`
6. `POST https://api.product-c.example/api/agent/v3/llm_utils_chat`, function `input_optimization`, HTTP streaming
7. Aggregate to `{optimized_input, trace_id}`
8. Renderer replaces input, state `done` -> button becomes `撤销优化`

## Files

| File | Contents |
|---|---|
| `01-entry-and-ui.md` | UI component, Chinese/English labels, states, telemetry, misleading nls clues |
| `02-frontend-call-chain.md` | Click handler (index.mjs + ai-chat/v2 chunk), payload, 2000-char gate, 50 s timeout, service method, local RPC transport, feature flag |
| `03-rust-handler.md` | ai_agent.dll + harness.dll routes, request/response structs, template key, prompt fetching path, handler behavior |
| `04-cloud-request.md` | Endpoint, host, body fields, auth headers, streaming |
| `05-runtime-log-correlation.md` | Historical log proving the same flow end to end |
| `06-context-injection-model-limits.md` | What context is sent, model selection, limits |
| `07-open-questions.md` | Missing prompt text and unproven details |

## Confidence

- L2: file paths, byte offsets, route names, field names, endpoint path, constants.
- L3: exact message assembly, JSON nesting, auth injection, no-history claim.
- Missing: actual system prompt text (server-side prompt config).
