// SPDX-License-Identifier: GPL-3.0-or-later
const fs = require('fs');
const path = process.argv[2];
const probes = process.argv.slice(3);
const src = fs.readFileSync(path, 'utf8');
function sliceBrace(start) {
  let d = 0;
  for (let i = start; i < src.length; i++) {
    if (src[i] === '{') d++;
    else if (src[i] === '}' && --d === 0) return src.slice(start, i + 1);
  }
  throw new Error('brace mismatch');
}
function sliceFn(name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('no function ' + name);
  const s = src.indexOf('{', i);
  return src.slice(i, s) + sliceBrace(s);
}
// Rename the local `t` decoder to avoid collisions with the generic IIFE's
// helper named `t` in some bundles.
const fnSrc = (sliceFn('D') + '\n' + sliceFn('t')).replace(/\bt\b/g, '_dec').replace('function D(', 'function _D(');
const marker = src.match(/\}\)\(([A-Za-z_$][\w$]*),\d+\);/)?.[0] || '})(D,379750);';
const end = src.indexOf(marker);
const open = src.lastIndexOf('(function', end);
let rot = src.slice(open, end + marker.length).replace(/\bt\b/g, '_dec').replace(/\bD\b/g, '_D');
let D, t; try { [D, t] = eval(fnSrc + '\n' + rot + '\n[_D,_dec]'); } catch(err) { console.error('EVAL FAIL:', err.message); process.exit(1); }
console.log('array length:', D().length);
for (const p of probes) {
  const [a, e] = p.split(',').map(Number);
  const idx = a - 200;
  console.log(`x(${a},${e}) -> idx ${idx} -> ${JSON.stringify(t(idx + 353))}`);
}
