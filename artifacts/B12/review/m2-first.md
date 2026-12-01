B12_M2_FIRST: FAIL

## 0. 范围与取证

- 审对象：`artifacts/dispatch/B12-m2-build.md`、`artifacts/B12/m2-build.md`（自报 `B12_M2_BUILD: PASS`、`seq=5/5 gate=PASS`）。
- 原件：`_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json` 的 PF-004／PF-005／PF-056／PF-079／PF-117；PF-117 的 refs 另核 `GM_F01.json` GM-236—GM-240、`GM_F04.json` GM-241。
- 本轮实跑：6 份目标用例单跑、6 份合并跑、`CODE_COUNT`、四校验器、`export-contract --seqs 832,833,884,907,945`；另写三个只读探针到 `D:/tmp/b12-m2/`（`833-probe.mjs`、`833-direct-probe.mjs`、`907-probe.mjs`）。
- 按派单 §4 未重跑全量 `node --test`、未重跑 build。
- 红态复核口径：本轮未在隔离副本回退 `src`（工作树只读约束），按报告红态文本 + 对应 Diff 判可信度；833/907 的绿态另有独立探针反证。

## 1. 逐 seq 四件表

| seq | 红先绿后 | 义务覆盖 | 用例质量 | 反证点 | 判定 |
|---|---|---|---|---|---|
| 832 | PASS | PASS | PASS | PASS | PASS |
| 833 | PASS | FAIL | FAIL | 部分成立 | FAIL |
| 884 | PASS | PASS | PASS | PASS | PASS |
| 907 | PASS | FAIL | FAIL | FAIL | FAIL |
| 945 | PASS | PASS | 部分成立（WARNING） | PASS | PASS |

### 832 · PF-004

- 红先绿后：报告红态「`'旧名' !== '新标准名'`（回调未搬目录/未更新 `artist_folder.rel_path`）」与 Diff 一致；回退 `src/server/http/routes.js:104-117` 的 `renameArtistFolder` 调用后，`tests/unit/b12/832-name-order-renames-folder.test.mjs:67`（`getFolder(artistId).rel_path`）与 `:68`（旧目录消失）会变红。可信。
- 义务覆盖：`src/server/http/routes.js:86-101` 只从身份域公开读面（`listArtists`／`currentSourceNames`／`currentName`／`resolveStandardName`）推出改名集合；`:104-117` 在 `applyNameOrder` 后按 `library.renamer.renameArtistFolder` 搬目录，任一 `!ok` 即抛错（可观察，未静默吞错）。`applyNameOrder` 的生产调用点经 `rg` 只有 `http/routes.js:108`，重建数据库路径未接，符合 note「重建数据库阶段不搬旧图」。
- 用例质量：`832-name-order-renames-folder.test.mjs:20-70` 用真 `createRoutes`、真 SQLite、真临时目录、真 `PUT /api/settings/source-priorities`；断言 `currentName`、`artist_folder.rel_path`、旧目录消失、新目录文件名、原图字节五处；`renameArtistFolder` 未被桩替换。
- 反证点：成立（改回只调 `applyNameOrder`，上述三处同时变红）。
- WARNING：`artistRenamesForNameOrder`（`http/routes.js:86-101`）与 `applyNameOrder`（`src/server/identity/names.js:25-34`）重复推导同一「哪些画师换标准名」事实；`actuallyRenamed`（`http/routes.js:106-107`）在 `applyNameOrder` 之前计算，条件恒等于 `renames`，属冗余判定；多画师批量改名中途失败时已搬目录不随 `priority.js:126` 的 DB 事务回滚，报告未说明补偿策略；改名失败路径无用例。

### 833 · PF-005（FAIL）

- 红先绿后：报告红态「`'resolved' !== 'open'`」与 Diff 一致；回退 `src/server/attribution/confirm.js:104,186` 两个 gate 后，`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:49` 会变红。可信。
- 义务覆盖：FAIL。PF-005 要求「只有经人工批准与明确证据才能形成有效关联」，实现只在「最近一条 applied 决策是 `other_note`」时才拦：
  - 新事项没有任何决策、没有证据，直接 `confirm` → 放行（`pendingCorrectionWithoutEvidence` 在 `src/server/attribution/confirm.js:39-43` 因 `latest` 为 `undefined` 返回 false）；
  - 先 `other_note` → 第一次 `confirm` 被拦（返回 `{before:{},effect:{}}`），但 `src/server/attribution/review.js:135` 仍 `addDecision({verdict:'confirm'})` 记为 applied；第二次 `confirm` 的 latest 已不是 `other_note` → 闸失效。
  - 实测（真 HTTP + 真 SQLite，`tests/integration/attribution/_fixture.js:19-58`）：

```
node D:/tmp/b12-m2/833-direct-probe.mjs
DIRECT_CONFIRM http=200 itemStatus=resolved accounts=["u-direct"]

node D:/tmp/b12-m2/833-probe.mjs
OTHER_NOTE http=200 itemStatus=open
CONFIRM1 http=200 itemStatus=open accounts=0
CONFIRM2 http=200 itemStatus=resolved accounts=1 accountUids=["u-probe-833"]
```

- 用例质量：FAIL。`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:41-50` 与 `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:25-31` 都只覆盖「`other_note` 后一次 confirm 被拦」，没有直接 confirm、没有二次 confirm；因此绿态只证明窄路径，不证明 PF-005。
- 反证点：部分成立。删掉 `confirm.js:104,186` 的 gate 会让现有覆盖用例变红；但 gate 本身依赖决策历史，删/不删都挡不住上述两条绕过，故反证点未覆盖义务。
- 关联最高要求 3：同一证据规则被实现成「看最近一条决策」的启发式，而非权威证据判定，属旁路式闸门。

### 884 · PF-056

- 红先绿后：报告红态「坏 `.bin` 仍 `200 decoded=false`、`sourceFetches` 不增」与 Diff 一致；回退 `src/server/cover/generator.js:84,193` 的 `decodeProbe` 后，`tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs:67` 变红。可信。
- 义务覆盖：`generator.js:82-89` 与 `:191-198` 在缓存命中时先 `decodeProbe`，坏字节落到既有单次生成链；`884` 用例 `:56-71` 断言首次 1 次抓取、健康命中仍 1 次、损坏后重建 1 次（2）、修复后仍 2 次；未新增全库/按画师手动清理入口。
- 用例质量：真 HTTP、真缓存 `.bin`、真字节、sharp 解码；`fetchRemote` 只提供网络字节，未替换判定链。
- 反证点：成立（命中改回无条件返回 → 解码/计数同时变红；每次请求都重建 → 健康命中计数变红）。
- WARNING：同一「缓存字节必须可解码」判定在 `generateAndCache:84` 与 `getCover:193` 重复实现；并发损坏请求的 inflight 去重未在本用例覆盖。

### 907 · PF-079（FAIL）

- 红先绿后：报告红态「`Error: file_not_missing`」与 Diff 一致；回退 `src/server/library/routes.js:96-99` 的 force 分支后，用例会 400。可信。
- 义务覆盖：FAIL。`src/server/download/redownload.js:4-9` 的生产适配器只把 `{workId, pageKey}` 传给 `requestCard`，**丢弃 `force`**；生产装配 `src/server/download/domain.js:134-137` 正是 `createRedownload({cardsOf, requestCard: service.requestCard})`。`src/server/download/service.js:147` 只读 `card.force`，`:180` 因此仍走 `local_complete`。

```
node D:/tmp/b12-m2/907-probe.mjs
AUTO created=false reason=local_complete
FORCE_ENDPOINT {"triggered":false,"deferred":false,"pending":false,"noConfirmation":true,"relPath":"画师甲/907 p0 画师甲.png","taskId":null,"created":false}
TASKS=0
```

- 用例质量：FAIL。`tests/integration/b12/907-manual-redownload-existing.test.mjs:39-45` 自造 `download.redownload` lambda 转发 `force`，没有走生产 `createRedownload`；已有真实适配器用例 `tests/integration/download/588-redownload-triggers.test.js:64-66` 未扩展。绿态是桩件假绿。
- 反证点：FAIL。报告写「删 `!unit.force` 会让 `local_complete` 变红」，但真实适配器根本没把 `force` 送到 service；该反证只覆盖测试里的 lambda，覆盖不到生产断链。
- 授权范围关联：修复点 `src/server/download/redownload.js` 不在施工单允许清单；报告未按派单「若必须动清单外 src 文件：写需扩范围并停下」申报，而是用桩绕过。

### 945 · PF-117

- 红先绿后：报告红态「复查入口 404、账户仍 archived」与 Diff 一致；回退 `src/server/http/routes.js:131-150` 的 `reviewArchivedAccounts`/`:180` 端点后，`tests/integration/b12/945-archived-account-review.test.mjs:72` 会 404。可信。
- 义务覆盖：`http/routes.js:131-150` 列所有 `archived` 账户 → `health.runner.checkArchivedAccounts` → 逐条 `applyAccountChange(...,{status:'active'})`（`:146`）→ 发 `archived-review` 面板事件；`:180` 显式复查端点。`probe-runner.js:100-126` 真实分类 `success→unarchive`、非 success→trace；`probe-plan.js:13` 30 天常量、`:109` due 判定，`rg` 确认 `http/routes.js`/`probe-runner.js` 无 `setInterval/setTimeout`，未注册 24h/30d 定时器。`945` 用例 `:72-83` 真 HTTP + 同库断言 `{checked:2,restored:1}`、人工停用恢复、永久注销保持 `archived`、`pending_archive` 不混淆、通知读面同库、二次调用 `checked=0`。
- 用例质量：部分成立（WARNING）。`health.runner` 是桩（`tests/integration/b12/945-archived-account-review.test.mjs:36-42`），真实 `checkArchivedAccounts` 的分类链未在本用例端到端；由 `tests/unit/account-health/probe-verdict.test.js:89`（404→`still_not_recovered`）与 `tests/integration/account-health/runner-core.test.js:163-175`（success→unarchive、429→trace、未到周期跳过）间接覆盖。
- 反证点：成立（决策不交 `applyAccountChange` → 状态不变；把永久注销也列 unarchive → `:76` 变红；去掉节流 → `:83` 变红）。
- WARNING（建议主控裁定）：`src/web/artist-panel/SourceManagerModal.vue:35-43,189-193` 的「恢复」按钮仍直接 `PATCH /api/accounts/:id {status:'active'}`，绕过复查决策；施工单允许路径写成不存在的 `src/web/shell/SourceManagerModal.vue`（实际文件在 `src/web/artist-panel/`），本轮未改。该行为与施工单 §945 禁止「恢复按钮绕过复查决策直写 active」不一致。
- WARNING：节流事实两处表示——`http/routes.js:133` 的全局 `lastAt` 与 `probe-runner.js:106` 的逐账号 `lastCheckedAt`（组合根固定传 0），后者在本路径恒为「到期」。

## 2. 授权范围核对

`git status --short src` 有 27 个 `M` 文件；按 mtime 与 `git diff` 区分，本轮内容变更只有下列 6 个（均 `>17:00`），其余 21 个为 11/27—11/28 的既有改动。

| 文件 | 清单内/外 | 是否必需 | 结论 |
|---|---|---|---|
| `src/server/http/routes.js` | 内 | 是（832/945） | 通过 |
| `src/server/attribution/confirm.js` | 内 | 是（833） | 通过授权，但实现不足（F-01） |
| `src/server/cover/generator.js` | 内 | 是（884） | 通过 |
| `src/server/download/service.js` | 内 | 是（907） | 通过，但上游断链（F-02） |
| `src/server/library/routes.js` | 内 | 是（907） | 通过，但下游断链（F-02） |
| `src/server/account-health/probe-runner.js` | 内 | 是（945） | 通过 |
| `src/server/cover/cache.js` | 内 | 否（未改） | mtime 变、`git diff` 空，无内容变更 |
| `src/server/library/renamer.js` | 内 | 否（未改） | 无内容变更 |
| `src/web/shell/SourceManagerModal.vue` | 内（路径不存在） | 未改 | WARNING：实际文件 `src/web/artist-panel/SourceManagerModal.vue`，本轮未改 |
| `src/server/download/redownload.js` | **外** | **是（907 修复点）** | **未改、未申报扩范围 → 关联 F-02** |
| 其余 21 个 M 文件（`crawl/task-routes.js`、`lifecycle/routes.js`、`main.js`、`platform/*`、`settings/*`、`web/*`） | 外 | 非本轮（mtime 11/27—11/28） | 不计越界；报告未说明本轮/存量区分，WARNING |

## 3. 门禁复核

| 项 | 复核 | 结果 |
|---|---|---|
| 目标用例单跑 | 6 份逐份 `node --test --test-concurrency=1 --test-reporter=tap <file>` | 全部 `EXIT=0`；832 `1/1/0/0`、833-int `2/2/0/0`、833-unit `2/2/0/0`、884 `1/1/0/0`、907 `1/1/0/0`、945 `1/1/0/0`（tests/pass/fail/skipped） |
| 6 份合并跑 | 报告同款命令 | `EXIT=0`，`tests 8 / pass 8 / fail 0 / skipped 0` |
| 串行全量 | 报告数 `tests 2272 / pass 2271 / fail 0 / skipped 1` | 未重跑；与 `m1-guards-fix-r1.md` 的 2266 基线 + 本轮 8 条用例 = 2274 差 2，报告未解释（WARNING） |
| 构建 | 报告 `BUILD_EXIT=0`、`built in 16.89s` | 未重跑，按报告记 |
| 单文件体积 | 12 个代码后缀过滤 `Length > 20000` | `CODE_COUNT=0` |
| 四校验器 | 实跑 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B12`／`PASS ZERO-READER keys=1750` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out D:/tmp/b12-m2/contract-review.json` | `SNAPSHOT modules=434 seq=251/5 missing=0 state=20`；`seqMissing=[]`；5 个 seq 均有 `seqTests` 归属 |

## 4. 结构四子条

- **依赖接口不依赖实现**：新调用只走公开面——`applyAccountChange`（`src/server/identity/binding.js` 导出）、`resolveStandardName`／`applyNameOrder`（`src/server/identity/names.js` 导出）、`library.renamer.renameArtistFolder`（`createLibraryServices` 公开返回）、`health.runner.checkArchivedAccounts`（`probe-runner.js` 公开返回）、identity repo 公开方法；未见深引用内部路径或读写他人内部字段。结论：通过。
- **单一职责**：832 的「名称序变更→标准名+目录同步」、884 的「封面缓存完整性」、945 的「归档复查组合根」各自可一句话说清，移走对应问题则输出一起失效；833 的闸门寄居 `confirm.js` 但实现为决策历史启发式（不归属权威证据规则）；907 的 `force` 在 route/service 两处表示而 adapter 丢失（同一事实断成两截）。结论：832/884/945 通过；833/907 见 F-01/F-02。
- **组合优先于继承**：6 个改动文件 `rg "extends\s+[A-Za-z_$]"` 无命中；复用均经函数注入/组合根装配。结论：通过。
- **状态纪律**：`@state-holder archived-review` 登记在 `src/server/http/routes.js:129`，`archivedCheckState` 的读写仅 `:133-134`（同文件组合闭包）；`export-contract` 的 `stateHolders` 含该条，未见未登记新增。结论：通过。
- **单文件 ≤ 20000 B**：`CODE_COUNT=0`。结论：通过。

## 5. 最高要求 2—5 逐项

- **第 2 项（模块化）**：PASS，附 WARNING（832 改名集合重复推导、884 解码探测两处、945 节流两处；均不阻断本轮）。
- **第 3 项（禁止补丁套补丁）**：FAIL。833 用「最近决策是 other_note」的启发式代替权威证据规则，且被直接 confirm／二次 confirm 绕过；907 的 `force` 在 route/service 有表示、adapter 丢弃，测试再用自造 lambda 补平，属旁路。
- **第 4 项（禁止给不存在的东西加判定）**：WARNING。832 的 `actuallyRenamed` 在 `applyNameOrder` 前计算，条件恒等于 `renames`，是冗余判定；945 组合根固定传 `lastCheckedAt: 0`，使 `probe-runner` 的逐账号到期判定在本路径恒真。
- **第 5 项（良好修改空间）**：WARNING。832 同一改名集合推导两处；884 同一解码判定两处；945 同一节流事实两处；建议各收成一处权威实现。

## 6. FAIL 清单

- **F-01（seq 833）**：`src/server/attribution/confirm.js:39-43`（`pendingCorrectionWithoutEvidence` 只看最近 applied 决策）、`:104`／`:186`（拦下时返回空 effect）、`src/server/attribution/review.js:135`（空 effect 仍记 `confirm` 为 applied）。
  - 运行路径：`node D:/tmp/b12-m2/833-direct-probe.mjs` → `DIRECT_CONFIRM http=200 itemStatus=resolved accounts=["u-direct"]`；`node D:/tmp/b12-m2/833-probe.mjs` → `CONFIRM2 http=200 itemStatus=resolved accounts=1 accountUids=["u-probe-833"]`。
  - 关联：本次加固只加了「latest 是 other_note」的窄闸，未覆盖直接 confirm／二次 confirm。
- **F-02（seq 907）**：`src/server/download/redownload.js:4-9`（丢弃 `force`）、`src/server/download/domain.js:134-137`（生产装配）、`src/server/library/routes.js:96-100`（route 已传 force）、`src/server/download/service.js:147,180`（service 只读 `card.force`）；`tests/integration/b12/907-manual-redownload-existing.test.mjs:39-45`（自造 adapter 桩）。
  - 运行路径：`node D:/tmp/b12-m2/907-probe.mjs` → `FORCE_ENDPOINT ... "taskId":null,"created":false`、`TASKS=0`。
  - 关联：本次只改了 service 与 library route，未改生产 adapter；修复点 `src/server/download/redownload.js` 在允许清单外且未申报扩范围。

## 7. WARNING 清单

- W-01：884 `generator.js:84` 与 `:193` 重复 `decodeProbe`；建议抽一处。
- W-02：945 `src/web/artist-panel/SourceManagerModal.vue:35-43,189-193` 恢复按钮仍直写 `active`，与施工单 §945 禁止不一致；施工单允许路径 `src/web/shell/SourceManagerModal.vue` 不存在。
- W-03：945 用例 `:36-42` 桩掉 `checkArchivedAccounts`，真实分类链仅由 `probe-verdict.test.js:89`／`runner-core.test.js:163-175` 间接覆盖。
- W-04：832 `http/routes.js:106-107` 的 `actuallyRenamed` 在 `applyNameOrder` 前计算，恒等于 `renames`，属冗余判定。
- W-05：832 `http/routes.js:86-101` 与 `identity/names.js:25-34` 重复推导改名集合；多画师批量改名中途失败时已搬目录不随 `priority.js:126` 的 DB 事务回滚，报告未说明补偿。
- W-06：945 节流双处（`http/routes.js:133` 全局 `lastAt` + `probe-runner.js:106` 逐账号 `lastCheckedAt`，组合根固定传 0）。
- W-07：报告行锚有漂移——833 写 `confirm.js:77/159`（实际 helpers `:28/:39-43`、gate `:104/:186`）；884 写 `generator.js:82/192`（实际 `:84/:193`）；907 写 `service.js:148/181`、`library/routes.js:95`（实际 `:147/:185`、`:96`）；832 写 `http/routes.js:6/107`（实际 `:8/:104`）。不影响行为判定，但降低证据可复核性。
- W-08：全量用例数 2272 与 2266+8=2274 差 2，报告未解释；建议主控核对是否含期间其他测试文件变更。
- W-09：`git status` 的 21 个存量 `M` 文件未在报告中与本轮 6 个改动区分；本轮 mtime 证据支持「非本轮」，但报告应显式说明。

closed=3/5 FAIL=2
