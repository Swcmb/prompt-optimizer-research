# Model, limits, context injection

## Model

- Desktop hardcodes `Hr=`lite`` (main/server.js byte 231761) and `agentName="enhance-prompt"`.
- `makeHandleTriggerEnhance` passes `{sessionId, model}` to `enhanceService`, but `createEnhanceService` only forwards `sessionId` (renderer/assets/desktop-provider-CRqggVKy.js byte 39186), and the daemon handler then drops `sessionId`. The model id never crosses the boundary; `model` is always `lite`.
- `lite` is a variant resolved against the selected model's `relatedModels.lite` map in cli/product.json. Examples:

```
"relatedModels": { "lite": "default", "reasoning": "default" }        // model id "default" (line 174)
"relatedModels": { "lite": "model-provider-a-fast", ... }               // model id "model-provider-a-pro"
```

Catalog (reference hub, catalog/product-config-cn.json) shows the same shape, e.g. `"lite": "auto"` and `"builtin-lite": "wb-lite"`.

## Agent registration

cli/product.json line 2166:

```
{
  "name": "enhance-prompt",
  "instructions": "enhance-prompt-system-prompt",
  "description": "Prompt enhancement agent for refining user input in Product B Desktop chat input box",
  "models": ["lite"],
  "tools": [],
  "tags": ["cli", "sub-agent"]
}
```

Same block in cli/product.internal.json line 373 and cli/product.ioa.json line 403.

## Limits

- Prompt-level: "maximum length should be around 800 characters" (system prompt, main/server.js byte 234100 region).
- Desktop HTTP timeout: 300000 ms (main/server.js byte 231237 region).
- No `maxTokens` / `temperature` / `maxTurns` is set by the enhance call; CLI defaults apply (`maxTurns:n?.maxTurns??eM`, `stream:true`).
- Upstream model max tokens come from product config per model (e.g. `maxOutputTokens`, `maxInputTokens` in cli/product.json models array).

## Context injection

- `makeHandleTriggerEnhance` (renderer/assets/common-p2lSs_-n.js byte 1942216) builds `n=blocksToText(t)`: only blocks with `type==='text'`, joined with newline. Non-text blocks are kept in the editor and re-attached on apply (`textToBlocks`), never sent.
- Request body carries only that text (plus optional `sessionId`, which the daemon drops).
- No conversation history, repository files, selected files, user profile, project config, or MCP context is attached. Level L2 for the code path; L3 for the claim that the sidecar does not add ambient context to a one-time run (it creates a fresh one-time session with `[userPrompt]` only).
