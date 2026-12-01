# Product A snapshot-A — entry point and UI labels

Static evidence only. All paths below are relative to `D:\ProgramFiles\Product A\resources\app.asar`
unless stated otherwise. Byte offsets are 0-based in the extracted file.

## Version anchor

`package.json` (extracted root) declares `"name": "product-a"`, `"version": "snapshot-A"`.

The bundle is a editor shell fork with a heavily obfuscated main process. Renderer
chunks are minified bundles with long single-line files, so line numbers often
collapse to 1; byte offsets are the stable locator.

## UI label / i18n key

File: `out/renderer/assets/DIR8HOYO.js` (15,529,793 bytes)

- Byte offset 3,892,285: Chinese label block contains
  `polishPrompt:"润色提示词"`, `polishPromptFailed:"暂时无法润色提示词，草稿已保留。"`,
  `polishPromptRestartRequired:"提示词润色需要重启 Product A 后生效，草稿已保留。"`.
- Byte offset 3,925,512: English label block contains
  `polishPrompt:"Polish prompt"`, `polishPromptFailed:"Could not polish the prompt. Your draft has been kept."`,
  `polishPromptRestartRequired:"Restart Product A to enable prompt polish. Your draft has been kept."`.

i18n keys resolved from the label block:

- `composer.actions.polishPrompt`
- `composer.actions.polishPromptFailed`
- `composer.actions.polishPromptRestartRequired`

## Renderer call site

File: `out/renderer/assets/DIR8HOYO.js` (790,007 bytes; minified, all on line 1)

- Byte offset 8,004,165: `j1` is the click handler. It trims the editor snapshot,
  calls `Ae.polishPrompt({prompt:T1})`, trims the returned string, writes it back
  with `Ke.commands.setValue(b0,{anchor:b0.length,focus:b0.length})`, and focuses
  the composer. Errors distinguish the restart case via `q80(Oe)`.
- Byte offset 8,020,865: the button is rendered only when `ke` (`promptPolishEnabled`)
  is true, with `aria-label:_1("composer.actions.polishPrompt")` and `onClick:()=>{j1()}`.
- Byte offsets 8,020,865 and 13,804,471 show `promptPolishEnabled:!1` in other
  composer variants (side chat, agent builder, etc.), so the feature is enabled
  only on the main composer when upstream supplies `true`.

Original snippet (<=30 lines, minified) from byte offset 8,004,165:

```js
j1=f.useCallback(async()=>{if(!ke||x2||R2||Qt||Ln)return;const T1=Ke.getSnapshot().value.trim();if(T1){q2(!0),j2(null);try{const b0=(await Ae.polishPrompt({prompt:T1})).trim();if(!b0){j2(_1("composer.actions.polishPromptFailed"));return}Ke.commands.setValue(b0,{anchor:b0.length,focus:b0.length}),De.current?.focus()}catch(Oe){j2(q80(Oe)?_1("composer.actions.polishPromptRestartRequired"):Ha(Oe,_1("composer.actions.polishPromptFailed")))}finally{q2(!1)}}},[Ke,x2,Ln,ke,R2,_1,Qt,Ae])
```

## Preload bridge

File: `out/preload/index.cjs` (180,610 bytes)

- Byte offset 85,048: `polishPrompt:e=>t[x(1575,1906)](n[x(2961,2539)],e)` —
  a direct IPC invoke bridge from renderer to main.

File: `out/renderer/assets/9OzX5tFr.js` (54,757 bytes)

- Byte offset 39,199: `polishPrompt:e=>window.desktopBridge.polishPrompt(e)` —
  renderer-side facade object.

## Main-process channel table

File: `out/main/chunks/579cvTYc.js` (60,345 bytes)

- Byte offset 50,502 contains `promptPolish:x(728,422)` in the IPC channel table.
  The table's decoder is `function x(a,e){return t(a-200,e)}` (byte offset 33,429)
  and `function t(a,e){a=a-353;...}` (byte offset 33,463), with a rotation IIFE
  at the file head targeting `379750`.
- Running the bundle's own decoder: `x(728,422)` decodes to `agent:polish-prompt`.
  The same table decodes `x(878,946)` to `link-preview:favicon-get` when the
  decoder index is 678, which confirms the mapping.
- `agent:polish-prompt` is only present after decoding; no plaintext occurrence
  exists in the bundle.

Reproduce with the inline decoder snippet in `evidence/product-a/06-decoder-notes.md`.
The reusable harness is `tools/string-decoder/eval_obfuscated.js`; pass its `wrapperOffset`
as `0` so the tool decodes the decoder index directly.
