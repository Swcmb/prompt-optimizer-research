import re
import time
import sys

ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/="

t0 = time.time()
data = open(sys.argv[1], "rb").read().decode("utf-8", "replace")
print("read", time.time() - t0, flush=True)
m = re.search(r"function OU\(\)\{const t=\[(.*?)\];return OU=", data, re.S)
print("regex", time.time() - t0, flush=True)
items = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))
print("items", len(items), time.time() - t0, flush=True)
print("lens", sum(len(s) for s in items), max(len(s) for s in items), flush=True)


def b64(s):
    out = bytearray()
    bits = 0
    nbits = 0
    for ch in s:
        v = ALPHABET.find(ch)
        if v < 0:
            continue
        bits = (bits << 6) | v
        nbits += 6
        while nbits >= 8:
            nbits -= 8
            out.append((bits >> nbits) & 0xFF)
    return out.decode("utf-8", "replace")


t1 = time.time()
dec = [b64(s) for s in items]
print("decode all", time.time() - t1, flush=True)
print("sample", [dec[i][:20] for i in range(5)], flush=True)
