# Product C CN snapshot-C — Open questions

Items that static analysis could not settle. Do not fill these by guessing.

1. **System prompt text.** The key
   `prompt_template_optimize_user_input_system_prompt` is compiled in, but the
   template body is not. It is an `IDEPromptTemplate` with
   `PromptKey/PromptVersion/PromptLabel/MetaData/PromptList` delivered through
   cloud function/model config. The actual text was not present in the install
   tree, user config, leveldb, or logs. This is the main missing artifact.

2. **Template placeholders and rendering.** Strings in `harness.dll`
   (`system`, `input_optimization`, `user_input`, `placeholder_map` at byte
   260126600) show the inputs, but the exact placeholder syntax and render
   order are not visible in static strings. The `{user_input}` /
   `{placeholder_map}` forms are plausible, not confirmed.

3. **Exact JSON body nesting.** The cloud request field set is known from the
   struct (`function`, `messages`, `scene_params`, `user_input`,
   `placeholder_map`, model fields, routing fields). The actual JSON shape
   (whether `user_input` is top-level or inside `scene_params`, message roles,
   whether `stream:true` is present) is not logged and was not recovered.

4. **Whether conversation history is included.** The frontend sends only the
   current input plus mention metadata; the Rust handler template inputs are
   `user_input` and `placeholder_map`. No history field was found in
   `OptimizeUserInputRequest`. Treat "no history" as high-confidence L3, not L2.

5. **Auth header injection.** `x-ide-token` / `Authorization` / `x-tt-token`
   appear in both DLLs, but the logged header subset for the optimize call did
   not print them. Whether the token is injected by the native_net native layer,
   by the HTTP client, or by a per-request credential hook is unresolved.

6. **Which Rust artifact is authoritative in snapshot-C.** The historical log shows
   `ai_agent.dll` handling the call (`ai_agent::handler::chat` ->
   `ai_agent::domain::chat::service`). `harness.dll` contains the same route and
   template key with a dedicated `optimize.rs`. Both are shipped. Whether
   snapshot-C routes to ai_agent, harness, or both (IDE vs Solo/remote) is not
   proven statically.

7. **Version mismatch.** The runtime log is from client snapshot-C-legacy
   (`x-ide-version: snapshot-C-legacy`) on 2026-06-24. The static target is snapshot-C.
   Flow and identifiers match, but byte-level behavior may differ.

8. **Feature gating.** One call site passes
   `promptOptimizeConfig:rJ?void 0:tu` (`index.mjs` byte 15143315), so some mode
   (variable `rJ`) suppresses the control. The exact mode was not identified.
   The ai-chat/v2 chunk independently reads
   `iCubeApp.promptOptimize.enable` with a default of `true` (offset 15004),
   so remote config can disable the button. Which build (index.mjs handler or
   4442 chunk) is active in a given session is unresolved.

9. **Whether `agent_type` changes the prompt.** `agent_type` is sent in the
   payload and copied into `common_params`, but no agent-type-specific
   optimize template was found.

10. **Model used for the optimize call.** No hard-coded model id. The model is
    selected server-side by function config `input_optimization` or by the
    user's custom model. The actual model name was not logged for this call.

11. **Template retrieval endpoint.** `/api/ide/v1/chat_prompt` and
    `/api/ide/v1/llm_raw_chat_prompt` exist in the IDE API path table, and
    `disablePromptFetching` / `PlanPromptRenderServiceImpl` / `prompt_renderer`
    exist. This strongly suggests the optimize system prompt is fetched from
    `/api/ide/v1/chat_prompt` by template key, but no optimize-specific call
    site string was found. Mark as L3 until confirmed by a request trace.
