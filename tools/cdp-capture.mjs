// SPDX-License-Identifier: GPL-3.0-or-later
// cdp-capture — 通过 DevTools Protocol 截获 desktop editor fork 的网络请求
//
// 用法：
//   node cdp-capture.mjs --port 9222 --out evidence/product-a/capture.jsonl [--filter "prompt|optimize"] [--seconds 600]
//
// 只依赖 Node 内置能力（Node 22+ 提供全局 WebSocket 与 fetch）。

import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const argv = process.argv.slice(2)
const arg = (name, dflt) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt
}

const PORT = Number(arg('port', '9222'))
const OUT = arg('out', 'capture.jsonl')
const FILTER = new RegExp(arg('filter', '.'), 'i')
const SECONDS = Number(arg('seconds', '600'))

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, '')

const seen = new Set()
let seq = 0

function emit(obj) {
  appendFileSync(OUT, JSON.stringify(obj) + '\n')
}

function rpc(ws, method, params = {}) {
  const id = ++seq
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 15000)
    const handler = (ev) => {
      let msg
      try { msg = JSON.parse(ev.data) } catch { return }
      if (msg.id !== id) return
      clearTimeout(timer)
      ws.removeEventListener('message', handler)
      resolve(msg.result ?? null)
    }
    ws.addEventListener('message', handler)
    ws.send(JSON.stringify({ id, method, params }))
  })
}

async function attach(target) {
  if (seen.has(target.id)) return
  seen.add(target.id)
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  const bodies = new Map()

  ws.addEventListener('open', async () => {
    await rpc(ws, 'Network.enable', { maxPostDataSize: 10 * 1024 * 1024, maxTotalBufferSize: 200 * 1024 * 1024 })
    await rpc(ws, 'Runtime.enable')
    emit({ kind: 'attached', target: { id: target.id, type: target.type, url: target.url } })
  })

  ws.addEventListener('message', async (ev) => {
    let msg
    try { msg = JSON.parse(ev.data) } catch { return }
    const p = msg.params
    if (!p) return

    if (msg.method === 'Network.requestWillBeSent') {
      const url = p.request?.url || ''
      const rec = {
        kind: 'request',
        target: target.id,
        requestId: p.requestId,
        ts: p.timestamp,
        url,
        method: p.request?.method,
        headers: p.request?.headers,
        postData: p.request?.postData,
        hasPostData: p.request?.hasPostData,
      }
      if (FILTER.test(url)) emit(rec)
      else emit({ kind: 'request-meta', target: target.id, requestId: p.requestId, url, method: p.request?.method })
      return
    }

    if (msg.method === 'Network.responseReceived') {
      const url = p.response?.url || ''
      if (FILTER.test(url)) {
        bodies.set(p.requestId, url)
        emit({ kind: 'response', target: target.id, requestId: p.requestId, url, status: p.response?.status, mimeType: p.response?.mimeType, headers: p.response?.headers })
      }
      return
    }

    if (msg.method === 'Network.loadingFinished') {
      const url = bodies.get(p.requestId)
      if (url) {
        const body = await rpc(ws, 'Network.getResponseBody', { requestId: p.requestId })
        if (body) emit({ kind: 'body', target: target.id, requestId: p.requestId, url, body: body.body, base64: body.base64Encoded })
      }
      return
    }

    if (msg.method === 'Network.requestWillBeSentExtraInfo') return
  })

  ws.addEventListener('close', () => emit({ kind: 'detached', target: target.id }))
  ws.addEventListener('error', () => {})
}

// 轮询目标列表，新出现的 webview / page 自动挂载
async function poll() {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/list`)
    const list = await res.json()
    for (const t of list) {
      if (t.webSocketDebuggerUrl && (t.type === 'page' || t.type === 'webview' || t.type === 'other')) attach(t)
    }
  } catch (e) {
    emit({ kind: 'poll-error', error: String(e) })
  }
}

const timer = setInterval(poll, 2000)
poll()
setTimeout(() => { clearInterval(timer); emit({ kind: 'done' }); process.exit(0) }, SECONDS * 1000)
