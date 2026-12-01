# Request construction, endpoint, auth, streaming

## Desktop -> local sidecar

`CliPulseClient` (main/server.js byte 230884):

```
async runAgent(e){ let t={systemPrompt:e.systemPrompt,userPrompt:e.userPrompt,temperature:e.temperature,maxTokens:e.maxTokens,maxTurns:e.maxTurns,agentName:e.agentName||`pulse`,...e.model&&e.model.trim().length>0?{model:e.model}:{}};
 return (await f.T.post(`${this.endpoint}/api/v1/llm/completions`,t,{headers:{"Content-Type":`application/json`,...this.stringHeaders()},timeout:3e5,signal:e.abortSignal})).data
}
```

- Endpoint path constant: `/api/v1/llm/completions` (byte 231237).
- Timeout: `3e5` ms = 300000 ms.
- Body keys: `systemPrompt`, `userPrompt`, `temperature`, `maxTokens`, `maxTurns`, `agentName`, optional `model`.
- Enhance call (byte 237983):

```
i=await e.createClient(r).runAgent({systemPrompt:Ur,userPrompt:renderUserPrompt(n),agentName:Vr,model:Hr})
```

so the actual body is `{systemPrompt:Ur,userPrompt:Wr.replace('{input}',text),agentName:"enhance-prompt",model:"lite"}`; the other keys are undefined and dropped by JSON serialization.

`stringHeaders()` adds `injectRequestIdHeader` from main/common.js (byte 378509): `X-Request-ID` = UUID without dashes, unless `X-Trace-ID` is present. Header constants: `cc=`X-Trace-ID``, `lc=`X-Request-ID``.

Auth header: `createDefaultEnhancePromptClient(e){return new CliPulseClient(e,pe.n())}` (byte 231689); `pe` is `require("./gateway-secret.js")`. `main/gateway-secret.js` line 1 (single-line bundle):

```
function getGatewaySecret(){return f||=(0,r.randomBytes)(32).toString(`base64url`),f}
function gatewaySecretHeaders(){return{Authorization:`Bearer ${getGatewaySecret()}`}}
```

So the local sidecar call is authenticated with a per-process random 32-byte base64url bearer secret, also exported to the child as `APP_GATEWAY_AUTH=password` / `APP_GATEWAY_PASSWORD=<secret>` / `APP_GATEWAY_DISABLE_API_DOCS=1`.

## Local sidecar address

`createEnhancePromptDeps` resolves `getSidecarEndpoint()` to `runtimeManager.getHostEndpoint()` (main/server.js byte 2704577). Implementation: main/sidecar-manager.js byte 51435.

- Host runtime spawned with `--serve --no-session-persistence --setting-sources user --settings ... --strict-mcp-config`, `port:0` (byte 73912/74131).
- Child reports `acpEndpoint`; `extractHttpEndpoint(e){return e.replace(/\/api\/v1\/acp$/,``)}` (byte 77395) yields `http://127.0.0.1:<ephemeral-port>`.
- Health probe: `GET /api/v1/health` (byte 42368) with header `X-Desktop-Request: 1` plus gateway-secret bearer (byte 78586).

## Sidecar route

cli/dist/desktop-cli.mjs byte 3825959:

```
@Controller("api/v1/llm/completions") ... async createCompletion(t){ ... agentService.runOneTimeWithOverrides(i,t.userPrompt,{temperature:t.temperature,maxTurns:t.maxTurns,systemPrompt:t.systemPrompt,model:t.model,bypassPermissions:t.bypassPermissions??!0}) ... this.reply({text:n,success:!0}) }
```

Response is a single JSON object `{text, success, code?, error?}`; `reply` sets `Content-Type: application/json; charset=utf-8` and ends the response. Desktop->sidecar is non-streaming.

## Sidecar -> upstream

`runOneTimeWithOverrides` (byte 8774919) calls the runner with `stream:!0` at byte 8777396, and `streamOneTimeText` collects chunks before returning. Upstream URL base is built by `resolveModelBaseURL` (byte 3923435):

```
let O=this.productManager.getEndpoint()||c; ... return `${N}/v2`
```

with the compatible chat-completions client then requesting `/chat/completions`, i.e. `{productEndpoint}/v2/chat/completions`. This matches the desktop constant in main/server.js byte 3774644: `qR=`/v2/chat/completions``, `JR=`https://api.product-b.example/v2/chat/completions``.

Upstream auth uses the account access token: `Q[g4.HttpHeaders.AUTHORIZATION]=`Bearer ${eE.auth.accessToken}`` (cli/dist/desktop-cli.mjs byte 3898305).
