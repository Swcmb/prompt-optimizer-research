# Product B snapshot-B - Boost Prompt entry and UI

Feature label found in i18n:

- renderer/assets/i18n-Bddor7Di.js line 20 (zh-cn):
  `"input.enhance.title":`增强提示词`,"input.enhance.enhancing":`增强中...`,"input.enhance.revert":`恢复原文``
- renderer/assets/i18n-Bddor7Di.js line 2 (en):
  `"input.enhance.title":`Enhance prompt`,"input.enhance.enhancing":`Enhancing...`,"input.enhance.revert":`Revert to original``
- resources/extensions/im-channels/ui/assets/im-cloud-assistant-host-CBWjt6mL.js line 53:
  `"chatInput.enhance.tooltip":"增强提示词","chatInput.enhance.enhancing":"增强中…","chatInput.enhance.revert":"恢复原文","chatInput.enhance.failed":"增强失败"`

Button component (renderer/assets/src-CMAOF5gI.js byte 90940):

```
EnhanceButton=({loading:t,disabled:n,onEnhance:i,onRevert:o,hasBackup:s,errorMessage:c,onCancel:u,icon:f})=>{
 let p=t&&!!u,h=!t&&s,g=t?!p:n;if(!t&&n)return null;
 let _=c||(t?J[`input.enhance.enhancing`]:h?J[`input.enhance.revert`]:J[`input.enhance.title`]);
 return ... onClick:p?u:h?o:i ... t?(LoadingSpinner):h?(RevertIcon):f||(IconEnhance)
```

Placement in chat input toolbar, immediately before SendButton (renderer/assets/src-CMAOF5gI.js byte 594408):

```
t.enhancePromptConfig&&(0,bj.jsx)(EnhanceButton,{loading:pn,disabled:Ae,onEnhance:handleEnhancePrompt,onRevert:handleRevertEnhance,hasBackup:mn,errorMessage:hn,onCancel:fn,icon:t.enhancePromptConfig.icon})
...
(0,bj.jsx)(SendButton,{...})
```

Click handler collects editor content blocks and calls the hook or the legacy callback (renderer/assets/src-CMAOF5gI.js byte 582877):

```
let handleEnhancePrompt=async()=>{
 if(!s||!G.current||G.current.string().length<(s.minTextLength??0))return;
 let t=G.current.toContentBlocks();
 if(Xt){s.onTriggerEnhance(t);return}
 ...
 let n=await s.onEnhance(t,i.signal);
 an({before:t,after:n}),G.current?.replace(n)
```

Gating: main-content-core-DJ0D8OXI.js byte 334595 passes `enhancePromptConfig:Ng||N()&&rd?void 0:ef`, so the button is hidden in the design/ardot surface (`Ng` is the design-scene flag resolved at byte 208340). Level L3 for the exact visibility condition.
