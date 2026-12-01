#!/usr/bin/env python3
"""Inspect the OU() string array: decode all entries and search substrings."""
import base64
import re
import sys

path = sys.argv[1]
needle = sys.argv[2].lower() if len(sys.argv) > 2 else ""
data = open(path, "rb").read().decode("utf-8", "replace")
m = re.search(r"function OU\(\)\{const t=\[(.*?)\];return OU=", data, re.S)
items = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))
print("entries", len(items))
bad = 0
for i, s in enumerate(items):
    try:
        d = base64.b64decode(s, validate=False).decode("utf-8", "replace")
    except Exception:
        bad += 1
        continue
    if needle and needle in d.lower():
        print(i, repr(d[:200]))
print("bad", bad)
