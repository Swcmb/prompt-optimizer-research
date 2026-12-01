// SPDX-License-Identifier: GPL-3.0-or-later
// Evaluate Product A's own string decoder (OU + u0 + rotation IIFE) to resolve
// obfuscated b(arg0, arg1) calls in out/main/electronMain.js.
// Usage: node eval_decoder.js <electronMain.js> <arg0> [<arg0> ...]
const fs = require('fs');
const path = process.argv[2];
const src = fs.readFileSync(path, 'utf8');

function sliceBrace(startIdx) {
  // startIdx points at the '{' of the function body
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

const ouSrc = sliceFunction('OU');
const u0Src = sliceFunction('u0');

const rotStart = src.indexOf('(function(t,x){function f(a,e){return u0(e-298,a)}');
if (rotStart < 0) throw new Error('rotation IIFE not found');
const rotEnd = src.indexOf('})(OU,709031);', rotStart);
const rotSrc = src.slice(rotStart, rotEnd + '})(OU,709031);'.length);

// eslint-disable-next-line no-eval
eval(ouSrc + '\n' + u0Src + '\n' + rotSrc);

const arr = OU();
console.log('array length:', arr.length);
console.log('first 3:', arr.slice(0, 3).map((s) => u0(163 + 0 + arr.indexOf(s))));

// Verify index mapping directly: u0(t) uses t = index + 163.
for (const a of process.argv.slice(3)) {
  const arg0 = parseInt(a, 10);
  const idx = arg0 - 277 - 163;
  let val;
  try {
    val = u0(idx + 163);
  } catch (e) {
    val = 'ERR ' + e.message;
  }
  console.log(arg0, 'idx', idx, '->', JSON.stringify(val));
}
