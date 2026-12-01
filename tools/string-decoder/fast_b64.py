import base64
import re
import sys
import time

CUSTOM = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/="
STD = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
TRANS = str.maketrans(CUSTOM, STD)


def b64(s):
    t = s.translate(TRANS)
    t = t.rstrip("=")
    pad = (-len(t)) % 4
    try:
        return base64.b64decode(t + "=" * pad).decode("utf-8", "replace")
    except Exception:
        return ""


t0 = time.time()
data = open(sys.argv[1], "rb").read().decode("utf-8", "replace")
m = re.search(r"function OU\(\)\{const t=\[(.*?)\];return OU=", data, re.S)
items = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))
print("items", len(items), time.time() - t0, flush=True)
dec = [b64(s) for s in items]
print("decode all", time.time() - t0, flush=True)
print("sample", [dec[i][:40] for i in range(6)], flush=True)
for a in sys.argv[2:]:
    idx = int(a, 0) - 440
    print(a, idx, repr(dec[idx % len(dec)][:200]))
