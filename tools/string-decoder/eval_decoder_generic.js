// SPDX-License-Identifier: GPL-3.0-or-later
// Generic evaluator for javascript-obfuscator string decoders inside Product A bundles.
// Usage:
//   node eval_decoder_generic.js <file> <arrayFn> <decodeFn> <rotTarget> <offset> <arg0> [...]
// index = arg0 - offset; decodeFn is called as decodeFn(index + decodeBase),
// where decodeBase comes from the `NAME=NAME-<n>` line inside decodeFn.
const fs = require('fs');

const file = process.argv[2];
const arrayFn = process.argv[3];
const decodeFn = process.argv[4];
const rotTarget = process.argv[5];
const offset = parseInt(process.argv[6], 10);
const decodeBase = parseInt(process.argv[7], 10);
const args = process.argv.slice(8).map((s) => parseInt(s, 10));
const src = fs.readFileSync(file, 'utf8');

function sliceBrace(startIdx) {
  let depth = 0;
  for (let i = startIdx; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return src.slice(startIdx, i + 1);
    }
  }
  throw new Error('brace mismatch');
}

function sliceFunction(name) {
  const idx = src.indexOf('function ' + name + '(');
  if (idx < 0) throw new Error('not found: ' + name);
  const bodyStart = src.indexOf('{', idx);
  return src.slice(idx, bodyStart) + sliceBrace(bodyStart);
}

const fnSrc = sliceFunction(arrayFn) + '\n' + sliceFunction(decodeFn);

let rotSrc = '';
const rotMarker = '})(' + arrayFn + ',' + rotTarget + ');';
const rotEnd = src.indexOf(rotMarker);
if (rotEnd >= 0) {
  const open = src.lastIndexOf('(function', rotEnd);
  rotSrc = src.slice(open, rotEnd + rotMarker.length);
}

// One eval so the decoder and array share a closure scope.
// eslint-disable-next-line no-eval
const [arrFn, decFn] = eval(fnSrc + '\n' + rotSrc + '\n[' + arrayFn + ',' + decodeFn + ']');

console.log('array length:', arrFn().length, 'decodeBase:', decodeBase, 'rotated:', !!rotSrc);
for (const a of args) {
  const idx = a - offset;
  let val;
  try {
    val = decFn(idx + decodeBase);
  } catch (e) {
    val = 'ERR ' + e.message;
  }
  console.log(a, 'idx', idx, '->', JSON.stringify(val));
}
