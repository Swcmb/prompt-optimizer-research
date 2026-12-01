// SPDX-License-Identifier: GPL-3.0-or-later
// probe — 协议层取证工具。按静态分析还原出的请求结构发一次调用，完整记录请求与响应。
//
// 用法：
//   node probe.mjs --url https://... --method POST \
//     --headers headers.json --body body.json --auth-env PRODUCT_A_TOKEN --out evidence/product-a/x.json
//
// 约定：
// - 鉴权值只从环境变量读取，不落盘；保存的记录里 Authorization/Cookie 一律脱敏。
// - 请求体与响应体原样保存，供证据复查。

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const argv = process.argv.slice(2)
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d }

const url = arg('url')
const method = (arg('method', 'POST') || 'POST').toUpperCase()
const headersPath = arg('headers')
const bodyPath = arg('body')
const bodyInline = arg('body-inline')
const authEnv = arg('auth-env')
const authHeader = arg('auth-header', 'authorization')
const out = arg('out', 'probe.json')
const timeoutMs = Number(arg('timeout', '120000'))

if (!url) { console.error('missing --url'); process.exit(2) }

const REDACT = new Set(['authorization', 'cookie', 'set-cookie', 'x-api-key', 'proxy-authorization'])
const redact = (h) => Object.fromEntries(Object.entries(h || {}).map(([k, v]) => [k, REDACT.has(k.toLowerCase()) ? `<redacted:${String(v).length}>` : v]))

let headers = {}
if (headersPath) headers = JSON.parse(readFileSync(headersPath, 'utf8'))
let body = bodyInline ?? (bodyPath ? readFileSync(bodyPath, 'utf8') : undefined)

if (authEnv) {
  const token = process.env[authEnv]
  if (!token) { console.error(`env ${authEnv} is empty`); process.exit(3) }
  headers[authHeader] = token.toLowerCase().startsWith('bearer ') ? token : `Bearer ${token}`
}

const started = Date.now()
let status = 0, respHeaders = {}, respBody = '', error = null
try {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  const res = await fetch(url, { method, headers, body, signal: ctrl.signal })
  clearTimeout(timer)
  status = res.status
  respHeaders = Object.fromEntries(res.headers.entries())
  respBody = await res.text()
} catch (e) {
  error = String(e)
}
const latency = Date.now() - started

const record = {
  ts: new Date().toISOString(),
  request: { url, method, headers: redact(headers), body },
  response: { status, headers: redact(respHeaders), body: respBody },
  latency_ms: latency,
  error,
}

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(record, null, 2))
console.log(JSON.stringify({ status, latency_ms: latency, bytes: respBody.length, error }))
