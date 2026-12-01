// SPDX-License-Identifier: GPL-3.0-or-later
// Decode javascript-obfuscator string calls in a Product A bundle by running the
// bundle's own decoder source in a small sandbox.
// Usage: node eval_obfuscated.js <file> <arrayFn> <decodeFn> <rotTarget>
//        <wrapperOffset> <decodeBase> <arg0> [arg0 ...]
// The wrapper is assumed to be `function x(a,e){return decodeFn(a-<wrapperOffset>,e)}`.
const fs = require('fs');
const vm = require('vm');

const [file, arrayFn, decodeFn, rotTarget] = process.argv.slice(2, 6);
const wrapperOffset = parseInt(process.argv[6], 10);
const decodeBase = parseInt(process.argv[7], 10);
const args = process.argv.slice(8).map((s) => parseInt(s, 10));
const src = fs.readFileSync(file, 'utf8');

function sliceBrace(start) {
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error('brace mismatch');
}
function sliceFn(name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('no function ' + name);
  const b = src.indexOf('{', i);
  return src.slice(i, b) + sliceBrace(b);
}

const marker = '})(' + arrayFn + ',' + rotTarget + ');';
const end = src.indexOf(marker);
const open = src.lastIndexOf('(function', end);
const rot = src.slice(open, end + marker.length);
const code = sliceFn(arrayFn) + '\n' + sliceFn(decodeFn) + '\n' + rot + '\n' +
  'globalThis.__arr = ' + arrayFn + ';\n' +
  'globalThis.__dec = ' + decodeFn + ';';
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
console.log('array length:', sandbox.__arr().length);
for (const a of args) {
  const idx = a - wrapperOffset;
  let val;
  try {
    val = sandbox.__dec(idx + decodeBase);
  } catch (e) {
    val = 'ERR ' + e.message;
  }
  console.log(a, 'idx', idx, '->', JSON.stringify(val));
}
