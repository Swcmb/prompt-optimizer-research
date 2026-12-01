# IPC / RPC chain

1. Renderer bridge descriptor (renderer/assets/runtime-TWnOYmnO.js byte 84806):

```
a.enhancePrompt=invoke(t,r,`llm:enhancePrompt`)
```

`invoke` returns `{type:`invoke`,channel:e,timeout:t}` (byte 22312).

2. Preload exposes a generic bridge whose `invoke(e,n)` sends the descriptor over the local daemon transport; the logical channel constant is `desktop:invoke` (preload/index.js byte 5541 defines `h=`desktop:invoke``):

```
invoke(e,n){return t.invoke(h,e,n)}
```

The exact main-process hop from `desktop:invoke` to the daemon RPC server was not fully traced (see open questions); the daemon-side registration below is confirmed.

3. Daemon RPC handler registration (main/server.js byte 239531):

```
function registerEnhancePromptHandlers(e,t){e.handle(Br,async e=>{let n=e??{};return handleEnhancePrompt(t,{text:typeof n.text==`string`?n.text:``})})}
```

`Br` is `llm:enhancePrompt` (byte 231657). Registered in `registerDesktopDaemonServerRpcHandlers` (byte 2663228):

```
registerEnhancePromptHandlers(e,t.enhancePrompt)
```

4. Dependency wiring (main/server.js byte 2690865 and 2704577):

```
enhancePrompt:createEnhancePromptDeps(e)
function createEnhancePromptDeps(e){return{getSidecarEndpoint:async()=>e.runtimeManager.getHostEndpoint?.(),createClient:e.createEnhancePromptClient??createDefaultEnhancePromptClient,logger:e.enhancePromptLogger}}
```

5. Renderer service (renderer/assets/desktop-provider-CRqggVKy.js byte 39186):

```
function createEnhanceService(e={}){... return async function(e,n,r){
  let a={text:e}; r?.sessionId&&...&&(a.sessionId=r.sessionId);
  let o=await readConfiguredLiteModelId();
  let s=i.enhancePrompt(a);
  let c=n?await raceWithAbortSignal(s,n):await s;
  if(!c.success) throw new EnhancePromptBusinessError(c.error??`Failed to enhance prompt`,c.code??`unknown`);
  return c.text
}}}
```

Only `text` and optional `sessionId` cross the boundary. The daemon handler reads `text` only, so `sessionId` is dropped.

6. Editor-state hook (renderer/assets/common-p2lSs_-n.js byte 1942216): `makeHandleTriggerEnhance` takes all text blocks, aborts any in-flight request, calls `enhanceService(n, o.signal, {sessionId, model})`, then replaces the editor content with the returned text and stores `backupBlocks` for revert.
