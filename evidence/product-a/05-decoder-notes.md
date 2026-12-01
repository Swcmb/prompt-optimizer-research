# Product A snapshot-A — decoder notes

Static analysis notes for reproducing the L2 string extractions.

## `out/main/electronMain.js`

The bundle defines:

```js
function b(t,x){return u0(t-277,x)}
function u0(t,x){t=t-163;const f=OU();let r=f[t];...}
(function(t,x){...r.push(r.shift())})(OU,709031);
```

`OU()` returns a 39,937-entry custom-base64 string array. The rotation IIFE
mutates it until a checksum equals 709031. Effective lookup:
`b(a,e) = rotatedArray[a - 440]`. The second argument `e` is unused by `u0`;
it exists as obfuscation noise. Wrapper functions inside the file add offsets,
for example `function f(r,a){return b(r- -153,a)}` means `f(r,a)=b(r+153,a)`.

Reproduce with `tools/string-decoder/eval_decoder.js`:

```
node tools/string-decoder/eval_decoder.js \
  evidence/product-a/extracted/out/main/electronMain.js \
  10449 25202 6843
```

Expected: `prompt_polish`, `polishPrompt`, and the English prompt-polish system
prompt.

## `out/main/chunks/579cvTYc.js`

Decoder:

```js
(function(a,e){...})(D,379750);
function D(){const a=[...789 entries];return OU=function(){return t},OU()}
function x(a,e){return t(a-200,e)}
function t(a,e){a=a-353;const n=D();...}
```

The IPC channel table uses `x`, so channel index = `a - 200` and then
`t(index + 353)`. For example `promptPolish:x(728,422)` resolves by computing
`t(528+353)` = `agent:polish-prompt`.

Reproduce with a Node VM snippet that extracts `D`, `t`, and the rotation IIFE,
then calls `t(index + 353)`. `x(728,422)` has index 528 and decodes to
`agent:polish-prompt`; sibling `x(878,946)` decodes to `agent:explain-tool-call`,
and `x(688,499)` decodes to `agent:project-draft-generate`. The earlier draft of
this note mentioned `x(422,546)` and `x(375,569)`; neither occurs in the bundle.

## Extraction note

`npx --yes @electron/asar extract` reported missing files from
`app.asar.unpacked` (macOS prebuilds and a sharp LICENSE). Those files are
unrelated to the renderer and main bundles. The extracted `out/` and
`package.json` completed successfully and were sufficient for this analysis.
The target installation under `D:\ProgramFiles\Product A` was read-only throughout.

## Level labeling

- L2: decoded string constants and call structure directly present in bundle.
- L3: any claim about remote transport, endpoint, model selection, or behavior
  of the closed Agent SDK / server side.
