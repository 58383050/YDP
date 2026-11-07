SECOND_REVIEW_FAIL

1. 候选哈希表

沿用上一轮已完成的独立重算结果：五项均与固定候选一致；本轮不重算、不重跑验证。

| 文件 | 字节数 | SHA-256 |
|---|---:|---|
| `ledger/SCHEDULE.md` | 13028 | `BCF0632A50983BC848E5E243EC2D316D07DCC9832ED169EBFD28B2BFCE43755D` |
| `tools/verify-schedule.mjs` | 8910 | `AE90DC9428291885F4D0A0544617A3A7258EA8AB4EE95390776D5E61AE1B47B3` |
| `artifacts/B02/fill.json` | 128429 | `C076DB9F50155F2FA7786C24FF9FB23618429D04CF5DE0D9EB9200B13C0A862B` |
| `artifacts/B02/rule-table.md` | 166316 | `270F9E5A31899B91BEC725C73FFEECFDDA5EB1F092BF2C21EAC21354094D5BF9` |
| `ledger/BATCH_PLAN.json` | 146955 | `CBEF51EFBD8683AA6463ECDE62D2C778AAAE20BE7082E8113DA0D5A1BF4F371E` |

2. R2-B01

已闭合：B00（含 seq 1120）按登记一致性过关，B12 的 PF NO_GRILL 10 条及 FS 待决项保留未决，不再强制改成已实现或不涉及（`ledger/SCHEDULE.md:49–51`；依据 `ledger/BATCH_PLAN.md:219–226`）。

3. R2-B02

两块职责与循环整改已闭合，源批自验未移交部分、移交部分不等待后置证据，目标批承担接收断言并回填证据（`ledger/SCHEDULE.md:39–44`）；但 S6 对断头漏项的保证未闭合，已证实的静默漏检构成阻断（`tools/verify-schedule.mjs:158–179、187–198`）。

4. 阻断项清单

| 编号 | 文件:行 | 原件或计划依据 | 可复现后果 |
|---|---|---|---|
| R3-B01 | `tools/verify-schedule.mjs:158–179、187–198` | `ledger/SCHEDULE.md:241` 要求 B 块与各批 `fill.json` 的移交登记逐条对应；`:42–44` 保留目标批真实验收与证据回填责任 | 上一轮已实测：将一项已登记移交改为四类正则不识别的等义写法，同时删除对应 B 框，S6 仍按 26 条报告 PASS；未识别登记未进入比较集合，登记与接收项同时漏失而无报错，导致接收验收断头仍可通过。须在既有 S6 职责内使该漏项不能静默通过。 |
