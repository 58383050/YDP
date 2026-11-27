# B06 M1 整改 r1-C（规则 588 重下端点真实触发）

## §缺陷核对

对原件规则 588（`ledger/rules.jsonl` 逐字）：缺失状态下点击下载直接发起重下、无二次确认、既有下载历史保留；「执行器状态更新」归 B06。

- 旧实现 `src/server/library/routes.js:54-62`：校验 `relPath` 存在且 `present===0` 后直接 `return { triggered: true, pending: true, noConfirmation: true, relPath }`，全程无下载域调用，`download_task` 无新行。
- `tests/integration/library/routes.test.js` 原断言只覆盖这三个固定字段，绿灯不构成「已触发」证据。
- 红：把新实现回退成固定回执后复跑新增用例 → `✖ 588 缺失文件重下真实落任务行`、`✖ 588 同一缺失文件重复请求沿用既有任务`，`pass 1 / fail 2`；恢复后 `pass 3 / fail 0`。

## §终态证据

命令 `node $env:TEMP/b06-c-evidence.mjs`（真实库服务 + 真实下载域 + 真实 HTTP 路由，只把网络取件换成内存字节）：

```text
BEFORE download_task rows = 0
POST -> 200 {"triggered":true,"pending":true,"noConfirmation":true,"relPath":"画师甲/144510338 p0 画师甲.jpg","taskId":1,"created":true}
AFTER download_task rows = 1 id=1 status=pending target=画师甲/144510338 p0 画师甲.jpg
```

- 状态取自 `download_task`：调用前 0 行，调用后 1 行且 `id` 与回执 `taskId` 相同——回执不再是常量，`pending` 由 `task.status` 计算（`src/server/library/routes.js:61-70`）。
- 转接实现：`src/server/download/redownload.js`（按瀑布流卡片 `relPath` 命中作品，走同一条 `requestCard` 准入，不另建任务入口）；装配在 `src/server/download/domain.js`。
- 用例 `tests/integration/download/588-redownload-triggers.test.js` 三条：真落任务行且 `taskId` 即该行 `id`／重复请求沿用既有任务（`created:false`，表仍 1 行）／非缺失文件仍 400 `file_not_missing` 且 0 任务。
- 既有义务未退化：`tests/integration/library/routes.test.js` 的 588 用例仍断言 `triggered:true`、`noConfirmation:true`、`pending:true`、`owned=1`、`id` 不变、非缺失 404；新增断言证明执行器被真实调用一次（`redownloadCalls[0] === { artistId, relPath }`）与 `taskId` 来自真实任务行。

## §跨批改动

- `src/server/library/routes.js`：仅 `POST /api/library/redownload` handler 改为 `await download.redownload(...)` 并按真实任务行回执；`createLibraryServices` 返回值新增 `download` 透出（原本只传给 removal）。该义务的触发面是库域端点，下载域不得自建库路由，故不能只落 `src/server/download/**`。
- `tests/integration/library/_fixture.js`：`libraryFixture(t, { schedule, download })` 增加可选 `download` 注入（默认 `undefined`，其余用例行为不变）。
- `tests/integration/library/routes.test.js`：仅 588 用例夹具注入执行器并追加断言；原有三条断言一字未删、未弱化。
- 对 B03 已收口测试的影响：`tests/integration/library/*` 全 6 条仍 PASS；未注入 `download` 的用例不会走到该端点。

## §五项表态

1. 功能完整：588 的「真触发」由状态证据（`download_task` 0→1 行）与 3 条新用例证明；其余既有义务由原用例继续覆盖。
2. 模块化：转接器 `redownload.js` 只做「库域 relPath → 卡片请求」一件事，移走它则只剩重下触发失效；库域仍不 import 下载域内部，经注入面调用；无 `extends`、无新增模块级可变状态。
3. 禁止补丁套补丁：命中作品仍只经 `waterfall/repository.cardsOf` 一处匹配，准入仍只有 `requestCard` 一条；未加兼容分支。
4. 禁止加不存在的判定：`download.redownload` 由真实路由调用；未注入时端点如实 404，不放无调用方公开面。
5. 修改空间：重下语义只在 `redownload.js` 与 handler 两处，回执字段由任务行派生，不再有第二份常量。

## §冲突

无。`pending` 语义可同时满足原断言与真实状态（真实入队即 `status='pending'`），无需取舍。

## §gate

| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向 | `node --test --test-timeout=60000 "tests/unit/download/*.test.js" "tests/integration/download/*.test.js" "tests/integration/library/*.test.js"` | tests 125 / pass 125 / fail 0 |
| 全量 | `node --test --test-timeout=60000` | tests 1568 / pass 1567 / fail 0 / skipped 1 |
| 体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | 2 件，均为非代码数据表（`pinyin-table.json` 266981 B、`tag-cn.json` 388749 B）；代码后缀 0 件 |
| 校验器 | `verify-batch-plan` | `PASS V1–V7` |
| 校验器 | `verify-schedule` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 | `verify-batch-table B06` | `PASS BATCH-TABLE B06` |
| 校验器 | `verify-readers` | `PASS ZERO-READER keys=1306` |
| 归属快照 | `node tools/export-contract.mjs --out artifacts/B06/m1/contract-fix-c.json` | `SNAPSHOT modules=283 seq=71/30 missing=2 state=1` |

B06_M1_FIX_C: DONE 1 / PARTIAL 0
