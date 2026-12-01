# B12 M2 整改 r5c（技术出口与报告补齐）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四个子条（依赖接口不依赖实现、单一职责、组合优先于继承、状态纪律）与单文件上限 20 KB 按 `AGENTS.md` 原文执行；本轮不改产品代码。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

BATCH=B12；SEQ=832,884,907,945；MUTATE=artifacts/B12/m2-build-fix-r5c.md,tests/**。
本轮只补技术出口与报告；除报告外不改产品代码。上轮获批的 `src/server/db/migrations/034_deferred_force.sql` 视为清单内，已在工作区。

## §1 四条报告探针末行

（以下均为 `node --test --test-concurrency=1 --test-reporter=tap <file>` 单跑；日志 `D:/tmp/b12-r5c-832.tap` 等。）

| seq | 探针 | exit | 末行 |
|---:|---|---:|---|
| 832 | `tests/unit/b12/832-missing-source.test.mjs` | 0 | `# fail 0` |
| 884 | `tests/integration/b12/884-import-hit.test.mjs` | 0 | `# fail 0` |
| 907 | `tests/integration/b12/907-restart-force.test.mjs` | 0 | `# fail 0` |
| 945 | `tests/integration/b12/945-real-panel.test.mjs` | 0 | `# fail 0` |

四条均为 `# tests 1 / # pass 1 / # fail 0 / # skipped 0`；907 探针在真实 SQLite 等待行与重启路径下耗时 6937.7732 ms。

## §2 全量与其它出口表

命令 | 结果
|---|---|
`node --test --test-concurrency=1 --test-reporter=tap`（输出 `D:/tmp/b12-r5c-full.tap`） | `exit=0`；`# tests 2296` / `# pass 2295` / `# fail 0` / `# skipped 1`；末行 `# duration_ms 342785.6814`
`npm.cmd run build`（输出 `D:/tmp/b12-r5c-build.log`） | `exit=0`；`✓ built in 16.95s`
12 个代码后缀 `src,tests -Recurse` 中 `>20000 B` 计数 | `CODE_COUNT=0`；最大 `tests/integration/misc-search/526-batch-persist.test.js` 19912 B
`node tools/verify-batch-plan.mjs` | `exit=0`；`PASS V1–V7`
`node tools/verify-schedule.mjs` | `exit=0`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
`node tools/verify-batch-table.mjs B12` | `exit=0`；`PASS BATCH-TABLE B12`
`node tools/verify-readers.mjs` | `exit=0`；`PASS ZERO-READER keys=1757`
`node tools/export-contract.mjs --seqs 832,884,907,945 --out D:/tmp/b12-r5c-contract.json` | `exit=0`；`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`；JSON 236841 B

全量 TAP 末 12 行原文：
```
  duration_ms: 0.2729
  type: 'test'
  ...
1..2296
# tests 2296
# suites 0
# pass 2295
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 342785.6814
```

## §3 旧库升级实测

构造：临时库 `D:/tmp/b12-r5c-olddb-run3/old.db` 直接建 `download_deferred`（029 的六列）并置 `PRAGMA user_version = 33`，插入既有行 `(work_id=910, page_key=p0, tier=0, angle=0, revision=1, active=1)`；随后调用真实 `src/server/db.js` 的 `migrate(db)`。脚本 `D:/tmp/b12-r5c-olddb-upgrade.mjs`，日志 `D:/tmp/b12-r5c-olddb-upgrade.log`。

```
exit=0
{"phase":"before","userVersion":33,"columns":["work_id","page_key","tier","angle","revision","active"],"row":{"work_id":910,"page_key":"p0","tier":0,"angle":0,"revision":1,"active":1}}
{"phase":"after","migrateReturn":34,"userVersion":34,"forceColumn":{"name":"force","type":"INTEGER","notnull":1,"dflt":"0"},"row":{"work_id":910,"page_key":"p0","force":0}}
```

判定：`034_deferred_force.sql` 对迁移前 schema 加列成功；迁移后版本 34；既有行 `force=0`，不是空值也不是人工 force。

## §4 结构声明

- 本轮除报告外未改产品代码；`034_deferred_force.sql` 是上轮获批并已在工作区的迁移，本轮只验证旧库升级路径。
- 未新增 `extends`、未新增模块级可变状态；归属快照 `modules=434 seq=251/4 missing=0 state=20` 与原工作树一致。
- 832/884/907/945 四个 seq 的报告探针均单跑绿；全量 `node --test` `fail 0`，`npm.cmd run build` `exit=0`，12 个代码后缀 `>20000 B` 计数为 0，四校验器末行 PASS。
- 无兼容层、无后置迁移修缮基线；`force` 默认值只有 034 的 `DEFAULT 0` 一个权威来源，旧行升级实测直接读回 0。
- 判定：五项同时成立，四探针与全部技术出口通过。

seq=4/4 gate=PASS
