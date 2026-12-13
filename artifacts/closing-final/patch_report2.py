# -*- coding: utf-8 -*-
import io

P = "artifacts/closing-final/exec-report.md"
t = io.open(P, encoding="utf-8").read()

old = "> B02/B12 的非已实现行是既有账面（非本会话引入）；本会话只修正了两处「CSV 已实现 vs fill 未实现/待依赖」的不一致（B02 seq 103/104、B12 seq 830），并再生对应 `rule-table.md`。"
new = (
    "> B02/B12 的非已实现行是既有账面（非本会话引入）；本会话只修正了两处「CSV 已实现 vs fill 未实现/待依赖」的不一致"
    "（B02 seq 103/104、B12 seq 830），并再生对应 `rule-table.md`。\n>\n"
    "> 其余批次（B04—B11 等）的非已实现行同样为既有账面，**不在本会话 `BATCH=B03` 范围**，"
    "未做改判；其分布与去向以各自 `artifacts/B*/rule-table.md` 与 `ledger/SCHEDULE.md` 为准。"
)
assert old in t, "anchor not found"
t = t.replace(old, new)
io.open(P, "w", encoding="utf-8").write(t)
print("ok")
