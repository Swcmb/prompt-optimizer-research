// SPDX-License-Identifier: GPL-3.0-or-later
// decode_electron_main.js — 解码 Product A electronMain.js 的混淆字符串数组
// 用法: node decode_electron_main.js <electronMain.js> <a> <e> [a e ...]
// 其中 (a,e) 来自 b(a,e) 调用；输出解码后的字符串。

const fs = require('fs')
const vm = require('vm')
const file = process.argv[2]
const nums = process.argv.slice(3).map(Number)
const src = fs.readFileSync(file, 'utf8')

function brace(s) {
  let d = 0
  for (let i = s; i < src.length; i++) {
    if (src[i] === '{') d++
    else if (src[i] === '}' && --d === 0) return src.slice(s, i + 1)
  }
  throw new Error('brace mismatch')
}
function fn(name) {
  const i = src.indexOf('function ' + name + '(')
  if (i < 0) throw new Error('no function ' + name)
  const b = src.indexOf('{', i)
  return src.slice(i, b) + brace(b)
}

// 自动识别 (function(数组函数, 校验值);...) 轮转调用
const rotMatch = src.match(/\}\)\(([A-Za-z_$][\w$]*),\s*(-?\d+)\);/)
if (!rotMatch) throw new Error('rotation IIFE not found')
const marker = rotMatch[0]
const end = src.indexOf(marker)
const open = src.lastIndexOf('(function', end)
const arrayFn = rotMatch[1]
const decodeFn = 'u0'
const rot = src.slice(open, end + marker.length)

const offset = 277 // u0 内部 t=t-163，调用者 b(a,e) 再减 277
const code = fn(arrayFn) + '\n' + fn(decodeFn) + '\n' + rot +
  `\nglobalThis.__decode=(a,e)=>${decodeFn}(a-${offset},e);`
const sb = {}
vm.createContext(sb)
vm.runInContext(code, sb)
const decode = sb.__decode

for (let i = 0; i < nums.length; i += 2) {
  const a = nums[i], e = nums[i + 1]
  try { console.log(`${a},${e}\t${decode(a, e)}`) }
  catch (err) { console.log(`${a},${e}\tERR ${err.message}`) }
}
