# B05 M6 批次收口登记一审 r4（增量复核）

## §0 对象与指纹

本轮只核二审 r3 指出的 seq 47／674／688 三行整改及收口登记同步。阻断面为功能完整、模块化四子条及 20 KB。整改属记录层，源码与用例树应保持不变。

| 对象 | 字节 | SHA-256 | 最后写入 |
|---|---:|---|---|
| `artifacts/B05/m6/m6-closeout-second-review-r3.md` | 18315 | `12AF8F7F370EF9AD90445F15560984B6F75A1E9FC4E5265E7E2E7FE7BD3572F7` | 2026-11-23 19:01:03 |
| `artifacts/B05/fill.json` | 101386 | `37527122FD7FE2F78C8B6430110F84B952125AFCE34F67D2E34D78CD3E2A47F0` | 2026-11-23 19:07:41 |
| `artifacts/B05/rule-table.md` | 176799 | `8F66F7B264B5311F993E1F1F7ED4097379772753ADCC7CBCE7CF57954CCAEC5D` | 2026-11-23 19:07:41 |
| `artifacts/B05/m6-stage1-closeout.md` | 5924 | `1A891810FFAA40EA9AEDBEE378C2714468A7D328C80DB0F00B2C1AFFE42F6963` | 2026-11-23 19:08:15 |

`node D:/tmp/b05-fp.cjs` 实测 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与二审 r3 所核候选一致。最晚源码或用例时间未越过本轮记录整改窗口，`git diff --name-only -- src tests` 与 `git diff --cached --name-only -- src tests` 均无本轮新增代码差异。

## §1 E01—E04 逐条实测

### E01 · 三条整改闭合

| seq／原件义务段 | 账目与运行边界 | 判定 |
|---|---|---|
| 47／G-CAND-52 | `ledger/rules.jsonl:47` 同时要求不新增独立最近浏览历史，保留 GM-052 重启位置、GM-127 滚动位置及 GM-040 的 DPY 标记。`fill.json:47` 现为「待依赖」＋`@B06`；ev 保留 `waterfall.spec.js:197`、`prefs-restart.test.js:92` 等已证段，并写明 DPY 实际运行待逐账号供方。`src/server/dpy/computation.js:80` 在供方为空时返回 503，`src/server/wiring/dpy.js:8` 保留注入接缝。 | 关闭 |
| 674／GM-323 | `ledger/rules.jsonl:674` 要求漏抓、补录不置顶并正常排序，同时保留 DPY 标记点独立的更新及成功失败规则。`fill.json:674` 现为「待依赖」＋`@B06`；ev 保留 `sort-key.test.js:57`、`:117` 和 `view.test.js:300` 的不置顶及入位证据，并写明 DPY 标记点待同一供方接线。`ledger/SCHEDULE.md:267` 的 `DPY-ACCOUNT-PROVIDER-01` 明列 @B06 与上述 GM。 | 关闭 |
| 688／GM-319 | `ledger/rules.jsonl:688` 要求整轮持续计算保存、完成时统一重排、不保锚、真重排才提示。`fill.json:688` 现为「待依赖」＋`@B06`、`@B08`；ev 保留重排判定、重排投影、完成刷新及回顶用例，明列生产检索和通知两段依赖。`src/server/main.js:233` 实际注入 `coverProvider: null`，`src/server/wiring/similarity.js:30–36` 因此不构造 runner；`src/web/main.js:51–59` 明示通知出口归 @B08 且当前未注入。`SCHEDULE.md:148` 的 B06-04 承接封面，`:179` 的 B08-01 承接通知侧全局条目。 | 关闭 |

`rule-table.md:32`、`:99`、`:113` 与 `fill.json` 三行均为「待依赖」，依赖分别 `@B06`、`@B06`、`@B06 + @B08`，ev 同时保留已证段和未证段，没有把整行简化成空泛将来项。

### E02 · 计数与登记同步

`fill.json` 153 行直接重算为 **已实现 106／待依赖 33／未实现 12／不涉及 2**，与 `m6-stage1-closeout.md:23`、`:29` 一致。33 行待依赖的依赖分布实测为 `@B06 19`、`@B06+@B08 3`、`@B08 3`、`@B12 2`、`@B02 1`、结构化空值 5。空值五行 ev 均写明 @B06 的实际承接点。

登记 §2 已加入二审 r3 整改 3 行与 106／33／12／2，§5 已记录二审 r3 `FAIL/2`、整改 r3 和 r4 待派，状态保持 `PENDING`。§1 表③的计数正确，但其把 33 行的 `depends` 概括为只指向 `@B06／@B08`，未涵盖 @B12、@B02 与五个结构化空值；这是记录层表述挂账，见 O-01，不构成本轮整改阻断。

### E03 · 校验器复跑

| 命令 | 实际末行输出 | 退出 |
|---|---|---:|
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |

批次表校验同时输出 `T1—T7 PASS`，其中表 153／计划 153、seq 顺序一致、原文逐字、状态与证据、fill 键集合和行对齐均通过；统计行同为 `已实现 106 / 待依赖 33 / 不涉及 2 / 未实现 12`。

### E04 · 增量范围

只复核 47、674、688 三条及其在 `fill.json`、`rule-table.md`、`m6-stage1-closeout.md` 的同步。未重构 M6 其余 150 行，复判 M1—M5 施工质量，扩大审核边界或运行构建。源码指纹与二审 r3 一致，证明整改落在记录层。

## §2 缺陷

无。二审 r3 的 F-01、F-02 已按本轮指定方式闭合；指定校验器全绿，三条账目没有新增阻断。

## §3 观察

- **O-01｜依赖汇总过窄。** `m6-stage1-closeout.md:23` 的计数正确，但「33 待依赖行 depends 指向 @B06／@B08」与实算分布不符。建议下次登记维护时改为 `@B06 19／@B06+@B08 3／@B08 3／@B12 2／@B02 1／结构化空值 5（ev 均为 @B06）`，并保留逐行字段。
- **O-02｜历史编号仍待校正。** `m6-stage1-closeout.md:46` 仍写「S22-1、S23-1」，原 r23 报告编号为 S23-1（承接 S22-1）与 S23-2。沿用二审 r3 的挂账，不阻断本轮。 
- **O-03｜审核链表待更新。** `m6-stage1-closeout.md:64–66` 一审 r4、二审 r4、终局二审 r5 尚为待派是当前轮次应有的状态。后续回填按实际报告顺次更新，未完成前保持 `PENDING`。

M6_CLOSEOUT_FIRST_REVIEW_R4: PASS/0