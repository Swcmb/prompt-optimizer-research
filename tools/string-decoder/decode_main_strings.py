import base64
import re
import sys

CUSTOM = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/="
STD = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
TRANS = str.maketrans(CUSTOM, STD)
TARGET = 709031
CHECK = [6073 - 461, 6649 - 461, 12662 - 461, 27025 - 461, 38036 - 461,
         6144 - 461, 17318 - 461, 11718 - 461, 12116 - 461, 6532 - 461]


def b64(s):
    t = s.translate(TRANS).rstrip("=")
    t += "=" * ((-len(t)) % 4)
    try:
        return base64.b64decode(t).decode("utf-8", "replace")
    except Exception:
        return ""


data = open(sys.argv[1], "rb").read().decode("utf-8", "replace")
m = re.search(r"function OU\(\)\{const t=\[(.*?)\];return OU=", data, re.S)
items = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))
n = len(items)
dec = [b64(s) for s in items]


def score(k):
    g = lambda i: dec[(i + k) % n]
    try:
        v = (-int(g(CHECK[0])) / 1
             + -int(g(CHECK[1])) / 2 * (int(g(CHECK[2])) / 3)
             + -int(g(CHECK[3])) / 4 * (-int(g(CHECK[4])) / 5)
             + -int(g(CHECK[5])) / 6
             + -int(g(CHECK[6])) / 7
             + int(g(CHECK[7])) / 8 * (-int(g(CHECK[8])) / 9)
             + int(g(CHECK[9])) / 10)
        return v
    except Exception:
        return None


hits = []
for k in range(n):
    v = score(k)
    if v is not None and abs(v - TARGET) < 1e-6:
        hits.append(k)
print("rotation hits:", hits)
k = hits[0] if hits else 0
print("using k =", k)
for a in sys.argv[2:]:
    idx = int(a, 0) - 440
    print(a, idx, repr(dec[(idx + k) % n][:200]))
