# Product A snapshot-A — 提示润色机制静态发现

取证日期：2026-12-01
安装：`D:\ProgramFiles\Product A` snapshot-A（`app.asar` 157 MB）
对照：官方最新 snapshot-A-newer（2026-11-27 发布），安装包解包于 `D:\tmp\product-a-new\`

## 1. 功能内部名：promptPolish

主进程 `out/main/electronMain.js` 的动态文本 ID 映射表中：

```js
const Bs = {
  gitCommitMessage: b(14630, 26922),
  toolCallExplanation: b(21549, 5674),
  promptPolish: b(10449, -144),
  projectImport: b(5807, 17454),
  ...
}
```

同一组映射也出现在主进程分块 `out/main/chunks/579cvTYc.js` 与 preload `out/preload/index.cjs` 的 RPC 方法表中：

```js
toolCallExplain: x(878,946),
promptPolish: x(728,422),
projectDraftGenerate: x(688,499),
```

共 4 层：渲染进程、preload、主进程、worker。

## 2. 功能在 snapshot-A 里默认关闭

渲染进程 `out/renderer/assets/DIR8HOYO.js` 的 composer 参数：

```js
promptPolishEnabled: !1
```

多处组件调用都以 `ke=!1` 作为默认值传入。说明 snapshot-A 里这条链路存在，但功能开关默认关闭。

## 3. 执行机制：businessSubTask

主进程走统一的 `businessSubTask` 调用：

```js
q = this[startOneShot]({
  businessSubTask: Bs[promptPolishId],
  prompt: ...,
  cwd: ...,
  executionTarget: ...,
  model: y,
  cliRuntimePolicy: h,
  resolveModel: ...,
  resolveModelTimeoutMs: 5000,
  abortController: x,
  ...
})
```

同一入口还承载 `gitCommitMessage`、`toolCallExplanation`、`projectImport`、`projectDraftGeneration` 等一次性任务。`startOneShot` 会解析模型、起一个短期 worker、流式收集结果：

```js
e = this[startWorker]({
  businessSubTask: t.businessSubTask,
  prompt: t.prompt,
  cwd: process.cwd(),
  abortController: f,
  systemPrompt: t.systemPrompt
});
for await (const n of e) { ... }
```

超时 30000 ms。

## 4. 提示词形态

提示词模板由 `businessSubTask` 标识指向，经过 worker 侧模板渲染。snapshot-A 的主进程里能看到提示词构造函数 `wqe(language)`、`qqe()`、`oqe(input)` 等，但字符串数组经过自定义 base64 表 + 轮转混淆，`promptPolish` 对应的正文尚未解码。

从同类任务的构造方式推断，`promptPolish` 的输入包装与 `gitCommitMessage`、`toolCallExplanation` 共用 `businessSubTask` 通道，system prompt 与 user prompt 分开构造。

## 5. snapshot-A-newer 对照

官方最新包 `D:\tmp\product-a-new\extract\resources\app.asar`（180 MB）：

| 字符串 | snapshot-A | snapshot-A-newer |
|---|---|---|
| `OneClick` | 6 | 0 |
| `optimize` | 612 | 未见目标功能相关命中 |
| `polish` | 94 | 179 |
| `rewrite` | — | 118 |

snapshot-A-newer 的 `优化` 只出现在技能说明、模型描述、架构提示，没有找到「一键优化提示词」的 UI 文案。功能名很可能仍为 `promptPolish`，但模块结构已重排。

## 6. 未解

- `promptPolish` 的完整 system prompt 与 user 模板正文（字符串混淆待解）
- One-click Prompt Optimization 在 snapshot-A 是否为某个实验开关下的别名
- 请求是否走与聊天相同的 `agent_chat_generation` 端点（日志中未见独立的 prompt polish 端点）
- snapshot-A-newer 是否保留此功能
