import io, re

BASE = r"D:/program files/tools/codeg-YDP/_intake/visual-spec/"
FILES = ["settings-drawer.html", "main-1440x900.html", "main-1920x1080.html"]

for fn in FILES:
    s = io.open(BASE + fn, encoding="utf-8", errors="replace").read()
    wh = re.findall(r"--w:\s*([\d.]+);\s*--h:\s*([\d.]+)", s)
    print("==", fn, "| 卡片比例变量数:", len(wh))
    if wh:
        ratios = [round(float(w) / float(h), 4) for w, h in wh[:12]]
        print("   前 12 个 w/h:", [(w, h) for w, h in wh[:12]])
        print("   换算宽高比(W/H):", ratios)
    cols = re.findall(r"grid-template-columns[^;\"']{0,120}", s)
    print("   grid-template-columns:", cols[:3])
    hdr = re.findall(r"--unified-bar-height:\s*([\d.]+px)", s)
    print("   bar-height:", hdr[:3])
    gaps = re.findall(r"gap:\s*([^;\"'}]{1,30})", s)
    print("   gap 值前三:", gaps[:3])
