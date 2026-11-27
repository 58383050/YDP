# B09 r7a 事实表：再查判定与可继续判定

_只陈述事实，不含改法建议。所有值来自 `D:/tmp/b09fix7a/probe.mjs` 实跑，原始输出见 §3。_

## 0. 白名单核对（事实）

- `tests/integration/misc-search/526-can-continue.test.js`：**不存在**；同 seq 文件在 `tests/unit/misc-search/526-can-continue.test.js`。
- `tests/integration/misc-search/526-can-continue-closeout.test.js`：存在（3875 B）。
- `artifacts/B09/review/B09-build-first-r8.md`：存在（18251 B），已读 §2.2 与 §5。

## 1. 判定入口清单

| 入口 | 文件:行 | 它回答的问题 |
|---|---|---|
| `needsQuery(image)` | `src/server/misc-search/advance-plan.js:14-17` | 按**状态/失败原因**这一行算不算「还有查询活」；不读指纹 |
| `planQuery({image,currentSha256})` | `src/server/misc-search/advance-plan.js:26-31` | `advance` 现在对这张图要不要发查询：`missing`／`query(reset)`／`skip`；含指纹漂移分支 `:28` |
| `progressOf(batchId)` | `src/server/misc-search/repository.js:106-114` | 同时输出 `counts`、`canContinue = rows.some(needsQuery)`、`canRestore = batchNeedsRestore(rows)` |
| `decisionRows(batchId)` | `src/server/misc-search/repository.js:117-122` | 只取 `status, failureReason` 两列；不取 `content_sha256` |
| `hasAwaitingWork(batchId)` | `src/server/misc-search/repository.js:124-126` | 同根 open 批次能否复用（`createBatch` `:49` 调用） |
| `needsRestore`／`batchNeedsRestore` | `src/server/misc-search/restore-plan.js:10-18` | 下次打开是否恢复该批次（与再查无关） |
| `listBatches()` | `src/server/misc-search/repository.js:89-98` | 批次发现列表，逐批展开 `progressOf` |
| `read({batchId})` | `src/server/wiring/misc-search.js:62-73` | 读面：`progressOf` ＋ `view.viewOf` |
| `view.viewOf` | `src/server/misc-search/view.js:45-63` | 四区事实；**不含** `canContinue`／`canRestore` |
| 路由 `GET /api/misc-search/batches` | `src/server/misc-search/routes.js:6-11` | 原样转交 `miscSearch.list()` |
| 路由 `GET /api/misc-search/batches/:id` | `src/server/misc-search/routes.js:25-29` | 原样转交 `miscSearch.read()` |
| 路由 `POST /api/misc-search/batches/:id/advance` | `src/server/misc-search/routes.js:17-24` | 原样转交 `miscSearch.advance()`；不读 `canContinue` |
| 页面恢复选择 | `src/web/misc-search/page-restore.js:4-7` | 按 `canRestore === true` 选批次 |
| 页面「继续反查」按钮 | `src/web/misc-search/MiscSearchPage.vue:21` | `:disabled="busy \|\| data === null \|\| !data.canContinue"` |
| `advance` 实际推进 | `src/server/misc-search/advance.js:29-34` | 逐图 `hashOf` → `planQuery` → `skip` 即 `continue` |

## 2. 场景 × 判定对照表

| 触发场景 | 判定代码 | 它回答的问题 | 该场景下的判定值 | 另一处判定 | 是否一致 |
|---|---|---|---|---|---|
| ④ 普通 `pending`（未处理） | `needsQuery` `advance-plan.js:14-17` | 状态上还有没有查询活 | `canContinue=true`、`canRestore=true` | `planQuery` → `{"action":"query","reset":false}`；`advance` 实跑 `processed=1` | 一致 |
| ① 图内容被换（指纹漂移，行仍 `no_match`） | `needsQuery` `advance-plan.js:14-17` | 状态上还有没有查询活 | `canContinue=false`、`canRestore=true` | `planQuery` `advance-plan.js:28` → `{"action":"query","reset":true}`；`advance` 实跑 `processed=1`、`verified:1` | **不一致** |
| ② `failed(file_missing)` 文件回来 | `needsQuery` `advance-plan.js:14-17`（`file_missing` → false） | 状态上还有没有查询活 | `canContinue=false`、`canRestore=false`（`restore-plan.js:13` 同样排除） | `planQuery` → `{"action":"query","reset":false}`；`advance` 实跑 `processed=1`、`verified:1` | **不一致** |
| ③ 批次重开（`closed`，仍有 `pending`） | `needsQuery` `advance-plan.js:14-17` | 状态上还有没有查询活 | `canContinue=true`、`canRestore=true`；`status=closed` | `planQuery` → `{"action":"query","reset":false}`；`advance` 实跑 `processed=1`（先 `openBatchForContinue` 置回 open） | 一致 |
| ①后续 重判完成后的同批次 | `progressOf` `repository.js:106-114`（重算） | 批次现在还有没有活／要不要恢复 | `canContinue=false`、`canRestore=false`、`counts={pending:0,verified:1,...}` | `page-restore.js:6` 按 `canRestore` 选批次 → 不再恢复；而 `advance` 刚处理过 1 张 | **不一致** |
| ①附带 同根 `createBatch` 复用 | `hasAwaitingWork` `repository.js:124-126` | 同根 open 批次能否复用 | 漂移行为 `no_match` → `reused=false`（新建 `batchId:2`） | `planQuery` 对旧行 → `{"action":"query","reset":true}`，旧批次实际还有活 | **不一致** |
| ① 结果视图面 | `view.viewOf` `view.js:45-63` | 四区事实 | 无 `canContinue`／`canRestore` 字段；漂移行仍在 `unknown`（旧 `no_match`） | `progressOf` 同次给 `canContinue=false`；`advance` 可重判该行 | 视图不判可继续；视图**不反映内容已变** |
| ① HTTP 读面 vs 推进面 | `routes.js:6-11`、`:25-29` 转交 `list()`／`read()` | 把服务端判定原样外送 | `GET /batches` → `canContinue=false, canRestore=true` | `POST /batches/:id/advance`（`routes.js:17-24`）不拦 `canContinue`，仍 `processed=1` | **不一致** |
| ① 页面「继续反查」按钮 | `MiscSearchPage.vue:21` | 用 `data.canContinue` 决定可否点击 | `disabled=true` | `advance.js:29-34` 对同一批次仍处理 1 张 | **不一致**（即 r8 §2.2(b) 反例） |
| ② 页面恢复选择 | `page-restore.js:6` | 按 `canRestore` 选批次 | `canRestore=false` → 不进入恢复目标 | `planQuery` 对该行 `{"action":"query","reset":false}`；`advance` 可处理 | **不一致** |

## 3. 探针原始输出

`node D:/tmp/b09fix7a/probe.mjs`（stdout 原样）：

```text
--- 场景4 pending ---
list {"canContinue":true,"canRestore":true}
planQuery {"action":"query","reset":false}
--- 场景1 内容漂移 ---
close {"batchId":1,"removed":0,"remaining":1,"batchKept":true}
list {"canContinue":false,"canRestore":true}
planQuery {"action":"query","reset":true}
advance {"batchId":1,"processed":1,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
after {"canContinue":false,"canRestore":false,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
--- 场景2 file_missing 后文件回来 ---
gone {"counts":{"pending":0,"verified":0,"no_match":0,"conflict":0,"failed":1},"failureReason":"file_missing"}
list {"canContinue":false,"canRestore":false}
planQuery {"action":"query","reset":false}
advance {"batchId":1,"processed":1,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
after {"canContinue":false,"canRestore":false,"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0}}
--- 场景3 批次重开 ---
close {"batchId":1,"removed":0,"remaining":2,"batchKept":true}
list {"status":"closed","canContinue":true,"canRestore":true}
planQuery {"action":"query","reset":false}
advance {"batchId":1,"processed":1,"counts":{"pending":0,"verified":0,"no_match":2,"conflict":0,"failed":0}}
--- 场景1附带 同根复用 ---
before {"status":"open","counts":{"pending":0,"verified":0,"no_match":1,"conflict":0,"failed":0},"canContinue":false}
createBatch {"batchId":2,"root":"D:\\tmp\\b09fix7a\\work\\reuse","total":1,"reused":false}
planQuery(old row) {"action":"query","reset":true}
```

## 4. 事实归纳（不含改法）

- 「要不要再问」现有两处实现：`needsQuery`（只看 `status`＋`failureReason`，`advance-plan.js:14-17`）与 `planQuery`（另含指纹漂移分支，`advance-plan.js:26-31`）。
- `canContinue` 只由 `needsQuery` 派生（`repository.js:111`），`advance` 只由 `planQuery` 决定（`advance.js:33`）。
- 场景①②中二者结论不同，且两种不一致都可达：①漂移行 ②文件回来的 `file_missing` 行。
- 场景①②的 `canRestore` 亦为 false（②）或重判后转 false（①），页面恢复与推进结果不同步。
- 场景③④中二者一致。
