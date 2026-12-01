# Product A snapshot-A — limits, model, transport, auth

Static evidence only. Files and byte offsets are listed per claim.

## Constants (L2)

File: `out/main/electronMain.js`, byte offset 13,227,751 (line 1712):

```js
const sqe=3e4,RM0=4e3,FM0=8e3,vqe=4e3,QM0=Nx(b(18454,6685));
```

Meaning from decoded call sites:

| constant | value | use |
|---|---|---|
| `sqe` | 30000 | generic runner timeout in ms, `setTimeout(()=>f.abort(),sqe)` |
| `RM0` | 4000 | tool-call explanation draft cap, truncates with `...` |
| `FM0` | 8000 | prompt-polish draft cap, truncates with `...` |
| `vqe` | 4000 | `result.trim().slice(0,vqe)` cap on the returned text |

No explicit prompt-polish model name appears in the caller. The request carries
`businessSubTask: "promptPolish"`; model resolution happens in the Agent SDK
layer. `dynamic-text/product-a.json` lists user-facing model labels from other
features (`Auto`, `Lite`, `Cantus`, `model-provider-a-pro`, `model-provider-b`, `model-provider-c-code`,
`model-provider-d`, `model-provider-e`, etc.), but nothing ties them to prompt polish.
Any model-specific claim for this feature is L3 and unsupported.

## Transport and auth boundary (L2/L3)

- `out/main/electronMain.js`: the prompt-polish caller never constructs a URL.
  It calls `agentService.createIsolatedSession({businessSubTask, prompt,
  cwd, abortController, systemPrompt})` at byte offset 13,228,827 (`b(13645,-4543)`
  and `b(7086,17577)` decode to those names) and consumes
  an async iterable of events (`type:"result"`, `subtype:"success"`, `is_error`).
- The generic runner is `async` and uses `for await (const n of e)`, so the
  local SDK boundary is streaming (L2). Whether the remote request is SSE,
  chunked HTTP, or WebSocket is private to the SDK binary and cannot be
  determined from these files (L3, open).
- Decoded main-bundle strings include transport configuration keys
  `INFER_BASE_URL`, `AUTH_BASE_URL`, `inferBaseUrl`, `Authorization`,
  and `Bearer `, but no call site connects `promptPolish` to those keys. They
  describe the general runtime, so they are context only.
- `out/preload/index.cjs` byte offset 85,048 shows the renderer bridge uses
  `ipcRenderer.invoke`-style `t[...](channel, e)`; no credentials cross this
  bridge. The renderer passes only `{prompt: string}`.

## Workspace / context injection

- Renderer call site (`out/renderer/assets/DIR8HOYO.js`, byte offset 8,004,165):
  only `Ke.getSnapshot().value.trim()` is read from the editor. No attachments,
  selection, or history are included.
- Main caller (`out/main/electronMain.js`, byte offset 13,228,440): only
  `prompt`, `systemPrompt`, and `logProperties.inputLength` are built locally.
- Generic runner (`out/main/electronMain.js`, byte offset 13,228,827) adds
  `cwd: process.cwd()`. This is the only environment value at the SDK boundary.

## Feature gating

- `out/renderer/assets/DIR8HOYO.js`, byte offset 3,892,285: label
  `polishPromptRestartRequired:"提示词润色需要重启 Product A 后生效，草稿已保留。"`
  indicates a restart-gated capability.
- `out/renderer/assets/DIR8HOYO.js`, byte offset 8,004,165: handler guards on
  `ke` (`promptPolishEnabled`). Other composer variants explicitly set
  `promptPolishEnabled:!1` (byte offsets 8,020,865, 13,804,471, 14,461,286), so
  the button is hidden in side chat, agent builder, and agent input surfaces.
