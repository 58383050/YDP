# -*- coding: utf-8 -*-
"""终局第二段缺口扫描：只做结构核验，不解析散文判定。

扫描对象：artifacts/acceptance/G_需求到新实现_验收矩阵.csv（536 G + 19 后发）。
判定只回答两件可机检的事：
  1) 证据列里出现的 tests/… 或 artifacts/… 路径是否存在；
  2) 实现与证据列里出现的 src/…:line、tests/…:line 路径是否存在、行号是否越界。
状态语义（已实现/未实现/待依赖/不涉及）不在本脚本里改写。
"""
import csv
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CSV_PATH = os.path.join(ROOT, "artifacts", "acceptance", "G_需求到新实现_验收矩阵.csv")
OUT_JSON = os.path.join(ROOT, "artifacts", "closing-final", "gap-scan-final.json")

PATH_RE = re.compile(r"(?:tests|src|artifacts)/[A-Za-z0-9_\-\u4e00-\u9fff/\.]+?\.(?:json|mjs|js|vue|md|py|csv)(?![A-Za-z0-9])")
LOC_RE = re.compile(r"((?:src|tests)/[A-Za-z0-9_\-\u4e00-\u9fff/\.]+?\.(?:json|mjs|js|vue))(?::(\d+)(?:[-–—](\d+))?((?:/\d+(?:[-–—]\d+)?)*))?")


def line_count(path):
    try:
        with open(path, "rb") as fh:
            return len(fh.read().splitlines())
    except OSError:
        return 0


def norm(p):
    return p.replace("\\", "/").strip().strip("`")


def main(output=OUT_JSON):
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))

    report = {
        "csv": os.path.relpath(CSV_PATH, ROOT).replace("\\", "/"),
        "rows": len(rows),
        "status_counts": {},
        "missing_evidence_paths": [],
        "missing_impl_paths": [],
        "line_out_of_range": [],
        "implemented_without_test": [],
        "not_implemented": [],
        "pending": [],
        "not_applicable": [],
        "post_issued_rows": [],
    }

    for row in rows:
        rid = (row.get("规则ID") or "").strip()
        status = (row.get("状态") or "").strip()
        ev = row.get("实际证据") or ""
        loc = row.get("新工程实现位置") or ""
        report["status_counts"][status] = report["status_counts"].get(status, 0) + 1

        if rid.startswith("SUP-") or rid.startswith("REQ-D019"):
            report["post_issued_rows"].append({"id": rid, "status": status})

        if status == "未实现":
            report["not_implemented"].append({"id": rid, "loc": loc[:200], "ev": ev[:200]})
        elif status == "待依赖":
            report["pending"].append({"id": rid, "loc": loc[:200], "ev": ev[:200]})
        elif status == "不涉及":
            report["not_applicable"].append({"id": rid, "loc": loc[:200]})

        # 1) 证据路径存在性
        ev_paths = []
        for m in PATH_RE.finditer(ev):
            p = norm(m.group(0))
            if p not in ev_paths:
                ev_paths.append(p)
        for p in ev_paths:
            if not os.path.exists(os.path.join(ROOT, p)):
                report["missing_evidence_paths"].append({"id": rid, "path": p})

        # 已实现行必须至少有一个可运行证据文件（tests/ 或 artifacts/ 脚本/日志）
        if status == "已实现":
            runnable = [p for p in ev_paths if p.startswith("tests/") or p.startswith("artifacts/")]
            if not runnable:
                report["implemented_without_test"].append({"id": rid, "ev": ev[:220]})

        # 2) 实现位置与证据的路径及行号
        for m in LOC_RE.finditer(loc + "\n" + ev):
            p = norm(m.group(1))
            start = int(m.group(2)) if m.group(2) else None
            end = int(m.group(3)) if m.group(3) else start
            full = os.path.join(ROOT, p)
            if not os.path.exists(full):
                report["missing_impl_paths"].append({"id": rid, "path": p})
                continue
            if start is not None:
                n = line_count(full)
                ranges = [(start, end)]
                for part in (m.group(4) or '').split('/')[1:]:
                    bounds = re.split(r'[-–—]', part)
                    ranges.append((int(bounds[0]), int(bounds[-1])))
                for lo, hi in ranges:
                    if not 1 <= lo <= hi <= n:
                        report["line_out_of_range"].append(
                            {"id": rid, "path": p, "start": lo, "end": hi, "lines": n}
                        )

    os.makedirs(os.path.dirname(os.path.abspath(output)), exist_ok=True)
    with open(output, "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)

    print("rows=%d" % report["rows"])
    print("status=%s" % json.dumps(report["status_counts"], ensure_ascii=False, sort_keys=True))
    for key in (
        "missing_evidence_paths",
        "missing_impl_paths",
        "line_out_of_range",
        "implemented_without_test",
        "not_implemented",
        "pending",
        "not_applicable",
    ):
        print("%s=%d" % (key, len(report[key])))
    print("post_issued=%d" % len(report["post_issued_rows"]))
    return 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
