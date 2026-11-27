# B09 施工整改 r5a-2

B09_REMEDIATION_R5A2: DONE 1 / PARTIAL 0


## 动作 1 · 读文件清单（4 个，均 <20KB）
- repository.js 8623 B
- advance.js 3381 B
- wiring/misc-search.js 4486 B
- tests 526-batch-persist.test.js 16939 B

- 已读 repository.js：closeBatch 只删 verified 行并置 status=closed；openBatchForContinue 把 closed 拉回 open 且 closed_at=NULL；saveVerified/saveUndecided/resetForNewContent 均走 requireOpenBatch（仅看 status==='open'）→ 正是 N1 根因：拉回 open 后晚到写回被放行。

- 已读 advance.js：resumeBatch(batchId) → listImages → 逐个 save*；写回全依赖 repository 的 requireOpenBatch，advance 侧无独立批次态判定。

- 已读 wiring/misc-search.js：resumeBatch→openBatchForContinue；save* 直连 repository；close 先 requireOpenBatch 再 closeBatch。

- 根因定位：会话边界只由 batch.status 表示；close→continue 把 status 拉回 open 且清 closed_at，写回入口无法区分「关闭前发起」与「继续后发起」。
- 修法（无 schema 变更，4 文件额度内）：closed_at 改为单调「最后一次关闭标记」，continue 不清零；写回按 advance 发起时捕获的会话标记比对。

- 需读第 5 个文件：src/server/db.js（确认 migrate 幂等、withTransaction 并发语义，用于「真实 SQLite 跨对象重开」用例）。

- 需做一次最小范围检索（仅文件名，用于评估 save* 签名变更的影响面）：rg -l saveVerified src tests。

- 影响面：另有 3 个 unit 测试（526-continue-batch / 524-verified-evidence / 526-persist-undecided）。gate 只跑 526 集成，但不得让它们失绿；故保留 save* 现有可选签名（新增会话标记为可选字段，缺省＝不校验），使旧用例语义不变。

- 需读第 6 个文件（unit 用例，避免改 closedAt 语义时打红它）：tests/unit/misc-search/526-continue-batch.test.js。

- 需读第 7 个文件：src/server/db/migrations/020_misc_search.sql（确认可用列/CHECK，判断能否不新增迁移就存「关闭序号」）。

- 需读第 8 项：src/server/db/migrations 目录清单（只列文件名，判断是否已有可持久化「关闭世代」的通用表，避免改 schema）。


## 动作 2 · 写红态用例（追加到 526 集成）
- 序列：A.advance 在途（yande 阻塞）→ B.close → B.advance（＝用户点继续，同批推进一张）→ 释放 A 晚到 → 断言 A 被拒 batch_closed 且继续仍推进。
- 真实 SQLite 文件 + 两个 DatabaseSync 连接 + 两个 domain 对象，覆盖「跨对象重开」。

- 红态用例已追加（真实 SQLite 文件 misc.db + dbA/dbB 两连接 + domainA/domainB 两对象；A 在途晚到写 late-artist，B 继续写 live-artist，据此区分谁落地）。

- 首次追加后文件 20136 B > 20000，违反 20 KB 铁律；按功能边界改写（共享 gatedSource 工厂 + 精简断言），不压缩、不生成绕过。

- 改写完成，文件字节数：19777

- 红态证据：✖ 526 集成：关闭后在途晚到结果不得写回，且点继续仍能推进未决项 → AssertionError: Missing expected rejection（12 pass / 1 fail）。即晚到写回成功，N1 复现。

- 首次 apply_patch 因中文注释行上下文不匹配失败（文件为 UTF-8，控制台按 GBK 显示）；改为纯 ASCII 代码行锚点，不动注释。

- repository.js 已改：新增 batchRow（原样读行）／getBatch 仅开放态对外给 closedAt=null／openBatchForContinue 不再清零 closed_at 并返回 sessionGeneration／requireWritable 比对世代／closeBatch 世代单调递增。

- advance.js 已改：resumeBatch 后固定本次会话 {batchId, sessionGeneration}，所有 save*/reset 都带上；循环内不再重读批次态。

- 功能断言已通过；剩失败为清理钩子 EPERM（DB 文件在 miscDir 内、删除早于连接关闭）。改为 DB 放独立临时目录，先 close 再 rm。

- 绿态：
ode --test --test-timeout=60000 tests/integration/misc-search/526-batch-persist.test.js → tests 13 / pass 13 / fail 0。

- 相邻 unit 用例回归：3 文件 tests 16 / pass 16 / fail 0（closedAt=null 语义未被打红）。

- 
ode tools/verify-readers.mjs → 末行 PASS ZERO-READER keys=1212。
- 体积：>20000 B 全仓仅 2 个 .json 数据表（pinyin-table/tag-cn，非钩子管辖扩展名，存量）；代码扩展名 count=0。


## 结论

N1（F05 回退）已修：`close → 用户点继续 → 在途晚到` 序列下晚到写回被拒（`batch_closed`），同时继续仍能推进未决项（F04 保持闭合）。

## 红→绿

- 红：新增用例 `526 集成：关闭后在途晚到结果不得写回，且点继续仍能推进未决项（真实 SQLite 跨对象）`，实测 `AssertionError: Missing expected rejection`（12 pass / 1 fail）。
- 绿：同用例通过，全文件 `tests 13 / pass 13 / fail 0`。
- 真实 SQLite 跨对象：`misc.db` 落盘 + `dbA/dbB` 两个 `DatabaseSync` 连接 + `domainA/domainB` 两个 domain；A 的在途结果写 `late-artist`，B 继续后写 `live-artist`，断言库里只剩 `live`。

## 改法（4 文件额度内，无 schema 变更）

- `src/server/misc-search/repository.js`：新增 `batchRow`（原样读行）；`getBatch` 只在 closed 时对外给 `closedAt`；`openBatchForContinue` 不再清 `closed_at`，返回 `sessionGeneration`；新增 `requireWritable(batchId, sessionGeneration)` 比对世代；`closeBatch` 世代单调递增（`max(clock, prev+1)`），连续两次关闭不会撞同一世代。
- `src/server/misc-search/advance.js`：推进开始时固定 `{batchId, sessionGeneration}`，所有 `saveVerified/saveUndecided/resetForNewContent` 均带上。
- `src/server/wiring/misc-search.js`：无改动（`resumeBatch` 已透传 `openBatchForContinue` 返回值）。
- `tests/integration/misc-search/526-batch-persist.test.js`：新增 `hitSource(relPath, artist, {gate})` 共享源工厂 + 上述用例；DB 用独立临时目录，先关连接再删（避免 Windows EPERM）。

## 五项自证

1. 功能完整：N1 红态可复现、绿态同序列晚到被拒且继续可推进；证据见上「红→绿」。F04 未回退（`resumed.processed===1`、`rest.processed===1`）。
2. 模块化：依赖仍单向（advance → 注入函数，不碰 DB/HTTP）；无新增 `extends`；无新增模块级可变状态（会话标记为每次调用的局部值，不入全局）。
3. 禁止补丁套补丁：会话世代复用既有 `closed_at` 列，只有一处权威实现（`requireWritable`），无覆写/旁路/兼容层。
4. 禁止给不存在的东西加判定：`sessionGeneration` 缺省 `null` 只服务既有 unit 用例的直连调用，生产路径恒由 `advance` 提供；未加不可达分支。
5. 修改空间：单事实单表示（会话世代只有 `closed_at` 一处）；改动集中在 3 个函数边界，未扩散到 routes/view。

## gate

- `node --test --test-timeout=60000 tests/integration/misc-search/526-batch-persist.test.js` → 13 pass / 0 fail
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1212`
- 代码扩展名 >20000 B：`CODE_COUNT=0`（repository.js 9384 / advance.js 3440 / 用例 19912）
