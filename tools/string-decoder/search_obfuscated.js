// SPDX-License-Identifier: GPL-3.0-or-later
// Search a Product A bundle's javascript-obfuscator string array for tokens.
// Usage: node search_obfuscated.js <file> <arrayFn> <decodeFn> <rotTarget>
//        <decodeBase> <needle> [needle ...]
const fs = require('fs');
const vm = require('vm');

const [file, arrayFn, decodeFn, rotTarget] = process.argv.slice(2, 6);
const decodeBase = parseInt(process.argv[6], 10);
const needles = process.argv.slice(7).map((s) => s.toLowerCase());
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
const arr = sandbox.__arr();
console.log('array length:', arr.length);
for (let i = 0; i < arr.length; i++) {
  let value;
  try {
    value = sandbox.__dec(i + decodeBase);
  } catch {
    continue;
  }
  if (typeof value !== 'string') continue;
  const low = value.toLowerCase();
  if (needles.some((n) => low.includes(n))) {
    console.log(i, JSON.stringify(value.slice(0, 180)));
  }
}
