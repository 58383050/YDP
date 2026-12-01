M2_R5_FIRST: FAIL

# B12 M2 r5 一审（四条阻断闭合判定）

范围：只判 `artifacts/B12/review/m2-r4-second.md` 的 F-01—F-04（seq 832／884／907／945），
不重开 M1 与 M2 其它 seq；r5／r5c 报告值只作对照，结论以本轮实测为准。
判据＝项目最高要求五项（`AGENTS.md`「最高要求」原文）。

## 1. 四条判定

| seq | 阻断 | 判定 | 依据 |
|---:|---|---|---|
| 832 | F-01 | **未闭合** | 反例探针在 no-op schedule 下绿（`832-missing-source.test.mjs`，`:34 schedule: () => {}`），但生产默认 `setTimeout(0)` 下同一失败路径留下 stale `pendingRename`：批事务回滚后后台重试仍按已回滚的 `standardName` 改目录，`currentName` 保持旧名，库名／`artist_folder.rel_path`／磁盘三者不一致。见 §3。 |
| 884 | F-02 | 已闭合 | `src/server/cover/generator.js:196-211` 等待期先同步占位，再走既有 `readUsableCache`（`:60`）整像素判定；命中撤销占位并返回 200，未命中才 `cover_unavailable`。`pump()`（`:180`）的 `!isImportPending()` 守卫阻止等待期新生成。探针 `884-import-hit` 绿，`884-corrupt-cover-rebuilds` 与 `783-cover-drain` 回归绿。 |
| 907 | F-03 | 已闭合 | `src/server/download/repository.js:250-310` 把 `force` 持久化到 `download_deferred`，`getDeferred/listDeferred` 返回同一事实；`src/server/download/deferred-request.js` 已删除内存 `forced` Set，重启后 `deferred.resume()` 直接消费持久行；`service.js:147,180` 把 `force` 带入准入并只让人工 force 绕过 `local_complete`。探针 `907-restart-force` 绿（`tasks=2 originalIntact=true`）。迁移 `034_deferred_force.sql` 经主控批准；本轮用 `D:/tmp/b12-r5c-olddb-upgrade.mjs` 独立复跑旧库升级：`userVersion 33→34`、`force INTEGER NOT NULL DEFAULT 0`、既有行 `force=0`。 |
| 945 | F-04 | 已闭合（功能） | `src/server/http/routes.js:202` 单账号复查只对健康 `disabled` 生效；`restoreArchivedIdentity`（`:139-149`）只把仍为 `archived` 的身份取消归档，不直写 active。真实面板探针输出 94501 `identity=active health=disabled review=1 displayed=已归档`、94502 `identity=archived health=active review=0`、94503 `pending_archive review=0`、94504 `archived+disabled review=1`。功能行为符合 PF-117；`isReviewable` 的 `health === undefined` 分支见 W-03，不计 F-04 阻断。 |

## 2. 独立验证

### 2.1 四个反例探针（单跑，`node --test --test-concurrency=1 --test-reporter=tap <file>`）

| seq | 探针 | exit | 末行 |
|---:|---|---:|---|
| 832 | `tests/unit/b12/832-missing-source.test.mjs` | 0 | `# tests 1 / # pass 1 / # fail 0`；`# duration_ms 694.0536` |
| 884 | `tests/integration/b12/884-import-hit.test.mjs` | 0 | `# tests 1 / # pass 1 / # fail 0`；`# duration_ms 585.0416` |
| 907 | `tests/integration/b12/907-restart-force.test.mjs` | 0 | `# tests 1 / # pass 1 / # fail 0`；`# duration_ms 7037.7187`；`# {"waiting":false,"tasks":2,"originalIntact":true}` |
| 945 | `tests/integration/b12/945-real-panel.test.mjs` | 0 | `# tests 1 / # pass 1 / # fail 0`；`# duration_ms 773.1165` |

四条联合复跑：`# tests 4 / # pass 4 / # fail 0 / # skipped 0`，末行 `# duration_ms 8730.9619`，exit 0。
注意：832 探针绿只覆盖 no-op schedule；生产调度下的失败见 §3，不能据此判 F-01 闭合。

### 2.2 B12 目标与全域

| 项 | 命令 | 结果 |
|---|---|---|
| 四条目标用例＋`tests/integration/b12/**`＋`tests/unit/b12/**` | `node --test --test-concurrency=1 --test-reporter=tap`（34 个 `*.test.mjs`） | `1..52 / # tests 52 / # pass 52 / # fail 0 / # skipped 0`；末行 `# duration_ms 31290.7464`；exit 0 |

### 2.3 串行全量

`node --test --test-concurrency=1 --test-reporter=tap`（输出 `%TEMP%\b12-m2-r5-full.tap`）：

```
1..2296
# tests 2296
# suites 0
# pass 2295
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 365625.1704
```

exit 0；`^not ok` 计数 0。

### 2.4 构建、体积、校验器、归属快照、需求包

| 项 | 命令 | 结果 |
|---|---|---|
| build | `npm.cmd run build` | exit 0；`✓ built in 17.38s`（Vite 的 >500 kB chunk 提示为既有告警，不是源码单文件） |
| 12 个代码后缀 `>20000 B` | `Get-ChildItem src,tests -Recurse -File` 按后缀筛选 | `SCANNED=1237 CODE_COUNT=0 MAX=19912` |
| batch-plan | `node tools/verify-batch-plan.mjs` | exit 0；`PASS V1–V7` |
| schedule | `node tools/verify-schedule.mjs` | exit 0；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| batch-table B12 | `node tools/verify-batch-table.mjs B12` | exit 0；`统计：已实现 148 / 待依赖 3 / 未实现 11`；`PASS BATCH-TABLE B12` |
| readers | `node tools/verify-readers.mjs` | exit 0；`PASS ZERO-READER keys=1757` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,884,907,945 --out %TEMP%\b12-m2-r5-contract.json` | exit 0；`SNAPSHOT modules=434 seq=251/4 missing=0 state=20` |
| 需求包 | `python -B "_intake/extracted/R275_D018/核查R275.py" --zip _intake/R275_D018_package.zip` | exit 0；`PASS_PACKAGE_CHECKS_ONLY`；`files=102 G=536 nonG=572` |

## 3. F-01／832 未闭合（本轮新增 FAIL）

### 3.1 关联改动与根因

- `src/server/http/routes.js:97-111`：把名称序写入、当前名与目录搬移包进 `withTransaction(db, commitRenames)`；
  任一画师失败时库回滚，`applyNameOrderRenames` 负责把此前已成功项按旧名收回。
- `src/server/library/renamer.js:164-187`：`applyNameOrderRenames` 通过注入的 `renameArtist` 调用
  `renameArtistFolder`；失败时收回已成功项后重新抛出。
- `src/server/library/renamer.js:150-156`：`renameArtistFolder` 的 catch 在抛错前设置
  `pendingRename = { artistId, standardName, oldNames, attempts: 0 }` 并 `schedule(() => runBackgroundRetry())`。
- `src/server/library/renamer.js:190-211`：`retryPendingRename` 只按 `job.standardName` 调 `doRename`
  搬目录，**不重算也不写回 `currentName`**；生产 `createLibraryServices` 未注入 schedule，默认
  `setTimeout(fn, 0)`（`renamer.js:26-31`）。

因此批事务回滚后，`pendingRename` 仍持有已回滚的名称序推导出的 `standardName`；只要旧目录在重试前
恢复（或首次失败是瞬时的），后台重试就把目录改成新名，而 `currentName` 仍是旧名，违反 PF-004 的
「作者自动更名与原图同目录一致」和 F-01 的「库与磁盘三者一致」。

### 3.2 复现（生产默认调度）

复现脚本 `%TEMP%\b12-r5-retry-prod.mjs`；构造与 `832-missing-source.test.mjs` 相同，但
`createLibraryServices` **不传** `schedule`（走默认 `setTimeout(0)`），保存前删除第二个画师的
`other-old`，在 `await save.handler(...)` 抛出后立即重建该目录，等 100 ms 后读回：

```
IMMEDIATE {"error":"ENOENT: no such file or directory, scandir '...\\other-old'","secondName":"other-old","secondFolder":"other-old","dirs":["旧名"]}
AFTER_RETRY {"secondName":"other-old","secondFolder":"free-target","dirs":["free-target","旧名"],"oldExists":false,"newExists":true}
```

判定：`currentName(second)=other-old`、`artist_folder.rel_path=free-target`、磁盘只剩
`free-target`；第一个画师留在 `旧名`。三者不一致。`free-target` 来自第二个画师 K 来源名
（新名称序 K 第一），而该名称序已在事务中回滚。

### 3.3 为什么反例探针没抓到

`tests/unit/b12/832-missing-source.test.mjs:34` 与 `832-name-order-atomic.test.mjs:34` 都注入
`schedule: () => {}`，`renameArtistFolder` 的 catch 虽设置 `pendingRename`，但重试回调永不执行；
探针只验证失败瞬间的收回，未验证生产重试路径。修复至少应满足其一：
批内改名不武装 `pendingRename`（走无重试的 `doRename` 边界），或在批事务回滚时取消/重写该待重试任务；
并补一条使用生产调度的反例。

## 4. 结构与账目

### 4.1 结构四子条

- **新增 extends**：r5 相关 `src` 改动未新增 `extends`。
- **状态纪律**：`src/server/http/routes.js:125-126` 的 `archivedCheckState` 有
  `@state-holder archived-review` 登记，读写在同一装配闭包；`deferred-request.js` 的 `armed/timers/
  stopped/active` 与 `download/domain.js` 的 `timers` 都是工厂闭包状态，不是模块级；`forced` 已删除。
- **依赖接口**：`routes.js` 只经 `library.renamer.applyNameOrderRenames`、`library.repo.getFolder`、
  `health.runner.checkArchivedAccounts` 等导出面调用；`withTransaction` 来自 `db.js` 共用实现；
  未发现深引用对方内部字段。
- **单一职责**：832 的批事务与 `renameArtistFolder` 的重试职责耦合，正是 §3 的 FAIL 根因；
  884 的等待期判定复用 `readUsableCache`，907 的 `force` 只有持久行一个事实源，945 的复查资格
  前后端都读健康 `disabled`（W-03 的 `undefined` 分支除外）。

### 4.2 账目双载体

`artifacts/B12/fill.json` 与 `artifacts/B12/rule-table.md` **彼此一致但仍是 r5 前状态**：

- `fill.json` 的 832／884／907／945 四行 `status` 均为 `未实现`，`loc/ev/gap` 仍指 r4 前位置与旧缺口；
- `rule-table.md` 第 15／67／90／128 行（seq 832／884／907／945）均为 `未实现`；
- `artifacts/B12/debt.md:10-13` 仍把 B12-DEBT-02—05 列为未闭合欠账。

两载体分布一致，不触发 2026-11-29「两载体不一致」判据；但未回填 r5 的实现位置与证据，
M 收口前必须用 `node tools/export-batch-table.mjs B12` 同时再生并更新 `fill.json`/`debt.md`。

### 4.3 WARNING 清单

- **W-01 · 832 探针标题与场景不符**：`832-missing-source.test.mjs:20` 的标题仍是「第二个目标已占用」，
  实际场景是第二个旧目录缺失；证据映射易误读（探针字节与 r4 原件一致，非本轮引入）。
- **W-02 · 907 探针已改动，报告「原样复制」的哈希过期**：r5 报告写原哈希 `C5A5E79B8CF4`，当前
  `907-restart-force.test.mjs` 为 `B72CA99733B59CFD3A5A104EA423F2072C263CE849BF65C0DF50306857344D7A`；
  diff 仅加 `transfer: stableTransfer` 与 `t.after(() => domain.stop()/restarted.stop())`，业务断言
  （`tasks=2`、`originalIntact`）未变。F-03 仍按当前探针绿判定，但报告不得再声称逐字节原样。
- **W-03 · 945 前端复查资格多一个不可达分支**：`SourceManagerModal.vue:137-138` 为
  `account.health === undefined || account.health?.state === 'disabled'`；真实面板 `query.js:41-52`
  在 `health !== null` 时给每个账号附 `health`，`http/routes.js:219` 恒传 `health.repo`，故
  `undefined` 分支在生产不可达，且与后端 `routes.js:202` 的「只认 disabled」不同源。
  `tests/unit/b12/945-ui-review-entry.test.mjs:28` 构造无 health 的 archived 账号并断言复查按钮，
  把这个测试专用形状固化成契约。建议改为 `account.health?.state === 'disabled'`，并把该用例夹具补
  `health: { state: 'disabled' }`（或按 archived+disabled 语义改写）。不计 F-04 功能阻断，但属最高要求 4。
- **W-04 · 账目未回填**：见 §4.2；M 收口前必须再生两载体并更新 `debt.md`，否则 r5 证据不会进入账目。
- **W-05 · `applyNameOrderRenames` 的默认参数无调用方**：`renamer.js:164` 的
  `oldNames = renames.map(...)` 默认分支在唯一生产调用 `routes.js:103-107` 总传第三参时不可达；
  `commitRenames` 的 `renamed` 返回值也被 `withTransaction` 调用方忽略（`routes.js:111`）。属最高要求 4/5 的
  可删面。
- **W-06 · 907 新增测试专用公开面**：`src/server/download/domain.js:30` 的 `transfer` 覆盖与
  `:141-145` 的 `stop()` 目前只有测试调用（`rg download\.stop` 生产 0 处）；`stop()` 只清 deferred
  定时器与本地 `timers`，不是完整生命周期停止。用于确定性重启探针可理解，但应在 M 收口前确认是否保留。
- **W-07 · 945 批量复查端点无生产调度消费**：`http/routes.js:150-159,187-191` 的
  `reviewArchivedAccounts`/`/api/account-health/archived-review` 只有测试调用，代码注释称
  「由现有账号健康域的低频调度消费」，但 `src/` 内无定期调度调用；GM-239（seq 560，B03 记为
  「调度落点 B04」）的定期低频复查仍未接线。属跨批事项，不计本轮 F-04，但应在对应批核实。
- **W-08 · 832 删除批前预检后的崩溃窗口**：r5 删除 `preflightRenames`，目标占用改由逐项
  `doRename` 检测后回退；正常异常路径已由 832 用例覆盖，但进程在「首个画师已搬、第二个未搬」之间
  崩溃时仍可能留下半批状态，当前无用例覆盖。未证实风险，归 WARNING。

## 5. 结论

四条中 884／907／945 功能闭合，832 的即时半批已修但生产重试路径仍破坏库／盘一致，F-01 未闭合；
账目双载体尚未回填，M 收口前必须再生。整体不 PASS。

M2_R5_FIRST_END: closed=3/4 fail=1 warn=8
