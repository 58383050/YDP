import io, re, collections

FILES = ["settings-drawer.html", "main-1440x900.html", "main-1920x1080.html"]
BASE = r"D:/program files/tools/codeg-YDP/_intake/visual-spec/"

for fn in FILES:
    s = io.open(BASE + fn, encoding="utf-8", errors="replace").read()
    fs = collections.Counter(re.findall(r"font-size:\s*([\d.]+px)", s))
    rad = collections.Counter(re.findall(r"border-radius:\s*([^;\"}]+)", s))
    col = collections.Counter(re.findall(r"#[0-9a-fA-F]{3,8}\b", s))
    print("==", fn, "chars", len(s), "| v-card occurrences", s.count("v-card"))
    print("   font-size:", fs.most_common(6))
    print("   radius:", [(k.strip(), v) for k, v in rad.most_common(6)])
    print("   colors:", col.most_common(10))
