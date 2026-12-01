# B10 全量门禁 11 项基线红归因（续接单，SEQ=84）

状态：11/11 已静态归类。**本席未复跑任何测试**；红态沿用隔离日志。G2／G8 四项根因是推断，未证实。上轮阻塞报告 `baseline-gates-triage.md` 原样保留。

## 0. 输入、方法、限制

- r6 报告 `artifacts/B10/review/B10-m3-settings-r6.md:57`：2,224 tests／2,212 pass／11 fail／1 skip，`BASELINE_MATCH=11 … NEW_GATE_FAILURES=0`。
- 实测输出 `D:/tmp/b10m3r6-review/full-node-control.log:2271-2549`。该日志跑在隔离副本上；本席读的是仓库现行源码，未做两者指纹比对。
- 本单两次 `Grep` 仍返回 `EUNKNOWN … uv_spawn`；`Read` 可用。因此没有做全仓同类检索（`REVIEW.md` §4.3 这一步欠着），也没有查 git 历史。「引入批次」按源码注释、`HANDOFF.md`、`ledger/BATCH_PLAN.csv` 推定。
- 规则原文：本席读到了 GM-089、GM-141、GM-247。seq 29、56（G-CAND-34／61）原文未打开，下文所述含义取自用例名与文件头注释。
- 下文「调用方」只列读到的直接路径，不代表全仓穷尽。

## 汇总

| 组 | 项数 | 用例 | 类别 | 把握 | 用例批次 → 引入批次 |
|---|---|---|---|---|---|
| G1 | 1 | 780 | 测试夹具漂移 | 高 | B07 → B07 |
| G2 | 1 | 721 | 测试等待预算（时序前提） | **推断** | B06 → 未定 |
| G3 | 1 | 56 | 静态词面守卫过期 | 高 | B03 → B07 M3、B08 M3 |
| G4 | 1 | m0 迁移表清单 | 期望清单漂移 | 高 | B00 基建用例 → B08 |
| G5 | 2 | scope-gate :27、:104 | 样本路径漂移 | 高（具体哪些用例造成跨批未列出） | 批外工具 → B06／B07 用例引用 |
| G6 | 1 | SSE 依赖方向 | **产品侧结构偏离** | 高（修哪一侧是选择） | 第 3 项结构守卫 → B10 M2 seq 515 |
| G7 | 1 | 29 接口面 | 期望前提过期 | 高 | B07 → B07 M3 seq 519 |
| G8 | 3 | 720 ×3 | 同 G2 | **推断** | B06 → 未定 |

合计 11。

## G1 780 备份快照（`tests/integration/backup/780-manual-snapshot-consistency.test.js:9`）

- 失败：`backup_write_failed`，cause `db.prepare(...).get is not a function`，`format.js:88`（日志 :2282-2299）。
- 调用路径：用例 :35 → `createBackup`（`backup/create.js:95`）→ `selectManagedRows`（`backup/format.js:88`）。另一读者 `computeDataHashFromDb`（`format.js:139`，经 `wiring/import-domain.js:19`）。
- 规约：GM-247「手动导出管理资料不打断后台任务，但读取数据库一致性快照，导出时新变化待下次备份。」
- 根因：用例的 reader 代理（:24）把**所有**含 `FROM sqlite_master` 的语句替换成只有 `all()` 的对象。`format.js:88` 后来用 `.get()` 查同一张系统表（注释 :85-86，seq 773 安全副本需要），被一并拦截。产品行为符合注释所述需要。
- 最小文件：仅该用例。:24 改为只拦 DDL 查询，即 `if (!sql.startsWith('SELECT type, name, sql FROM sqlite_master')) return statement;`（与 `create.js:91` 字面一致）。
- 验收：:42、:43、:47 三条断言原样通过（并发写已发生、主库 2 行、备份 1 行）。

## G2 721 无键换版（`tests/integration/download/721-keyless-version-local-complete.test.js:34`）

- 失败：`:89` `Cannot read properties of undefined (reading 'versionId')`，即第二个任务的目标路径在 `local_file` 里没有记录（日志 :2301-2306）。
- 调用路径：`requestCard`（`download/service.js:245`）→ `runner.run`（`download/runner.js:83-97`）→ `worker.js` 的 `verifyOriginal` → `assertOriginalAdmission`（`size-admission.js:24`）→ `decodeProbe(full)`（`image/format.js:349-364`，`metadata()`＋`stats()`）→ `writeOriginal` → `onWritten` → `upsertFile`。
- 规约：GM-141「本地已有真实完整原始文件时跳过正式重复下载。」
- 推断根因：用例 :17-20 的 `until` 最多转 800 次 `setImmediate`，**返回值从未被断言**（:67、:83）。第二版图（2000×900）真实解码若未在预算内完成，:89 读到的就是尚未落盘。:81-82（换版不短路）已通过。
- 未排除：解码或写盘真的挂住（产品缺陷）。本席读 `runner.js`、`writer.js` 未见会让任务永久停在 running 的分支，但这不是运行证据。
- 最小文件：仅该用例。`until` 改为按墙钟截止（如 10 s），并断言两次返回 `true`。
- 验收：两处 `until` 为 true；:89、:90、:105、:106、:107 原断言通过。**若 10 s 后仍超时，改判产品缺陷**，查 `format.js` 解码链。

## G8 720 尺寸准入三项（`tests/unit/download/720-obtained-size-admission.test.js:20、:46、:60`）

- 失败：三项在 :34、:55、:70 读到 `'running'`，期望 `failed`／`failed`／`completed`（日志 :2494-2549，各约 145-170 ms）。
- 调用路径：同 G2，经 `tests/unit/download/_fixture.js:90-100` 装配的 worker。
- 规约：GM-089「正式下载完成后，实际取得的图片尺寸须满足1700+770的准入标准，错误规格按任务机制重试。」
- 推断根因：与 G2 同簇。`until`（:10-12）只转 500 次 `setImmediate`，超时静默返回；状态仍是 running 说明传输、解码、写盘这条链在读取时刻还没结束。
- 缺的证据：单文件复跑结果；此前全绿（B06 收口记录）为何变红。不能据此宣称是并发负载所致。
- 最小文件：仅该用例，`until` 改墙钟截止并在超时时抛错。`_fixture.js` 的 `tick` 与 `flush` 不必改。
- 验收：1699×770 与 1700×769 均 `failed` 且无正式文件；首项 `attempts=1`、`schedule.size=1`，换达标字节后 `completed`；1700×770 原字节落盘。超时则改判产品缺陷。

## G3 56 固定代表作品静态守卫（`tests/integration/identity/schema-negative.test.js:105`）

- 失败：:112 的扫描命中 `src/web/restore/RestoreCard.vue`、`src/web/shell/similarity-notifications.js`（日志 :2308-2332）。
- 调用方：用例自带 `scan`（:28-41）扫 `src/server/db/migrations` 与 `src/web`，无产品调用链。
- 规约：seq 56（G-CAND-61），用例名「无画师固定代表作品/指定封面…」。
- 根因：词面 `/cover/` 误中。`RestoreCard.vue:45` 是 `/api/cover/…?localOnly=1` 作品缓存缩略图（seq 503）；`similarity-notifications.js:98,140` 是 `recoverCompleted`（re-cover）。两处都与画师代表作品无关。
- 最小文件：仅该用例，按 :81-103 既有先例在 `M3_CACHE_COVER_FILES` 加两项并各注明来源。代价：这两个文件今后整体不受此扫描约束。
- 验收：:112 返回 `[]`；列断言 :110 不动。
- **被遮挡**：:131-138 的第二组扫描本次没有执行到。上述两文件按读码不含其词面，其他文件未核，修后须以实跑为准。

## G4 迁移表清单（`tests/integration/server/db.test.js:113`）

- 失败：实际表集合比 `EXPECTED_TABLES` 多一项 `source_reminder_snooze`（日志 :2334-2406），其余一致。
- 调用路径：`migrate`（`server/db.js`）→ 迁移目录。该表另一读者是备份清单 `backup/format.js:52`。
- 规约：无独立 seq；该表对应 `format.js:13` 所称「补源提醒暂缓」（B08，seq 1）。
- 根因：B08 加表后清单未同步。
- 最小文件：仅该用例，在 `'source_priority'`（:91）与 `'ui_pref'` 之间加 `'source_reminder_snooze'` 及归属注释。
- 验收：:123 `deepEqual` 通过，仍是精确全集比较。

## G5 scope-gate 两项（`tests/tools/scope-gate.test.mjs:27、:104`）

- 失败：:29 `该路径跨批：B05/B06/B07`；:106 `problems.length` 为 2，期望 1（日志 :2408-2448）。
- 调用路径：`judgeMutate`／`judgeScope`（`tools/lib/scope.mjs:138、:267`）→ `loadPathSeqs`（:63-76，从现行 `tests/` 反推）。
- 规约：工具契约（`scope.mjs:1-3、:216-219`）：跨批路径应 FAIL。
- 根因：两例把 `src/server/similarity/**` 当单批样本；后续批次的用例引用了该目录，闸门按设计判跨批。:104 的第二条 problem 就是同一个跨批。门禁逻辑本身未见错误。
- 最小文件：仅该用例。
  - 首选：换成真实的单批路径。**候选未验证**：`src/server/crawl/gates.js` 配 `BATCH=B04`（:33、:111 只证明其归属含 B04）。先用 `judge` 实测 `batches` 恰为一项。
  - 备选（仅 :27）：给 `judgeMutate` 传合成的 `pathSeqs`；代价是该例不再走真实仓库反推。
- 验收：:27 `ok=true` 且 `batches` 精确单项；:104 `problems.length===1` 且匹配 `/缺 SEQ/`。两条长度断言都不放宽。

## G6 SSE 依赖方向（`tests/unit/account-health/dependency-direction.test.js:88`）

- 失败：`artist-panel/stream.js` 的导入者为 `http/routes.js`＋`main.js`，期望仅 `main.js`（日志 :2450-2473）。:89（stream 零 import）已过。
- 调用路径：`routes.js:8` 导入常量 `PANEL_CHANGED` → :84-89 `createPriorityResolver.onNameOrder` → `stream.publish(PANEL_CHANGED, {kind:'name-priority'})`。
- 规约：用例 :3、:90「由组合根 main.js 接线并把 publish 注入」；seq 515（B10 M2，注释 `routes.js:84`）。
- 归类：真实的结构偏离，不是运行行为缺陷。同文件已有注入先例（`services.publishIdentity`、`publishNotifications`，`main.js:348-349`）。
- 最小文件（建议改产品）：`src/server/main.js` 在 services 加 `publishPanel: (detail) => stream.publish(PANEL_CHANGED, detail)`；`src/server/http/routes.js` 删 :8 导入，:87 改调 `services.publishPanel`。
- 替代 [选择]：放宽用例允许 `ROUTES`（它在 :16-17 已被认作第二组合根）。会弱化现有断言，本单不建议。
- 风险：`main.js` 当前字节数本席未测。M2 收口时 19,449 B、当时按 ≤19500 控制，新增约 70 B 可能越过该线（硬上限 20000）。其他直接调用 `createRoutes` 的夹具是否需补 `publishPanel`，未检索。
- 验收：本用例原样通过；保存名称来源序且有改名时仍发出一次 `PANEL_CHANGED{kind:'name-priority'}`，无改名不发（现有用例是否覆盖未核，没有就先补红用例）；`main.js` 体积实测。

## G7 29 备份接口面（`tests/unit/backup/29-no-backup-password-encryption.test.js:18`）

- 失败：:28 `'packageRoot' in repository.getConfig()` 为 `true`（日志 :2475-2492）。:19、:20、:25 已过。
- 调用路径：`library/repository.js:29` 投影 `packageRoot` → `path-config.js:98`（`status()`）、:200（`packageRoot()`）；写入面 `library/routes.js:75-79` `POST /api/library/package-root` → `setPackageRoot`。
- 规约：用例自述「只暴露有生产消费者的接口」（seq 29）；seq 519（B07 M3）引入可选包目录。
- 根因：断言写下时 `packageRoot` 无消费者，现在有了。产品符合该用例自己的原则。
- 最小文件：仅该用例。:28 改为正向断言 `assert.equal(repository.getConfig().packageRoot, '')`，不直接删行。默认值 `''` 依据 `path-config.js:142` 注释推定，列默认值未打开迁移文件核实。
- 验收：:19、:20、:25 原样通过，新正向断言通过；第二例（密码／凭据排除，:34）不动。

## 分批清单

| 工单 | 项数 | 内容 | 写入面 | 派单范围 |
|---|---|---|---|---|
| W1 用例同步 | 6 | G1、G3、G4、G5、G7 | 上述 5 个用例文件 | 全在 `tests/`，按 `scope.mjs:186-189` 属批外公共面，可不带 SEQ |
| W2 下载等待诊断 | 4 | G2、G8 | `721-….test.js`、`720-….test.js` | 同上。**先单文件复跑取证**，超时则停下改判并另立产品单 |
| W3 依赖方向 | 1 | G6 | `src/server/main.js`、`src/server/http/routes.js`（必要时一条 515 用例） | B10／seq 515；两文件是否跨批需按 `scope.mjs` 实跑，可能需要批准记录 |

三单互不依赖。

## 续做前置（需要能执行命令）

1. `node --test` 逐个单跑 11 项所在文件，确认红态；G2／G8 单跑若为绿，记为仅全量并发下出现。
2. 全仓检索同类模式：固定次数的 `until(...tick)` 且不断言结果；对 `sqlite_master` 的语句代理；`createRoutes(` 的调用方。
3. 改后串行跑全量，要求 0 fail；留意 G3 被遮挡的第二组扫描。
