# B06 M4 施工交付报告

## 1. 交付范围与实现摘要

本批（B06 M4）交付「补回与待确认」16 条 seq（`795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809, 1035`），共 **15 条 `已实现`、1 条 `待依赖`（seq 795 `depends: ["@B07"]`）**：

1. **待确认持久化与状态分流（seq 798—803）**：
   - 迁移 `030_download_task_request_identity.sql`（261 B）为 `download_task` 增加 `page_key`、`tier` 原始请求字段；`031_restore_pending.sql`（1,055 B）建 `restore_pending` 持久表。
   - `src/server/download/size-admission.js`（3,062 B）区分 `UNDECODABLE`（`download_not_image` / `download_integrity_rejected`）与 `720` 尺寸不符；`src/server/download/unreadable.js`（1,007 B）统一分流口径：嗅探非图像或声明长度已收齐的解码失败标记 `err.unreadable` 保留临时字节交执行循环处理，不可证明完整的截断按 `1066` 丢弃临时文件并继续重试。
   - `src/server/download/runner.js`（3,274 B）与 `repository.js`（9,309 B）将已移交待确认的任务置终态 `aborted`（不再重试、不计成功、不改 `owned`），同批其余正常任务不中断。
   - `src/server/restore/pending.js`（5,389 B）为 `restore_pending` 与待确认临时目录唯一写者：提供 `intake`、`list`、`confirm`（经 `download/writer.js#placeFile` 按命名规则与 `.rot` 边车原子移入正式库 + `upsertFile`）、`discard`（仅删临时错误图）、`retry`（从持久行重建原始 `workId/pageKey/tier/angle` 请求入队）与 `discardForArtist`。
2. **无本地文件补回清单与显式手动补回（seq 795, 796, 797, 804, 809, 1035）**：
   - `src/server/restore/missing.js`（1,015 B）只按卡片 `downloadState !== 'downloaded'` 与 `owned !== null`（`recorded`）出料，不判定缺失原因（无 `missingKind`）、不触发下载。
   - `src/server/restore/service.js`（2,066 B）按复合身份 `(workId, pageKey)` 逐条校验必须命中当次清单（否则整批 400 `unknown_restore_item`），逐条推导历史档位子目录与 `.rot` 边车角度后进入既有下载队列。
   - `src/server/restore/routes.js`（1,519 B）暴露 6 个端点并通过 `src/server/wiring/restore-domain.js`（1,297 B）、`src/server/wiring/download-domain.js`（1,377 B）与 `src/server/http/routes.js`（7,793 B）装配，`src/server/main.js` 保持 **19,977 B**（≤20,000 B）。
   - seq 795 交付无本地文件读取面与完整用例，其“管理记录恢复/导入触发”段归属 `@B07`，按 `ledger/BATCH_PLAN.md` §6.1 标为 `待依赖`（`depends: ["@B07"]`）。
3. **前端补回面板与跨筛选勾选纯函数（seq 796, 803—809）**：
   - `src/web/restore/restore-model.js`（1,882 B）纯函数实现默认全不勾选（805）、全选仅当前可见（806）、切换筛选保留已选与单一集合派生跨筛选计数（807）、取消可见已选与清空（808）、复合身份请求体构造（809）。
   - `src/web/restore/restore-api.js`（1,277 B）封装 `/api/restore/*` 请求（全部采用 `/api/…` 同源相对路径字面量）；`src/web/shell/store.js`（16,469 B）增 `restoreUi` 会话态（`open` + `selected`）。
   - `src/web/restore/RestorePanel.vue`（9,612 B）复用模态外壳与令牌样式，挂载于 `src/web/App.vue`（5,109 B）模态宿主，入口位于 `src/web/waterfall/ViewFilterControl.vue`（2,390 B）的「补回」按钮；「下载已勾选」直接提交无二次确认，待确认区提供确认保存 / 删除临时图 / 重试此图。

## 2. 16 seq 逐条对照表（与 `artifacts/B06/fill.json`、`artifacts/B06/m4/rows-b06-m4.csv` 同源，`FIELD_DIFF=0 / LOC_BAD=0`）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 | 依赖 |
|---:|---|---|---|---|---|
| 795 | GM-263 | `src/server/restore/missing.js:5; src/server/restore/routes.js:16` | `tests/integration/restore/795-missing-list.test.js` | 待依赖 | `@B07` |
| 796 | GM-264 | `src/server/restore/missing.js:5; src/server/restore/routes.js:16; src/web/waterfall/ViewFilterControl.vue:25; src/web/App.vue:40; src/web/restore/RestorePanel.vue:9` | `tests/integration/restore/796-manual-restore-no-auto-download.test.js; tests/unit/restore/804-restore-panel-display.test.js` | 已实现 | |
| 797 | GM-265 | `src/server/restore/service.js:15; src/server/download/runner.js:80` | `tests/integration/restore/797-restore-queue-retry.test.js` | 已实现 | |
| 798 | GM-266 | `src/server/restore/pending.js:57; src/server/restore/pending.js:94; src/server/download/size-admission.js:26; src/server/download/unreadable.js:9; src/server/download/writer.js:99` | `tests/integration/restore/798-pending-confirm.test.js` | 已实现 | |
| 799 | GM-267 | `src/server/restore/pending.js:57; src/server/restore/routes.js:18; src/server/download/runner.js:44` | `tests/integration/restore/799-pending-nonblocking.test.js` | 已实现 | |
| 800 | GM-268 | `src/server/db/migrations/030_download_task_request_identity.sql:2; src/server/db/migrations/031_restore_pending.sql:5; src/server/restore/pending.js:51` | `tests/integration/restore/800-pending-persist-restart.test.js` | 已实现 | |
| 801 | GM-269 | `src/server/download/runner.js:44; src/server/download/repository.js:181; src/server/download/unreadable.js:9` | `tests/integration/restore/801-pending-terminal-no-retry.test.js` | 已实现 | |
| 802 | GM-270 | `src/server/restore/pending.js:118; src/server/restore/pending.js:138; src/server/restore/routes.js:22` | `tests/integration/restore/802-pending-discard.test.js` | 已实现 | |
| 803 | GM-271 | `src/server/restore/pending.js:125; src/server/restore/routes.js:28; src/web/restore/RestorePanel.vue:50` | `tests/integration/restore/803-pending-single-retry.test.js` | 已实现 | |
| 804 | GM-273 | `src/web/restore/RestorePanel.vue:31; src/web/restore/restore-api.js:20; src/server/restore/missing.js:12` | `tests/unit/restore/804-restore-panel-display.test.js` | 已实现 | |
| 805 | GM-274 | `src/web/shell/store.js:115; src/web/restore/restore-model.js:28` | `tests/unit/restore/805-restore-default-unselected.test.js` | 已实现 | |
| 806 | GM-275 | `src/web/restore/restore-model.js:13; src/web/restore/restore-model.js:17; src/web/restore/RestorePanel.vue:24` | `tests/unit/restore/806-restore-select-visible-only.test.js` | 已实现 | |
| 807 | GM-276 | `src/web/restore/restore-model.js:39; src/web/restore/RestorePanel.vue:107` | `tests/unit/restore/807-restore-keep-selection-cross-filter.test.js` | 已实现 | |
| 808 | GM-277 | `src/web/restore/restore-model.js:23; src/web/restore/RestorePanel.vue:25; src/web/restore/RestorePanel.vue:169` | `tests/unit/restore/808-restore-deselect-visible-and-clear.test.js` | 已实现 | |
| 809 | GM-278 | `src/server/restore/service.js:17; src/server/restore/routes.js:17; src/web/restore/restore-model.js:45; src/web/restore/RestorePanel.vue:172` | `tests/integration/restore/809-restore-composite-download.test.js; tests/unit/restore/804-restore-panel-display.test.js` | 已实现 | |
| 1035 | G07 | `src/server/restore/missing.js:5; src/server/restore/routes.js:16` | `tests/integration/restore/1035-missing-no-reason-judgement.test.js` | 已实现 | |

## 3. 相对 `D:/tmp/b06-m4/baseline.json`（898 项）的精确变化清单

比对结果：`BASE=898 CUR=926 added=28 modified=19 removed=0`。

### 新增（28）
- **源码与迁移（11）**：
  - `src/server/db/migrations/030_download_task_request_identity.sql`（261 B）
  - `src/server/db/migrations/031_restore_pending.sql`（1,055 B）
  - `src/server/download/unreadable.js`（1,007 B）
  - `src/server/restore/missing.js`（1,015 B）
  - `src/server/restore/pending.js`（5,389 B）
  - `src/server/restore/routes.js`（1,519 B）
  - `src/server/restore/service.js`（2,066 B）
  - `src/server/wiring/restore-domain.js`（1,297 B）
  - `src/web/restore/RestorePanel.vue`（9,612 B）
  - `src/web/restore/restore-api.js`（1,277 B）
  - `src/web/restore/restore-model.js`（1,882 B）
- **测试（17）**：
  - `tests/integration/restore/_fixture.js`
  - `tests/integration/restore/795-missing-list.test.js`
  - `tests/integration/restore/796-manual-restore-no-auto-download.test.js`
  - `tests/integration/restore/797-restore-queue-retry.test.js`
  - `tests/integration/restore/798-pending-confirm.test.js`
  - `tests/integration/restore/799-pending-nonblocking.test.js`
  - `tests/integration/restore/800-pending-persist-restart.test.js`
  - `tests/integration/restore/801-pending-terminal-no-retry.test.js`
  - `tests/integration/restore/802-pending-discard.test.js`
  - `tests/integration/restore/803-pending-single-retry.test.js`
  - `tests/integration/restore/809-restore-composite-download.test.js`
  - `tests/integration/restore/1035-missing-no-reason-judgement.test.js`
  - `tests/unit/restore/804-restore-panel-display.test.js`
  - `tests/unit/restore/805-restore-default-unselected.test.js`
  - `tests/unit/restore/806-restore-select-visible-only.test.js`
  - `tests/unit/restore/807-restore-keep-selection-cross-filter.test.js`
  - `tests/unit/restore/808-restore-deselect-visible-and-clear.test.js`

### 修改（19）
- **服务端（11）**：`src/server/download/domain.js`（4,683 B）、`repository.js`（9,309 B）、`runner.js`（3,274 B）、`service.js`（11,481 B）、`size-admission.js`（3,062 B）、`transfer.js`（2,810 B）、`worker.js`（2,056 B）、`writer.js`（5,867 B）、`src/server/http/routes.js`（7,793 B）、`src/server/main.js`（19,977 B）、`src/server/wiring/download-domain.js`（1,377 B）。
- **前端（3）**：`src/web/App.vue`（5,109 B）、`src/web/shell/store.js`（16,469 B）、`src/web/waterfall/ViewFilterControl.vue`（2,390 B）。
- **账目与守卫测试（5）**：`artifacts/B06/fill.json`、`tests/integration/download/1066-pixiv-unknown-size.test.js`、`tests/integration/download/1066-response-bound-version-race.test.js`、`tests/integration/server/db.test.js`、`tests/unit/platform/m7-negatives.test.js`。

### 删除（0）
- 无。

## 4. 全量门禁实跑结果（全部在最终落盘后执行）

- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1686 passed, 0 failed`；另 `tests/integration/restore/*.test.js` 与 `tests/unit/restore/*.test.js` 单独 spec 实跑 `21/21 pass, 0 fail, 0 skipped`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-C3ods9b_.css` / `index-BKZ9J6K8.css 780.15 kB`、`assets/index-CC5yHxlA.js 455.71 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1432`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m4/contract-snapshot.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` → `SNAPSHOT modules=333 seq=112/16 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（`src/` 与 `tests/` 下全部代码文件 ≤20,000 B；`src/server/main.js` = `19,977 B`）。
- **两账一致校验**：`TOTAL_FILL_KEYS=74 M4_ROWS=16 FIELD_DIFF=0 LOC_BAD=0`。
- **最新指纹**：`node D:/tmp/b05-fp.cjs` → `FILE=925 BYTES=65120 SHA=41ee4ce9f9b407be092ade2f4c7972cb04f9ecab5b4d4ee9403f5f4683ce3dd8`。

## 5. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：
  - **依赖接口不依赖实现**：下载域只通过注入的 `onUnreadable`（`pending.intake`）与 `pending.discardForArtist` 与补回域交互；补回域经 `wiring/restore-domain.js` 注入 `requestCard` / `freeNameFor` / `cardsOf` / `readRotationAngle`，两边互不 `import` 内部实现；服务端装配下沉 `wiring/restore-domain.js` 与 `http/routes.js`，`main.js` 未扩张。
  - **单一职责**：`missing.js` 只产出无本地文件清单、`service.js` 只做复合身份校验与入队编排、`pending.js` 只管理 `restore_pending` 与临时字节生命周期、`routes.js` 只做 HTTP 参数与响应边界、`unreadable.js` 只做不可读错误交接口径、`restore-model.js` 只承担勾选集合纯函数、`restore-api.js` 只封装 `/api/restore/*` 请求、`RestorePanel.vue` 只承担面板视图。
  - **组合优先于继承**：零新增 `extends`，全部使用工厂函数注入与 Vue 组件组合。
  - **状态纪律**：零新增未登记模块级可变状态（`export-contract.mjs` `state=6` 均既有已登记持有者）；`restoreUi` 落既有豁免 `src/web/shell/store.js`，已选集合只存一处，计数由 `restore-model.js#summaryOf` 派生；待确认持久化状态唯一写者为 `restore/pending.js`（落 `031_restore_pending` 表）。
  - **单文件上限 20 KB**：`CODE_COUNT=0`，新增文件最大为 `RestorePanel.vue`（9,612 B），`main.js` 仅增传 `dataDir`（19,977 B）。
- **第 3 项（禁止补丁套补丁）**：
  - 正式库落盘与 `.rot` 边车原子提交共用 `download/writer.js#placeAt` 唯一提交边界（`writeOriginal` 与 `placeFile` 共用），未复制写盘逻辑；无本地文件判定复用 `waterfall/repository.js` 卡片 `downloadState`；补回下载经 `service.requestCard` 走既有唯一下载队列；嗅探非图像与解码失败复核复用 `download/size-admission.js` 单点，未另起第二套图像校验。
- **第 4 项（禁止给不存在的东西加判定、校验）**：
  - 无 `missingKind` 等恒空或无消费者字段；`verify-readers.mjs` 全仓 `PASS ZERO-READER keys=1432`；客户端 `retryPending` 不回传业务字段（服务端直接读持久表）；`RestorePanel` 不渲染无来源确认弹窗；`pending.js` 仅在确认/删除/重试路径按存在性抛 404，无不可达回退分支。
- **第 5 项（必须留下良好的修改空间）**：
  - B07 接入“管理记录恢复/导入后标出无本地文件项”时只需向既有 `local_file` 写记录，`missing.js` 即自动体现；待确认处理（确认/删除/重试）集中于 `pending.js`，后续扩展不影响下载执行器；勾选逻辑与后端请求解耦在 `restore-model.js` 与 `restore-api.js`。

B06_M4_BUILD: DONE 16 / PARTIAL 0
