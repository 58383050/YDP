SECOND_REVIEW_FULL: FAIL/1

# B07 M1 施工全量复审 r6

## 0 派单越界检查

派单越界检查：无。严格机检通过五项原文 11 行、B07 的 22 个 seq 和范围块，改法词 0 命中。

## 1 锁定问题池复验

独立命令 `node D:/tmp/b07-m1/full-review-probe-r6.mjs`。沿用上轮临时 SQLite 夹具及真实 `createPathConfig().setBackupDir()`，以虚拟时钟推进日期并注入一次性 `ENOSPC`。实跑结束 exit 0，以下以实际文件与状态判定各组结果。

| 分组 | 实际结果 |
|---|---|
| 无故障对照 | `failedWrites=0, day2Files=1, day3Files=1, day4Files=2`，第四天在 A 正常发布。 |
| 仅第二天发布后的状态写失败 | `failedWrites=1, day2Files=1, day3Files=1, day4Files=2, stateOnDay3StillMatchesDay1=false, errors=["ENOSPC"]`。`backup/daily.js:74` 至 `:82` 补登 B 的最新日期和摘要，修复 r5 原反例。 |
| 补登也写失败，退避时仍在 B | `failedWrites=2, switchBeforeRetry=false, retryScheduled=true, day3Files=1, day4Files=2, stateOnDay3StillMatchesDay1=false`。补登失败保留旧状态和预留，文件不重复。退避重试成功后切 A，日备正常。 |
| 补登也写失败，退避执行前切 A | **阻断。** `failedWrites=2, switchBeforeRetry=true, retryScheduled=true, filesAfterDay3RetryInA=1, day4Files=1, formerDirStillReadable=true, day4LastFileDay=27, day4ExpectedDay=30`。停留在第一次备份，详见 §4。 |
| F05 既有不变量及同目录对照 | 旧目录离线组 `firstCount=1, secondCount=0, nextDayCount=1`，拒绝访问组 `oldCount=1, newCount=1`。首次准备失败组 `reservationAfterPrepareFailed=false, sameDay=1`，最终改名失败组 `reservedAfterFailed=false, countAfter=1`。同目录保持第二天内容 `counts=[1,2,2]`，恢复第一天内容 `counts=[1,2,3]`。既有同日限一次、次日放行、准备失败重试和预留释放反例全部通过。 |

## 2 定向测试与消费端联动

- `node --test --test-reporter=spec 'tests/unit/backup/*.test.js' 'tests/integration/backup/*.test.js'` 独立实跑 43 pass、0 fail。
- `node --test --test-reporter=spec tests/integration/identity/schema-negative.test.js tests/integration/library/routes.test.js tests/integration/waterfall/prefs-restart.test.js tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js` 独立实跑 28 pass、0 fail。两次均在 `D:/tmp/b07-m1` 建立测试临时目录。
- `recordLatestSuccess` 为 `backup/daily.js:74` 的内部函数，唯一调用于 `:149`。它使用 `listBackups()` 的既有数据投影，通过同一 `writeState` 更新日备状态。移除日备调度后，启动、停止、现有保留清理及内部补登共同失去消费场景。`wiring/backup-domain.js:12` 装配，`main.js:378` 与 `http/routes.js:130`、`:147` 消费公开入口。
- 状态持有者仍为 `daily.js:27`，`readState`、`writeState`、预留发布、补登和日备定时器均在该工厂内。改动未新增 `extends`、模块级可变状态或外部公开面。图库路径配置通过 `wiring/backup-domain.js:15` 传入日备，补登失败时该依赖变化仍会中断对已发布摘要的追踪，作为同一锁定根因归并。

## 3 基线、体积、快照及校验器

- `node D:/tmp/b07-m1/review-candidate-r6.mjs` 逐文件比较 SHA-256，得 `BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`，完整集见 `D:/tmp/b07-m1/review-candidate-diff-r6.json`。与 r5 的新增及修改路径集合差异均为 0。
- `node D:/tmp/b05-fp.cjs` → `FILE=978 BYTES=68891 SHA=3a4d2452c339339f748cbe2ccd9795b381faf50faa521bd55706396093b6e0e1`。`CODE_COUNT=0`，`src/server/main.js=19260 B`，低于 19500 B。
- 22 个 seq 的独立归属快照输出 `modules=358 seq=136/22 missing=0 state=8`，与交付件逐字节一致，SHA-256 `7b0c16f6425db162805a1b9c16483a1a8dd008510cb0bbdb4264836404d268a4`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B07` → `PASS BATCH-TABLE B07`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1570`。均 exit 0。
- `node D:/tmp/b07-m1/review-ledger-r1.mjs` 输出 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=89 LOC_BAD=[] SOURCE_DIFF=[]`，766、771 的 M2 待依赖状态一致。施工报告的串行全量复跑有 3 项 B06 seq 720 失败，本轮独立验证覆盖指定测试和临时探针。

## 4 根因归并及结论

1. **R4-N01 仍未闭环 · 补登退避没有保留已经核实的备份摘要（红线 1，seq 768 / GM-157、782 / GM-249）。** `backup/daily.js:74` 至 `:81` 已读到 B 中第二天的真实成功日期和摘要，但补登写入失败便从 `:149` 进入 `:165` 至 `:167`。`:101` 至 `:104` 的退避回调只再次触发整次检查。用户在退避窗口经 `library/path-config.js:73` 至 `:85` 切回 A 后，`wiring/backup-domain.js:15` 和 `daily.js:139` 至 `:142` 只扫描 A。此前已读到的 B 摘要没有随重试传递，旧状态和 A 的旧备份随即在 `daily.js:74` 至 `:78`、`:151` 至 `:153` 把已回退的数据误判为未变。

   按 `node D:/tmp/b07-m1/full-review-probe-r6.mjs` 复跑。第二天在 B 发布成功后注入第一次 `ENOSPC`。第三天保持 B 并读取到新的文件摘要，再注入一次补登失败。之后在首次退避的 60 秒内切 A 并撤回第二天新增的管理记录。模拟时钟推进 60 秒后执行已安排的重试，同一调度器仍只有旧文件。第四天重建调度器复查，A 仍只有第一天的备份。两次注入均已耗尽，B 目录和备份一直可读。`R5_SWITCH_BACK_AFTER_VISIBLE_SUCCESS` 故障输出 `failedWrites=2, switchBeforeRetry=true, retryScheduled=true, filesAfterDay3RetryInA=1, day4Files=1, formerDirStillReadable=true, stateOnDay3StillMatchesDay1=true, returnedToDay1Hash=true, day4DiffersFromLastPublished=true, errors=["ENOSPC","ENOSPC"]`。同样两次故障、留在 B 完成补登后再切 A 的对照输出 `day4Files=2, stateOnDay3StillMatchesDay1=false`。

R6-1 保留一项锁定根因，R6-2 指定用例通过，R6-3 门禁通过，R6-4 根因归并完成。R4-N01 已连续三轮未完全闭合，按 `REVIEW.md` §4.1 登记熔断。末行 PASS 计通过的必审项，FAIL 计一项独立根因。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M1_BUILD_REVIEW_SECOND_R6: PASS 3 / FAIL 1
