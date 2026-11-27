SECOND_REVIEW_FULL: FAIL/1

# B07 M1 施工全量复审 r5

## 0 派单越界检查

派单越界检查：无。严格机检通过五项原文、B07 的 22 个 seq 与范围块，改法词 0 命中。本轮按锁定问题池与整改消费端联动复验。

## 1 锁定问题池复验

复跑 `node D:/tmp/b07-m1/full-review-probe-r5.mjs`。探针使用临时 SQLite 与真实备份文件，备份日期通过调度时钟推进，`ENOSPC` 只注入第二天发布后的最终状态写入。第三天的固定目录对照与旧目录失联反例均通过，切回原目录仍会重用陈旧摘要，R4-N01 保留一项阻断。

| 检查项 | 独立结果 |
|---|---|
| 第三天保持第二天内容 | `R4_STALE_HASH_EXTRA_DAILY` 输出 `counts=[1,2,2]`，活库摘要等于第二天、异于第一天。`backup/daily.js:138` 至 `:142` 选中当前目录较新的文件摘要，避免重复发布。 |
| 第三天回退到第一天内容 | `R5_REVERT_FIRST_DAY_CONTENT` 输出 `counts=[1,2,3]`，活库摘要等于第一天、异于第二天，第三份成功发布。在同一目录下，恢复到旧内容被识别为一次变化。 |
| F05 · 旧目录在线、离线、拒绝访问 | 768 的目录切换及三种旧目录用例均通过。独立探针 `F05_DIRECTORY_OFFLINE` 输出 `firstCount=1, secondCount=0, nextDayCount=1`。`R4_DAILY_OLD_DENIED_NEXT_DAY` 输出 `oldCount=1, newCount=1`。`daily.js:132` 的同日去重仍由持久状态裁定。 |
| F05 · 首次目录准备失败、最终发布失败 | `R4_DAILY_FIRST_DIRECTORY_RETRY` 输出 `reservationAfterPrepareFailed=false, mkdirBeforeRetry=1, mkdirAfterRetry=2, sameDay=1`。`R4_DAILY_PUBLISH_RELEASE` 输出 `countBefore=0, reservedAfterFailed=false, countAfter=1`。`daily.js:62` 至 `:70` 的发布预留及失败释放路径无回退。 |
| 成功摘要写失败，较新日备可读后再切回原目录 | **阻断。** 四天、两个目录、同一活库的故障组漏做第四天备份，无故障对照组会正常生成。确切路径和输出见 §4。 |

## 2 定向测试及跨层联动

- `node --test --test-reporter=spec 'tests/unit/backup/*.test.js' 'tests/integration/backup/*.test.js'` 实测 40 pass、0 fail。
- `node --test --test-reporter=spec tests/integration/identity/schema-negative.test.js tests/integration/library/routes.test.js tests/integration/waterfall/prefs-restart.test.js tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js` 实测 28 pass、0 fail。两组均将临时目录指向 `D:/tmp/b07-m1`。
- 改动的基线选择位于 `backup/daily.js:137` 至 `:142`，只消费 `list.js:55` 至 `:68` 的列表投影及本工厂持有的状态。`createDailyBackup` 的全部输出仍用于日备调度生命周期，由 `wiring/backup-domain.js:12` 装配，`main.js:378` 和 `http/routes.js:130`、`:147` 分别调用启动、现有保留清理及退出停止，公开面具备生产消费者。
- 改动面零新增继承、公开符号和模块级可变状态。快照中的 `daily.js:27` 仍登记计时、退避和状态文件，读写均在同一工厂，列表通过现有导出读取。本次改动对已发布摘要有目录内即时读取路径，但跨目录消费可以退回陈旧状态，见 §4。

## 3 基线、体积、快照及校验器

- `node D:/tmp/b07-m1/review-candidate-r5.mjs` 逐文件重算基线 SHA-256，输出 `BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`。完整路径集见 `D:/tmp/b07-m1/review-candidate-diff-r5.json`。与 r4 的新增及修改路径集合差异均为 0。
- `node D:/tmp/b05-fp.cjs` → `FILE=978 BYTES=68891 SHA=1f0552640f1c0f959af73c6e99d9c49fd6996247ca01d2d086db9a2d79079220`。`CODE_COUNT=0`，`src/server/main.js=19260 B`，低于 19500 B 限值。
- 按 22 个 seq 重导归属快照到 `D:/tmp/b07-m1/review-contract-r5.json`，得到 `modules=358 seq=136/22 missing=0 state=8`。与交付件逐字节一致，SHA-256 均为 `e3295f0dff74c079f57afd40e9ba4d0e1223afa4a5967c48bceb6fe106e061bb`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B07` → `PASS BATCH-TABLE B07`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1570`，均 exit 0。
- `node D:/tmp/b07-m1/review-ledger-r1.mjs` 回查三账及源规则，输出 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=88 LOC_BAD=[] SOURCE_DIFF=[]`。766、771 的 M2 待依赖状态一致。施工报告另记全量测试中 B06 seq 720 三项失败，本轮独立验证限于指定用例和临时探针。

## 4 根因归并及结论

1. **R4-N01 仍未闭环 · 新近成功摘要只在当前目录读取时生效（红线 1，seq 768 / GM-157、782 / GM-249）。** `backup/daily.js:138` 至 `:145` 已能在第三天识别第二天发布的最新文件。由于活库和该文件相同，代码提前返回，`lastSuccessDay` 和 `lastSuccessDataHash` 仍停在第一天。随后 `library/path-config.js:73` 至 `:85` 切回原目录，调度通过 `wiring/backup-domain.js:15` 只扫从该接口取得的当前目录，原目录可见的文件和旧状态同属第一天，`daily.js:139` 至 `:145` 把恢复成第一天内容的活库误判为未变，未到达 `:147` 的发布入口。

   复现使用 `node D:/tmp/b07-m1/full-review-probe-r5.mjs` 的 `R5_SWITCH_BACK_AFTER_VISIBLE_SUCCESS` 段。通过真实路径配置在已使用过的 A/B 目录切换，第一天在 A 发布。第二天切到 B、增加一条管理记录，发布成功后一次性注入状态写失败。第三天保留 B 和该记录，文件摘要比活库成功判为相同。第四天切回 A 并撤回该记录，当前内容等于第一天，与最近实际交付的第二天 B 备份相异。两组唯一故障差别为第二天成功状态是否写入。

   - 故障组 `injectFault=true, day2Files=1, day3Files=1, day4Files=1, day4LastFileDay=27, day4ExpectedDay=30, stateOnDay3StillMatchesDay1=true, returnedToDay1Hash=true, day4DiffersFromLastPublished=true, errors=["ENOSPC"]`。
   - 对照组 `injectFault=false, day2Files=1, day3Files=1, day4Files=2, day4LastFileDay=30, day4ExpectedDay=30, stateOnDay3StillMatchesDay1=false, returnedToDay1Hash=true, day4DiffersFromLastPublished=true, errors=[]`。

R5-1 保留一项锁定根因。R5-2 指定测试全部通过，R5-3 门禁通过，R5-4 根因归并完成。末行 PASS 计通过的必审项，FAIL 计一项根因。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M1_BUILD_REVIEW_SECOND_R5: PASS 3 / FAIL 1
