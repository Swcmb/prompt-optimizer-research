# Product C CN snapshot-C — Entry point and UI

Scope: static analysis of installed client at `D:\ProgramFiles\Product C CN`.
Read-only. No client execution, no network.

## 1. Where the feature actually lives

The chat input is not a editor command or a workbench contrib bundle. It is a
React module shipped in:

`D:\ProgramFiles\Product C CN\resources\app\node_modules\@product-c\ai-modules-chat\dist\index.mjs`

The workbench bundle only references the custom-element ids, e.g.
`icube-modules-ai-chat-input-view` at
`out\vs\workbench\workbench.desktop.main.js` byte 12574360 (single-line bundle).
The real component is registered from `@product-c/ai-modules-chat`.

## 2. Chinese label (confirms the known clue)

`index.mjs` byte 6964790 (line 1, minified), Chinese i18n dictionary:

```
"side_chat_input.prompt_optimize":"优化输入内容",
"side_chat_input.prompt_optimize_disabled":"请先输入内容",
"side_chat_input.prompt_optimize_failed":"优化失败，请重试",
"side_chat_input.prompt_optimize_loading":"正在优化输入内容…",
"side_chat_input.prompt_optimize_revert":"撤销优化",
"side_chat_input.prompt_optimize_timeout":"优化请求超时，请重试",
"side_chat_input.prompt_optimize_too_long":"输入内容过长，最大长度为 2000 个字符",
```

English defaults at `index.mjs` byte 6693668:

```
"side_chat_input.prompt_optimize":"Optimize your input",
"side_chat_input.prompt_optimize_too_long":"Input is too long. Max length is 2000 characters.",
"side_chat_input.prompt_optimize_loading":"Optimizing your input…",
"side_chat_input.prompt_optimize_revert":"Undo optimization",
```

Conclusion: UI label is `优化输入内容`, key `side_chat_input.prompt_optimize`.
The dictionary is bundled inside the chat module, so the label is present locally
inside this bundle even though the workbench `nls.*.json` files do not contain it.

## 3. Button component and states

`index.mjs` byte 2025720 (line 1), component `ei`:

```
let ei=({onClick:e,disabledReason:t,status:r,className:n,textProvider:i})=>{
  ...
  o=i?.promptOptimize??"Optimize your input"
  return "too_short"===t ? o=i?.promptOptimizeDisabled??"Please enter text first"
    : "too_long"===t ? o=i?.promptOptimizeTooLong??"Input is too long. Max length is 2000 characters."
    : "loading"===r ? (o=i?.promptOptimizeLoading??"Optimizing your input…", ...)
    : "done"===r && (o=i?.promptOptimizeRevert??"Undo optimization", ...)
```

Button class names (same bundle):
- `chat-input-v2-prompt-optimize-button`
- `chat-input-v2-prompt-optimize-button__loading`
- `chatInputV2PromptOptimizeTrigger` (byte 11653000)

A second presentational trigger reads tooltip keys
`chat-input.promptOptimize.tooltip.{optimize,disabled,tooLong,loading,revert}`
at `index.mjs` byte 12001998. Both use the same three states:
`init` / `loading` / `done`; `done` turns the button into "撤销优化".

## 4. Telemetry names

`index.mjs` byte 8473345:

```
PromptOptimizeClick="input_query_opt_click"
PromptOptimizeRequest="input_query_opt_request"
PromptOptimizeSuccess="input_query_opt_success"
PromptOptimizeFailed="input_query_opt_failed"
PromptOptimizeShow="input_query_opt_show"
PromptOptimizeUndo="input_query_opt_undo"
```

Aggregated event name `icube_ai_prompt_optimize` at `index.mjs` byte 1759605
(also defined in `workbench.desktop.main.js` byte 5427387).

## 5. Why the local nls clue was misleading

`out\nls.zh-cn.messages.json`:
- line 10316 `"一键优化"` = English `"Optimize"` at index 10314; this is the
  resource/diagnosis cleanup notification, command id `icube.resource.oneClickOptimize`
  (`workbench.desktop.main.js` byte 18797520).
- line 10943 `"无结果，请优化输入并重试"` = chat error text
  `icube.error.bigMessageError` (`index.mjs` byte 6964790 cluster), unrelated to
  the optimize feature.

Level: L2 (static extraction).
