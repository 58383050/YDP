# -*- coding: utf-8 -*-
"""终局第二段：修正验收矩阵中指向不存在文件/越界行号的实现位置锚点。

只改「实现位置」列，不改状态与证据；所有替换均由 gap_scan.py 的机检结果驱动。
"""
import csv
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CSV_PATH = os.path.join(ROOT, "artifacts", "acceptance", "G_需求到新实现_验收矩阵.csv")

REPLACEMENTS = [
    ("src/web/waterfall/external-links.js:22-60", "src/web/waterfall/external-links.js:22-58"),
    ("src/web/artist-panel/panel-model.js:202-220", "src/web/artist-panel/panel-model.js:202-217"),
]


def main():
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        fields = reader.fieldnames
        rows = list(reader)

    touched = []
    for row in rows:
        loc = row.get("新工程实现位置") or ""
        before = loc
        for old, new in REPLACEMENTS:
            loc = loc.replace(old, new)
        if loc != before:
            row["新工程实现位置"] = loc
            touched.append(row.get("规则ID"))

    with open(CSV_PATH, "w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields, lineterminator="\r\n")
        writer.writeheader()
        writer.writerows(rows)

    print("touched=%d" % len(touched))
    print(",".join(touched))


if __name__ == "__main__":
    main()
