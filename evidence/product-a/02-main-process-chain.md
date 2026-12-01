# Product A snapshot-A — main-process call chain

Static evidence only. All offsets are 0-based byte offsets in
`out/main/electronMain.js` (17,025,130 bytes; line numbers are reported from the
same file, but minified sections collapse many calls onto one line).

The main bundle uses javascript-obfuscator string arrays. The decoder is:

```js
function b(t,x){return u0(t-277,x)}
function u0(t,x){t=t-163;const f=OU();...}   // custom-base64 decode
(function(t,x){...})(OU,709031);             // array rotation
```

Effective index for `b(a,e)` is `a - 440` after rotation. Wrapper functions such
as `function f(r,a){return b(r- -153,a)}` add their own offsets; each decoded
value below was produced by running the bundle's own decoder in a Node VM.

## Business subtask key

Byte offset 11,776,002 (line 1670):

```js
const o80=b(7048,-8826),Bs={gitCommitMessage:b(14630,26922),toolCallExplanation:b(21549,5674),promptPolish:b(10449,-144),projectImport:b(5807,17454),...}
```

Decoded:

- `b(10449,-144)` = `prompt_polish`

Another decoded map at byte offset 11,978,712 (line 1675) contains
`Bs[b(11410,16152)]` = `Bs.promptPolish` in a set of feature keys; `b(11410,16152)`
decodes to `promptPolish`.

## IPC handler → polish service

Byte offset 13,228,440 (line 1712) defines a method whose obfuscated name
`b(25202,43936)` decodes to `polishPrompt`:

```js
async[b(25202,43936)](t){const x=t[f(13782,19793)]();if(!x)throw new Error(f(11045,8984));function f(r,a){return b(r- -153,a)}return this[f(3004,-1537)]({businessSubTask:Bs[f(11257,19663)],prompt:oqe(x),systemPrompt:qqe(),emptyResultError:f(32454,13908),missingResultError:f(1351,-4773),timeoutError:f(34859,43918),logLabel:f(30583,33657),logProperties:{inputLength:x[f(16514,26694)]}})}
```

Decoded constants (wrapper `f(r,a)=b(a+153,r)`):

| call | value |
|---|---|
| `b(25202,43936)` (method name) | `polishPrompt` |
| `f(13782,19793)` | `trim` |
| `f(11045,8984)` | `提示词不能为空。` |
| `f(3004,-1537)` | `runSingleTurnIntentQuery` |
| `f(11257,19663)` | `promptPolish` |
| `f(32454,13908)` | `提示词润色结果为空。` |
| `f(1351,-4773)` | `提示词润色未返回结果。` |
| `f(34859,43918)` | `提示词润色超时，请重试。` |
| `f(30583,33657)` | `Prompt polish` |
| `f(16514,26694)` | `length` |

So the handler does exactly five things:

1. Trim the string argument `t` and reject empty input.
2. Build a single-turn query with `businessSubTask: "promptPolish"`.
3. Pass `prompt: oqe(x)` and `systemPrompt: qqe()`.
4. Set three localized failure messages and a log label.
5. Log only `inputLength`; no other context is attached here.

`oqe`, `qqe`, `wqe`, `dqe` are defined at byte offset 13,227,943 (line 1712).

## Generic single-turn runner

Byte offset 13,228,827 (line 1712) defines `async[b(3157,-9070)](t)`, decoded
name `runSingleTurnIntentQuery`:

```js
async[b(3157,-9070)](t){const x=Date[a(32934,25731)](),f=new AbortController,r=setTimeout(()=>f[a(9598,20541)](),sqe);function a(n,u){return b(n- -22,u)}let e;try{e=this[a(13623,1879)][a(7086,17577)]({businessSubTask:t[a(17309,2196)],prompt:t[a(31420,51157)],cwd:process[a(28301,33793)](),abortController:f,systemPrompt:t[a(10626,4196)]});for await(const n of e){if(n[a(6174,17767)]!==a(32710,33790))continue;if(n[a(14141,32771)]!==a(2089,20750)||n[a(11218,28490)])throw new Error(Lqe(n));const u=n[a(32710,29621)][a(13913,2962)]()[a(30143,21305)](0,vqe);if(!u)throw new Error(t[a(15003,27261)]);return ... u}throw new Error(t[a(35706,25712)])}catch(n){...}finally{...}}
```

Decoded constants (wrapper `a(n,u)=b(n+22,u)`):

| call | value |
|---|---|
| `b(3157,-9070)` (method name) | `runSingleTurnIntentQuery` |
| `a(32934,25731)` | `now` |
| `a(9598,20541)` | `abort` |
| `a(13623,1879)` | `agentService` |
| `a(7086,17577)` | `createIsolatedSession` |
| `a(17309,2196)` | `businessSubTask` |
| `a(31420,51157)` | `prompt` |
| `a(28301,33793)` | `cwd` |
| `a(6174,17767)` | `type` |
| `a(32710,33790)` | `result` |
| `a(14141,32771)` | `subtype` |
| `a(2089,20750)` | `success` |
| `a(11218,28490)` | `is_error` |
| `a(32710,29621)` | `result` |
| `a(13913,2962)` | `trim` |
| `a(30143,21305)` | `slice` |
| `a(15003,27261)` | `emptyResultError` |
| `a(17153,25196)` | `logger` |
| `a(39501,42609)` | `info` |
| `a(8181,1382)` | `logLabel` |
| `a(34081,22157)` | ` completed` |
| `a(2393,-3914)` | `logProperties` |
| `a(35706,25712)` | `missingResultError` |
| `a(26649,14620)` | `signal` |
| `a(37202,51083)` | `aborted` |
| `a(39051,42609)` | `warn` |
| `a(8181,25101)` | `logLabel` |
| `a(37566,37156)` | ` failed` |
| `a(2393,-3807)` | `logProperties` |
| `a(8337,-8123)` | `message` |
| `a(13676,21313)` | `timeoutError` |
| `a(5274,-4515)` | `close` |
| `a(6439,23303)` | `catch` |

The runner creates an isolated Agent SDK session with five caller-controlled
fields: `businessSubTask`, `prompt`, `cwd`, `abortController`, `systemPrompt`.
It iterates the returned async stream for events of `type: "result"`, rejects
`subtype !== "success"` or `is_error`, takes `result.trim().slice(0, vqe)` as the
answer, logs `logLabel + " completed"` with `logProperties`, and times out via
`AbortController` after `sqe` ms. Constants near byte offset 13,227,751:

```js
const sqe=3e4,RM0=4e3,FM0=8e3,vqe=4e3,QM0=Nx(b(18454,6685));
```

Thus:

- `sqe = 30000` ms timeout
- `vqe = 4000` characters output cap
- `RM0 = 4000` characters input cap for tool explanation
- `FM0 = 8000` characters input cap for prompt polish

No plaintext HTTP endpoint is built in this module. The word `businessSubTask`
is carried into the Agent SDK layer; endpoint construction and model selection
happen downstream in the SDK, outside these static files. This is an L3
inference based on the observed boundary (`createIsolatedSession`), not an
L2-extracted URL.
