M2_R6_SECOND: FAIL

## 四条判定表

| seq | 规则 | 判定 | 独立证据 |
|---:|---|---|---|
| 832 | PF-004 | 未闭合 | 仓内的目标占用、旧目录缺失、生产默认调度三条反例均通过。补充探针发现第二个旧目录缺失后，第一个画师的目录与库均回到旧名，库内已登记的原图路径在磁盘上已经失效。见 F-01。 |
| 884 | PF-056 | 已闭合 | `884-corrupt-cover-rebuilds.test.mjs:121` 证明坏 IDAT 的元数据可读、像素解码失败，GET 重建后为 200、可完整解码、只增加一次抓取。`884-import-hit.test.mjs:110–115` 导入等待期间 `http=200 fullyDecodes=true sourceFetches=1`。 |
| 907 | PF-079 | 未闭合 | 下载行为通过。两个独立 Node 进程先后打开同一 SQLite 文件，人工重下 HTTP 200 后等待行 `force=1`；第二个进程读取 `force=1`、建立第二个任务、落盘至新路径，原图字节保留。`stop()` 同批新增了无调用方的 `onStop` 选项。见 F-03。 |
| 945 | PF-117 | 未闭合 | 仓内真实账号探针通过。补充探针用真实 HTTP 将人工停用账号置为待确认，面板无复查按钮，同一账号的后端复查返回 `checked=1 restored=1`。见 F-04。 |

**F-01 · 真实运行故障，批量回滚后原图路径失效。** `src/server/library/renamer.js:173–193` 对已搬项以旧目录名重新调用 `doRename`，`rename-plan.js:23–35` 和 `naming.js:156–185` 会重新生成文件名。实际设置保存链为 `http/routes.js:88–109`。在同一「第二个旧目录缺失」反例中，把第一位画师登记的原图改为受支持的无画师名格式 `旧名/144510338 p0.jpg`。失败后 SQLite 仍指向该路径，磁盘上只有 `144510338 p0 旧名.jpg`。复现目录 `D:/tmp/b12-m2-r6-independent/probe`，命令 `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-review-file-path.test.mjs`，输出 `direct-832.tap` 中 `diskAtRecordedPath=false`、`not ok 1 / # fail 1`，exit 1。

**F-03 · 死公开面，下载域新增的停止回调没有提供方。** `src/server/download/domain.js:33,142–146` 新增可选 `onStop` 并在实例停止时无条件调用。命令 `rg -n -w onStop src tests` 只命中 `domain.js:33 onStop = () => {},` 和 `domain.js:146 onStop();`。`rg -n 'createDownloadDomain' src tests` 找到 1 个生产装配点及 3 个测试装配点，均未传回调。实际路径是 `907-restart-force.test.mjs:68,99` 清理实例时进入 `domain.stop()`，在取消定时器后调用默认空函数。违反最高要求第 4 项与 `REVIEW.md` §1.4。

**F-04 · 跨层契约断裂，待确认覆盖了人工停用的复查入口。** `src/web/artist-panel/SourceManagerModal.vue:37–50,137–139` 在同一组 `v-if / v-else-if` 中先渲染待归档确认恢复，遮住了 health `disabled` 的复查。后端 `src/server/http/routes.js:194–207` 对该账号允许复查。补充探针以真实人工停用 POST、身份 PATCH 和画师面板 GET 复现。命令 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-review-pending-disabled.test.mjs`，输出 `direct-945.tap` 中 `identity=pending_archive health=disabled review=0`，同账号复查 HTTP 200、`checked=1 restored=1`，身份保持 `pending_archive`，`not ok 1 / # fail 1`，exit 1。

## 门禁表（报告值与实测值）

Node `v24.21.0`。下列命令在 `D:/tmp/b12-m2-r6-independent/candidate` 固定副本内独立执行。构建输出和测试临时数据落在副本或临时目录。候选 SHA-256 清单覆盖 6,303 个文件，清单摘要 `0679e1969f7f3238d6ae71f6cdaa0ab3800469e5f7862da27210205a9632fb81`。各命令的原始输出和退出码见父目录的 `*.log`、`*.exit`。

| 门禁命令 | 整改报告值 | 独立实测 |
|---|---|---|
| `node --test --test-concurrency=1 --test-reporter=tap` | r6 `2297 / 2296 / 0 / 1` | exit 0，`# tests 2297 / # pass 2296 / # fail 0 / # skipped 1`，末行 `# duration_ms 354089.0223`。 |
| `npm.cmd run build` | r6 exit 0，`built in 17.09s` | exit 0，`✓ built in 20.10s`。 |
| `Get-ChildItem src,tests -Recurse -File`，按 12 个源码后缀筛选 | r6 `CODE_COUNT=0` | 扫描 1,238 个文件，最大 `tests/integration/misc-search/526-batch-persist.test.js` 19,912 B，`CODE_COUNT=0`。 |
| `node tools/verify-batch-plan.mjs` | r6 `PASS V1–V7` | exit 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | r6 `55 项 / 1120 条 / 后发 19` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B12` | r6 `PASS BATCH-TABLE B12` | exit 0，`PASS BATCH-TABLE B12`，162 行，148 已实现 / 3 待依赖 / 11 未实现。 |
| `node tools/verify-readers.mjs` | r6 `keys=1758` | exit 0，`PASS ZERO-READER keys=1758`。 |
| `node tools/export-contract.mjs --seqs 832,884,907,945 --out D:/tmp/b12-m2-r6-second-contract.json` | r5c 四 seq `missing=0`；r6 两 seq `missing=0` | exit 0，`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | r5c、r6 未列 | exit 0，`status=PASS_PACKAGE_CHECKS_ONLY files=102 G=536 nonG=572 zip_compared=true`。 |

## 重犯注入证据

仓内用例在未修改的候选副本上合跑 exit 0，`# tests 17 / # pass 17 / # fail 0 / # skipped 0`，见 `focused-green.tap`。下表的 Node 探针均以 `node --test --test-concurrency=1 --test-reporter=tap <用例>` 执行。历史字节取自先前二审固定副本，单点回退仅在独立副本的列明位置变更，保留同一用例和其它候选依赖。各行日志位于 `D:/tmp/b12-m2-r6-independent`。

| seq | 历史红态与当前绿态 | 单点重犯实测 |
|---:|---|---|
| 832 | 历史路由和改名器跑 `tests/unit/b12/832-name-order-atomic.test.mjs`，exit 1，首个目录实际为 `新标准名`（`before-832-occupied.tap`）。r4 路由和改名器跑 `832-missing-source.test.mjs`，exit 1，`oldPathExists=false`（`before-832-missing.tap`）。候选同两用例及 `832-production-retry-consistency.test.mjs` 为 `ok 9–11`。 | 在 `http/routes.js:104` 将批路径改回 `renameArtistFolder`，恢复失败后登记重试的行为。生产默认调度用例 exit 1，`# fail 1`，`currentName=other-old rel_path=free-target oldExists=false newExists=true`（`mut-832-production-retry.tap`）。候选同一断言要求并验证旧身份名、旧路径和旧磁盘目录，同时 `pending=null`。 |
| 884 | 较早生成器跑 `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs`，exit 1，`not ok 2`（`before-884-pixels.tap`）。r4 生成器跑 `884-import-hit.test.mjs`，exit 1，`http=404 sourceFetches=1`（`before-884-import.tap`）。候选 `ok 1–3`，等待期 `http=200 sourceFetches=1`。 | `cover/generator.js:64` 仅移除 `{ full: true }`。同一坏 IDAT 反例 `not ok 2`，`fullyDecodes=false`，`# tests 2 / # pass 1 / # fail 1`，exit 1（`mut-884-pixels.tap`）。 |
| 907 | 仅换回 r4 `download/repository.js`，保留候选迁移和生命周期以隔离持久化差异。`tests/integration/b12/907-restart-force.test.mjs` exit 1，等待行已消费、任务数 1、期望 2（`before-907-repository.tap`）。候选 `ok 4–6,12–15`，卡片与详情可触发人工重下，恢复后 `tasks=2 originalIntact=true`。 | `download/repository.js:265` 写入参数改为 `0`，既有用例 exit 1，`# fail 1`（`mut-907-force.tap`）。再用两个进程复现同一退化。PID 43800 首轮 HTTP 200、`force=0`；PID 40360 启动后消费行，`tasks=1 originalIntact=true`、exit 1（`restart-mutant-*.tap`）。 |
| 945 | 换回 r4 SFC 后，`tests/integration/b12/945-real-panel.test.mjs` 真实停用得到 `disabled review=0 displayed=正常`，exit 1，`# fail 1`（`before-945-panel.tap`）。候选 `ok 7–8,16–17`，人工停用 `review=1`、永久归档 `review=0`，复查不改变永久注销与待确认身份。 | `SourceManagerModal.vue:138` 恢复 `account.health === undefined \|\| …`，三份仓内用例仍然 exit 0，`# tests 4 / # pass 4 / # fail 0`，缺少对应断言（`mut-945-undefined-original.tap`）。临时补充真实 SFC 渲染的缺字段输入检查，候选 `reviewButtons=0`；重犯 `reviewButtons=1`，exit 1，`not ok 3 / # fail 1`（`direct-probes.tap`、`mut-945-undefined-probe.tap`）。该缺字段用例只验证判定表达式。F-04 的实际业务复现使用带 health 的真实面板响应。 |

907 两进程绿态复现，在 `D:/tmp/b12-m2-r6-independent/probe` 依次运行：

```powershell
node restart-907.mjs before D:/tmp/b12-m2-r6-independent/restart-green-valid
node restart-907.mjs after  D:/tmp/b12-m2-r6-independent/restart-green-valid
```

首次输出 `pid=45776 http=200 deferred=true force=1 active=1`。第二次输出 `pid=41836 force=1 tasks=2 originalIntact=true`，随后输出 `secondPath=画师甲/910 p0 画师甲-1.jpg completed=true originalIntact=true`，两进程均 exit 0。探针用临时 SQLite 和图库、受控 429 响应及两张不同的 1800×800 JPEG。两个进程顺序关闭和重开同一数据库，在生产下载域经真实 HTTP 入口、首轮 429 后的延迟请求、恢复准入和原图写盘各自取证。复跑时给两条命令指定同一个全新数据目录。

## 结构与越界

- 本轮四个 seq 的源码差异无 `extends`，无新增模块级可变状态。`archived-review` 登记命中归属快照，`http/routes.js:123–124,150–151` 同一 `createRoutes` 装配闭包创建、读写节流状态。下载定时器与改名待重试状态也各在工厂闭包内。
- 832 的 `renameArtistFolder` 在 `renamer.js:131–139` 调 `renameArtistFolderOnce`，只对失败登记重试，单次搬盘由 `doRename` 执行。批路径通过一次改名能力调用同一实现。F-01 的问题在已完成项的恢复边界，逆向再规划无法还原文件名。另核 `rg -n renameArtistFolder src tests`，r6 批路径切至 Once 后，原 `renameArtistFolder` 包装当前只在测试调用。原单画师重试用例的绿态证明该函数行为，应用调用边只有批路径的 Once。
- 884 的缓存像素判定集中在 `cover/generator.js:60–69`，生成路径 `:94` 和等待分支 `:205` 调用同一判定；覆盖合法命中和坏图重建。907 的 `034_deferred_force.sql:2` 作为本项的首次 schema 变更，经既有迁移入口执行，延迟记录由仓储单处写读。独立运行 `node migration-907.mjs <新临时数据库>`，真实迁移 1–33 创建的库经 `migrate` 得 `versionBefore=33 versionAfter=34 notnull=1 dflt_value="0"`，既有活动行 `force=0`、`active=1`。两个 seq 未发现另立覆盖链或旁路。
- 907 的外层生产组合根 `src/server/wiring/download-domain.js:10–24,37–58` 与 HEAD 字节一致，保留原公开面。内部 `createDownloadDomain` 新增的 `transfer` 覆盖由测试注入，并由生产下载执行器消费同一函数签名；`stop()` 只在重启用例的实例清理中调用。其附带的 `onStop` 输入没有提供方，见 F-03。
- 945 的 grep 结果是 `SourceManagerModal.vue:138` 只判断 `account.health?.state === 'disabled'`，`http/routes.js:127,200` 读同一账号健康事实，`artist-panel/query.js:41–50` 将该状态投影给前端。但实际按钮 `SourceManagerModal.vue:38,45` 先按身份状态分支，F-04 实测有效资格不同。
- 2026-11-28 已存在的 11 个未提交设置、来源优先级和偏好改动都随全量门禁执行。逐文件与 r4 固定副本做 SHA-256 对照，11/11 完全相同，未计入本轮整改差异。文件和哈希见 `provenance.log`。收尾共复核 `src/tests/tools/ledger` 与四个指定账目 1,327 项，工作区新增 0、字节变化 0，候选副本的对应字节变化 0。

## WARNING 清单

- W-01 · 全量 Node 有 1 个环境跳过。`full.log:10435` 记录本机候选端口均被外部监听占用，监听不过场景跳过。该项不涉及上述四个 seq。
- W-02 · Vite 对压缩产物大于 500 kB 给出提示，构建 exit 0。20 KB 源码体积门禁的实测为 0 个超限。
- W-03 · `http/routes.js:90` 仍写「搬盘前先预检整批目标」，当前路径是在每个画师的 `renamer.js:57` 检查目标，后续冲突由 `:181–193` 处理回滚。注释偏差本身不另计阻断。

M2_R6_SECOND_END: closed=1/4 fail=3 warn=3
