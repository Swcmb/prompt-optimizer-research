#!/usr/bin/env python3
"""Decode javascript-obfuscator string-array calls in Product A bundles.

Usage:
  python decode_strings.py <bundle.js> <arg0> [<arg0> ...]

The bundle uses `function b(t,x){return u0(t-277,x)}` and
`function u0(t,x){t=t-163; const f=OU(); ...}` where OU() returns a
base64 string array. So array index = arg0 - 440.
"""
import base64
import re
import sys


def load_array(path):
    data = open(path, "rb").read().decode("utf-8", "replace")
    m = re.search(r"function OU\(\)\{const t=\[(.*?)\];", data, re.S)
    if not m:
        raise SystemExit("OU() array not found")
    items = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))
    return data, items


def decode(items, arg0, base=440):
    idx = arg0 - base
    if idx < 0 or idx >= len(items):
        return None
    raw = items[idx]
    try:
        return base64.b64decode(raw).decode("utf-8", "replace")
    except Exception as exc:  # noqa: BLE001
        return "ERR:%s" % exc


def main():
    path = sys.argv[1]
    _, items = load_array(path)
    print("array entries:", len(items))
    for arg in sys.argv[2:]:
        a = int(arg, 0)
        print(a, "->", repr(decode(items, a)))


if __name__ == "__main__":
    main()
