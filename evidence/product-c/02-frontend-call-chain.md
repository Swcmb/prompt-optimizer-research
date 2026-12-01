# Product C CN snapshot-C — Frontend call chain

All offsets are byte offsets in single-line minified bundles.

## 1. Click handler -> service call

File: `D:\ProgramFiles\Product C CN\resources\app\node_modules\@product-c\ai-modules-chat\dist\index.mjs`
Offset 5053983 (line 1):

```
let t=await r.optimizeUserInput({
  user_input:e.content,
  placeholder_map:JSON.stringify((e=>{
    let t={}, r=[rE.IcubeAIMentionType.WebSearch,rE.IcubeAIMentionType.WebPage];
    for(let[n,i]of Object.entries(e))
      if("string"==typeof i||r.includes(i?.type)) t[n]=i;
      else if(i?.type===rE.IcubeAIMentionType.File||i?.type===rE.IcubeAIMentionType.Code||i?.type===rE.IcubeAIMentionType.Folder){
        let{type:e,name:r,relatePath:a}=i; t[n]={type:e,name:r,relatePath:a};
      } else if(i?.type===rE.IcubeAIMentionType.TerminalSelection){
        let{selection:e,type:r}=i; t[n]={type:r,selection:e};
      }
    return t
  })(e.variables)),
  agent_type:l?.type||iJ.Em.Chat,
  custom_model_id:c?.custom_model_id,
  provider:c?.provider
});
```

Request payload is exactly five fields: `user_input`, `placeholder_map`,
`agent_type`, `custom_model_id`, `provider`.

Before calling, input is converted from a rich-text tree into
`{content, variables}`: mentions become `${__<type>_<n>__}` placeholders
(same offset, `a=/\$\{([^}]+)\}/g` and `__${n.type}_${++r}__`).

## 2. Timeout, result, revert

Same file:
- offset 5055302: `setTimeout(()=>{h.abort(new _r)},5e4)` -> 50 000 ms client timeout.
- offset 5054721: `let n=t.data?.optimized_input??e.content` -> result field
  `optimized_input`.
- offset 5055512: `PromptOptimizeShow` telemetry carries
  `duration`, `userInput` (first 250 chars), `afterOptimizeUserInput`
  (first 250 chars), `traceId`.
- The `done` state stores the original input and a second click restores it
  (`PromptOptimizeUndo`).

## 3. Input length gate

Same file, offset 5077675:

```
nT(t ? t.length>2e3 ? "too_long" : null : "too_short"), nR(!t)
```

Hard client-side limit: 2000 characters.

## 4. Service method -> local RPC

Same file, offset 7868000:

```
async optimizeUserInput(e){
  let t=await this._aiClientManagerService.getClient(),
      r=this._sessionService.getContextVariables(),
      n=await t.request(this._aiClientManagerService.wrapRequestWithCredential({
        service:"chat",
        method:"optimize_user_input",
        data:e,
        context:r
      }));
  if(0!==n.code) throw Error(`optimizeUserInput error: ${n.message}`);
  return n
}
```

`wrapRequestWithCredential` only checks login state
(`if(!this._credentialStore.getState().loggedIn) throw Error("Please login first")`);
it adds no HTTP headers. Credentials are attached later by the Rust transport.

## 5. Transport to the local ai-agent process

File: `D:\ProgramFiles\Product C CN\resources\app\out\vs\workbench\workbench.desktop.main.js`

- offset 5465218: `tne.request(e)` builds
  `{cancellationToken, request, userInfo, deviceId, payload, onSocketError}`,
  default timeout `iCubeApp.aiRequestTimeout`.
- offset 5474169: `convertReqToRustPayload(e,t,s)` builds
  `payload = { service, method, data, user_info, common_params,
  streamlined_common_params, client_info, ... }`.
  `client_info` includes `project_id`, `chat_session_id`, `workspace_folder`,
  `workspace_id`, `terminal_info`, `device_id`, `is_solo_mode`, etc.
- offset 5455261: `executeRequest(e)` calls
  `this._client.sendRequest("request", packet, ...)`.
- offset 5458889: `createRequestPacket` returns
  `{packet_type:"request", channel_id:<uuid>, session_id:<connect_session_id>, params:<payload>}`.

Transport is a local local RPC request to the ai-agent module
(module metadata `modules/ai-agent/meta.json` declares socket port 40005),
not an HTTP call from the renderer.

## 6. Non-streaming at this boundary

`optimizeUserInput` uses `t.request(...)`, not `requestForStream(...)`.
The local RPC is a single request/response; no SSE between renderer and ai-agent.

Level: L2 (static extraction). Field names and control flow are exact.

## 7. Second shipped implementation: ai-chat/v2 chunk

File: `...\ai-modules-chat\dist\4442.b4460ac1.mjs` (164,924 bytes, line 1).

Offset 12550:

```
a.request({
  service:"chat",
  method:"optimize_user_input",
  data:{
    user_input:s,
    placeholder_map:JSON.stringify(i.variables),
    agent_type:"chat"
  },
  context:{}
})
```

Differences from the index.mjs handler:

| Aspect | index.mjs handler | 4442 chunk (ai-chat/v2) |
|---|---|---|
| Payload | user_input, placeholder_map, agent_type, custom_model_id, provider | user_input, placeholder_map, agent_type:"chat" |
| Context | session context variables | `{}` empty |
| Placeholder format | `${__<type>_<n>__}` | `${__prompt_optimize_<n>__}` with `t.info` |
| Retry | none | up to 2 attempts if a structured placeholder is missing |
| Error text | "Failed to optimize prompt" | "Optimization failed. Your input has been preserved." |
| Timeout | 50 s | 50 s |
| Undo | restores original input | restores original input |

Offsets in 4442 chunk:
- 10160 `MissingPromptOptimizePlaceholderError`
- 10644 `prompt_optimize_failed_input_preserved`
- 12550 service call
- 13463/13586/14026/14075 `[ai-chat/v2] Prompt optimize` retry/error logs

Which implementation is active depends on which chat-input build the host mounts.
Both are shipped in snapshot-C. The runtime log only proves the service/method and
cloud call, not which frontend payload variant was used.

## 8. Feature flag

4442 chunk offset 15004:

```
function et(e){
  let t=e?.iCubeApp;
  return {
    voiceInputEnabled: t?.voiceInput?.enable!==!1,
    promptOptimizeEnabled: t?.promptOptimize?.enable!==!1
  }
}
```

Dynamic config key: `iCubeApp.promptOptimize.enable`, default enabled.
The host subscribes to `IDynamicConfigService` updates
(`onDidUpdateConfig`, `getConfigWhenPullDone`), so the button can appear or
disappear at runtime without a restart.

Level: L2 (static extraction).
