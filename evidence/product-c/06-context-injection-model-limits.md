# Product C CN snapshot-C — Context injection, model, limits

## 1. What is sent from the editor

`index.mjs` byte 5053983: the only user-side payload is

```
{ user_input, placeholder_map, agent_type, custom_model_id, provider }
```

`user_input` is the current chat input after mentions have been replaced by
placeholder tokens. The replacement code is in the same handler:

```
let i=`__${n.type}_${++r}__`
return e[i]=n, `${t}\${${i}}`
```

So a file mention becomes something like `${__file_1__}` and the original
mention metadata is carried in `placeholder_map`.

`placeholder_map` keeps only:
- plain strings (web search / web page values pass through unchanged)
- File / Code / Folder: `{type, name, relatePath}`
- TerminalSelection: `{type, selection}`
- WebSearch / WebPage: original value

It does **not** include file contents, repository contents, conversation
history, user profile, or project config. The optimization is a rewrite of the
current input, not a repository-aware task.

## 2. Context variables

`index.mjs` byte 7868000 passes `this._sessionService.getContextVariables()`
as the RPC `context`. In the transport (`workbench.desktop.main.js` byte
5474169) the context fields consumed are:

```
project_id, chat_session_id, workspace_folder, terminal_info,
git_repos, confirm_config, project_id
```

and `client_info` additionally carries `workspace_id`, `device_id`,
`is_solo_mode`, `icube_language`, etc. These are request routing/identity
fields; they are not appended to the optimization prompt.

Level: L2 for payload fields; L3 for the statement that no history/files are
appended (based on the frontend payload and the Rust template inputs).

## 3. Model selection

Frontend sends:
- `custom_model_id` from the current model selector
- `provider` from the current model selector
- `agent_type` = current agent type, default `iJ.Em.Chat`

Rust `OptimizeUserInputArgs` has exactly 5 fields including
`custom_model_id` and `provider` (`ai_agent.dll` byte 163545167).

Cloud request struct has model fields:
`config_name`, `model_name`, `is_custom_model`, `provider`,
`custom_model_uniq_id`, `config_source`
(`harness.dll` byte 252715572).

No hard-coded model id was found for `input_optimization`. The model is chosen
by the server-side function config for `input_optimization`, or by the user's
custom model when `custom_model_id` / `provider` are present.

For reference, the chat auto model in the same client is
`config_name=provider-auto-model, model_name=provider-auto-model__dev`
(log `20260624T104739\Modular\ai-agent_0_*_stdout.log` line 2753). This is the
chat model config, not proof of the optimize model.

Level: L2 for field names; L3 for server-side selection.

## 4. Limits and timeouts

| Limit | Value | Evidence |
|---|---|---|
| Max input length | 2000 characters | `index.mjs` byte 5077675 `t.length>2e3`; Chinese text "最大长度为 2000 个字符" at byte 6965197 |
| Client timeout | 50 000 ms | `index.mjs` byte 5055302 `setTimeout(...,5e4)` |
| Empty input | blocked client-side | `too_short` state, `index.mjs` byte 5077675 |
| Empty input server-side | rejected | `harness.dll` byte 252159232 `user_input cannot be empty` |
| Cloud call | streaming, ~5.7 s observed | log lines 1364-1391 |
| Request body | 8568 bytes observed | log line 1369 |
| Response body | 789 bytes observed | log line 1391 |

No retry count or rate-limit constant specific to `optimize_user_input` was
found. The generic cloud client timeout strings mention 120 s for multimodal
calls (`harness.dll` byte 251189600 region), not for this path.

Level: L2 for constants; L3 for observed sizes.
