M2_R7_FIRST: FAIL

# B12 M2 r7 一审增量（F-01／F-03／F-04）

范围＝`artifacts/B12/m2-build-fix-r7.md` 对本轮三条 FAIL 的整改。独立验证在 `%TEMP%\b12-m2-r7-cand-d970cfb8` 固定副本内执行（`src/tests/tools/ledger/sources/_intake` ＋ `artifacts/B12`、`artifacts/B05/m5`、`artifacts/B10/fill.json`，`node_modules` 目录联接），Node `v24.21.0`。除本报告外未写工作区。

## 三条判定

| # | 判定 | 结论 |
|---|---|---|
| F-01 · 832 回滚路径 | **未闭合（残留）** | 二审原探针与三条反例全绿，SQLite 图库 rel_path 逐字节审计通过；但本轮新增的批回滚只逆序复原图库 `moves`，未复原同一次 `doRename` 的包根 `link.moves`。实测回滚后图库回到 `旧名/`，包根却停在 `新标准名/`。见 §1.4。 |
| F-03 · 907 `onStop` | **已闭合** | `rg -n -w onStop src tests` 零命中（exit 1）；`stop()` 只剩 `deferred.stop()` 与定时器清理，二者均有真实执行路径；组合根公开面未变。 |
| F-04 · 945 复查入口 | **已闭合** | `pending_archive + disabled` 同时出现恢复与复查；`archived + 非 disabled` 不出现复查（独立探针实测 `review=0`）。 |

## §1 F-01 · 832 回滚路径

### 1.1 二审原探针（独立复跑）

命令：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-review-file-path.test.mjs`

末行：`1..1 / # tests 1 / # pass 1 / # fail 0`，exit 0。诊断行：

```
# {"error":"ENOENT: no such file or directory, scandir '...\\library\\other-old'","recordedPath":"旧名/144510338 p0.jpg","diskAtRecordedPath":true,"filesAfter":["144510338 p0.jpg"]}
ok 1 - 832 两画师同批改名时第二个旧目录缺失：整批回滚，库与磁盘一致
```

`diskAtRecordedPath=true`，旧文件名逐字复原。二审原 F-01 的图库路径问题已修复。

### 1.2 三条既有反例（独立复跑）

| 用例 | 末行 |
|---|---|
| `tests/unit/b12/832-name-order-atomic.test.mjs` | `ok 1 - 832 两画师同批改名时第二个目标已占用：整批不发生，库与磁盘一致`；`# pass 1 / # fail 0`，exit 0 |
| `tests/unit/b12/832-missing-source.test.mjs` | `ok 1 - 832 两画师同批改名时第二个旧目录缺失：整批回滚，库与磁盘一致`；`# pass 1 / # fail 0`，exit 0 |
| `tests/unit/b12/832-production-retry-consistency.test.mjs` | `ok 1 - 832 生产调度下批内改名失败回滚后不得由后台重试破坏库盘一致`；`# pass 1 / # fail 0`，exit 0 |

### 1.3 图库 rel_path 逐字节审计

独立探针按同一「第二个旧目录缺失」场景，在触发保存前快照 `library.repo.listAllFiles()` 与磁盘字节，回滚后逐行比对（探针 `%TEMP%\b12-m2-r7-cand-d970cfb8\probes\832-audit.mjs`）：

```
{"error":"ENOENT: ... other-old","audit":[
  {"id":1,"artistId":1,"relBefore":"旧名/144510338 p0.jpg","relAfter":"旧名/144510338 p0.jpg","hadBytes":true,"existsAfter":true,"bytesIdentical":true},
  {"id":2,"artistId":2,"relBefore":"other-old/144510339 p0 other-old.jpg","relAfter":"other-old/144510339 p0 other-old.jpg","hadBytes":false,"existsAfter":false,"bytesIdentical":null}],
 "foldersAfter":[{"artist_id":1,"rel_path":"旧名"},{"artist_id":2,"rel_path":"other-old"}],
 "rootEntries":["occupied-target","旧名"]}
```

操作开始时仍存在的每条 rel_path 回滚后均在同路径逐字节存在；第二画师文件在操作开始前已被反例删除，回滚未额外丢失；无 `新标准名` 半成品目录。图库侧满足 F-01。

### 1.4 残留 FAIL · 包根 moves 未随批回滚复原

`src/server/library/renamer.js:59` 明示「包根移动与图库移动同批执行、同批回退（allMoves）」，`:93-94` 把 `[...moves, ...link.moves]` 一起 `moveAll`，`:125` 失败时按 `allMoves` 与 `link.sourceDirs` 复原。但成功返回值 `:110-118` 只带图库 `moves`／`sourceDirs`／`targetDir`，不含 `link.moves`／`link.sourceDirs`；本轮新增的批回滚 `:196-198` 只用 `prior.moves` 调 `undoMoves`。因此批内先成功后失败时，图库回滚、包根不回滚。

独立探针（`probes/832-package-audit.mjs`，配置 `library_config.package_root`，包根含 `旧名/旧名.mpkg`，其余同 832 场景）实测：

```
{"error":"ENOENT: ... other-old",
 "packageEntries":["新标准名/","新标准名\\旧名.mpkg"],
 "libraryEntries":["旧名/","旧名\\144510338 p0.jpg"],
 "folder":"旧名"}
```

库与图库已回 `旧名`，包根仍停在 `新标准名/`，与 `renamer.js:59` 声明的同批回退契约不一致。该缺陷由本轮 `applyNameOrderRenames` 的取数面引入（`git diff` 新增 `:181-215`），属 F-01「按原 moves 逆序复原」未覆盖的部分。修法应从 `doRename` 成功结果带出完整 `allMoves`／`link.sourceDirs`（或等价完整移动集），批回滚只用这一份原 moves；不得另起第二条回滚实现。

## §2 F-03 · 907 `onStop`

- 反证命令：`rg -n -w onStop src tests` → 无输出，exit 1（零命中）。整改前 `domain.js:33/146` 两处已消失。
- `src/server/download/domain.js:20-35` 参数表无 `onStop`；`:141-145` `stop()` 仅 `deferred.stop()` ＋ 清空本实例 `timers`。
- `stop()` 的真实调用方：`tests/integration/b12/907-restart-force.test.mjs:68,99`（两个下载域实例的 `t.after` 清理）；`deferred.stop()` 实现于 `src/server/download/deferred-request.js:46-51`（置 `stopped`、清定时器与 `armed`）。保留动作均有执行路径，无零提供方回调。
- 组合根公开面：`git diff -- src/server/wiring/download-domain.js` 为空；`download-domain.js:52-59` 仍只返回 `requestCard/start/abortForArtist/panel/history/redownload/restore`，未新增或删除键。

## §3 F-04 · 945 复查入口

命令：`node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-review-pending-disabled.test.mjs`

末行：`1..1 / # tests 1 / # pass 1 / # fail 0`，exit 0。诊断行：

```
# {"94501":{"identity":"pending_archive","health":"disabled","restore":1,"review":1},"94502":{"identity":"active","health":"active","restore":0,"review":0}}
ok 1 - 945 pending_archive + disabled 同时显示恢复与复查入口，永久注销不显示复查
```

`src/web/artist-panel/SourceManagerModal.vue:37-50` 恢复按钮只在 `account.status === 'pending_archive'` 出现，复查按钮独立 `v-if="isReviewable(account)"`；`:137-139` `isReviewable` 只看 `account.health?.state === 'disabled'`。

为补足该用例未直接断言的 `archived + 非 disabled`，独立探针（`probes/945-audit.mjs`）逐态渲染同一 SFC：

```
[{"tag":"pending_archive+disabled","restore":1,"review":1},
 {"tag":"archived+active","restore":0,"review":0},
 {"tag":"archived+disabled","restore":0,"review":1},
 {"tag":"active+disabled","restore":0,"review":1},
 {"tag":"pending_archive+active","restore":1,"review":0}]
```

永久注销（`archived`、health 非 `disabled`）不出现复查；恢复与复查两个入口在 `pending_archive + disabled` 同时出现。F-04 闭合。

## §4 门禁（报告值与独立实测）

| # | 命令 | 独立实测 |
|---:|---|---|
| 1 | 两条二审探针 ＋ 三条 832 反例 | 全部 exit 0、`# pass 1 / # fail 0`；诊断见 §1.1—§1.3、§3 |
| 2 | `node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b12 + tests/integration/b12 共 37 文件>` | exit 0；`1..55 / # tests 55 / # pass 55 / # fail 0` |
| 3 | 串行全量 `node --test --test-concurrency=1 --test-reporter=tap`（输出 `%TEMP%\b12-r7-full-final.tap`） | exit 0；末 12 行 `1..2207 / # tests 2207 / # suites 0 / # pass 2206 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 337386.9793` |
| 4a | `npm.cmd run build` | exit 0；`✓ built in 15.87s`；Vite >500 kB 为既有非阻断提示 |
| 4b | 12 后缀 `Get-ChildItem src,tests -Recurse -File` 按体积筛 | `SCANNED=1240 OVER=0 MAX=19912` |
| 4c | `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0（在仓库根跑，副本缺 `_intake/artifacts` 全树） |
| 4c | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| 4c | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`；148 已实现 / 3 待依赖 / 11 未实现，exit 0 |
| 4c | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1758`，exit 0 |
| 5 | `node tools/export-contract.mjs --seqs 832,907,945 --out %TEMP%\b12-r7-contract.json` | exit 0；`SNAPSHOT modules=434 seq=251/3 missing=0 state=20` |
| 6 | 反证：`rg -n -w onStop src tests`；`rg -n "health === undefined" src tests` | 均零命中、exit 1；`health?.state` 仅 `SourceManagerModal.vue:138` 一处 |

说明：副本内全量 2207 条少于 r7 报告的 2299 条，差额来自副本未纳入仓库根部历史临时目录；`tests/` 803 个文件全部纳入，55 条 B12 用例数与报告一致。首轮全量中 4 条失败已定位为副本缺 `sources/frozen`、`artifacts/B05/m5/*.json`、`artifacts/B10/fill.json` 及并发取证负载导致的 839 时序抖动；补齐后逐条复跑通过，最终串行全量 0 fail。

## §5 WARNING

- W-01 · `tests/integration/b12/945-review-pending-disabled.test.mjs:104-106` 的第二行断言是 `identity: 'active', health: 'active'`，不是用例标题所称的「永久注销」`archived + 非 disabled`。行为已由本报告 §3 独立探针证明正确（`archived+active → review=0`），但仓内探针未直接断言该态，建议补一行 `archived + health.active`。
- W-02 · `domain.stop()` 未被 `createDownloadWiring` 暴露（`download-domain.js:52-59`），当前仅 `907-restart-force.test.mjs:68,99` 的测试生命周期调用。它不再是「零提供方回调」（区别于 F-03 原问题），但属测试专用生命周期面，记录备查。

## §6 最高要求第 2—5 项

- **第 2 项**：三条改动未见新增 `extends`（`rg` exit 1）；`@state-holder` 快照 `state=20` 未增；12 后缀单文件 `OVER=0`。832 的残留不涉及模块边界，而是回滚取数面不完整。
- **第 3 项**：832 的图库回滚已收敛为原 moves 逆序一个实现，但包根仍缺同一实现；现状等于「图库一套、包根不回滚」，与 `renamer.js:59` 的单一原子单位声明不符。
- **第 4 项**：907 删除零提供方 `onStop` 正确；945 未新增无调用方判定。832 残留不是「给不存在的东西加判定」，而是既有 `allMoves` 未沿成功结果传出。
- **第 5 项**：832 的修法方向正确（复用 `doRename` 已产生的移动事实），但需把完整移动集一次带出，避免图库与包根各持一半事实。

M2_R7_FIRST_END: closed=2/3 fail=1 warn=2
