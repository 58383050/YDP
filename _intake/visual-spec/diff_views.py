import io, hashlib

BASE = r"D:/program files/tools/codeg-YDP/_intake/visual-spec/"
a = io.open(BASE + "main-1440x900.html", encoding="utf-8", errors="replace").read()
b = io.open(BASE + "main-1920x1080.html", encoding="utf-8", errors="replace").read()
CH = 2048
print("len", len(a), len(b))
diffs = []
for i in range(0, min(len(a), len(b)), CH):
    ca, cb = a[i:i + CH], b[i:i + CH]
    if ca != cb:
        diffs.append(i)
print("不同块数:", len(diffs), "/", (min(len(a), len(b)) // CH))
for i in diffs[:12]:
    ca, cb = a[i:i + CH], b[i:i + CH]
    # 找块内首个不同字符
    for k in range(min(len(ca), len(cb))):
        if ca[k] != cb[k]:
            print("偏移", i + k)
            print("  1440:", repr(a[max(0, i + k - 90): i + k + 90]))
            print("  1920:", repr(b[max(0, i + k - 90): i + k + 90]))
            break
