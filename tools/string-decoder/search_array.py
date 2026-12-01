import base64
import re
import sys

CUSTOM = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/="
STD = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
TRANS = str.maketrans(CUSTOM, STD)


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
dec = [b64(s) for s in items]
needles = [n.lower() for n in sys.argv[2:]]
for i, s in enumerate(dec):
    low = s.lower()
    for nd in needles:
        if nd in low:
            print(i, repr(s[:160]))
            break
