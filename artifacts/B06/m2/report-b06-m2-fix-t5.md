# B06 M2 整改 T5 交付报告（R7 最终闭环）

依据 Codex 复审 r5 结论（`artifacts/B06/review/B06-m2-build-second-r5.md`，`PASS 3 / FAIL 1`），已完成最后 1 项阻断 **R7**（旧等待自动重试不得凭定时器触发时间抢占在途新用户点击）的彻底根治、仓内正式用例沉淀、全量门禁复跑与 17 行账目校准。未修改 `D:/tmp/b06-m2/domain-r5-intent.test.mjs`、`D:/tmp/b06-m2/domain-r4.test.mjs` 及任何 M1 探针，未执行 git 写操作。

## 1. r5 探针改前与改后实测对照

- **改前红态**（`TEMP/TMP/TMPDIR=D:\tmp\b06-m2`，`node --test --test-reporter=spec D:/tmp/b06-m2/domain-r5-intent.test.mjs`）：
  `AUTO_RETRY_OVERTAKES_CLICK click=4/180 http=200 reason=source_deferred waiting=null tasks=1 file=画师甲/2/yande.re 224.jpg angle=90 disk_rot=90`（0 PASS / 1 FAIL，exit 1）。
- **改后绿态**（同一命令，探针原件零改动）：
  `AUTO_RETRY_OVERTAKES_CLICK click=4/180 http=200 reason=undefined waiting=null tasks=1 file=画师甲/4/yande.re 224.jpg angle=180 disk_rot=180`
  `✔ a waiting timer must not change the tier and angle of a newer explicit click already being resolved`（**1 PASS / 0 FAIL**，exit 0）。
- **r4 探针回归核验**（`D:/tmp/b06-m2/domain-r4.test.mjs`）：
  - `WAITING_ROW_REUSE old_revision=1 new_revision=2 accepted_tier=4 accepted_angle=180 row_after={"workId":223,"pageKey":"p0","tier":4,"angle":180} tasks=0`
  - `OLDER_CLICK newer_click=4/180 final_file=画师甲/4/yande.re 224.jpg angle=180`
  - `CLEANUP_POSITIVE status=failed retry_timers=1 unhandled=0`（PASS）

## 2. R7 根治落点

1. **分流显式点击与后台自动重试**（`src/server/download/service.js`、`src/server/download/domain.js`）：
   - `service.js` 保留 `requestCard` 作为 HTTP/库重下唯一显式点击入口，另提供内部入口 `retryDeferred` 由 `domain.js`（及对应单测/集成夹具）专门装配给 `createDeferredRequests({ ..., request: service.retryDeferred })`；HTTP 路由（`download/routes.js`、`library/routes.js`）与 `domain` 返回面不暴露 `retryDeferred`。
   - `latestIntent` 仅在显式点击 `requestCard` 进入同步入口时递增，`activeClicks` 统计当前在途显式点击数；`retryDeferred` 绝不递增 `latestIntent`。
   - `retryDeferred` 在解析前及 `await resolveCardUnit` 返回后均校验 `(activeClicks.get(key) ?? 0) === 0 && (latestIntent.get(key) ?? 0) === startIntent`：一旦该卡已有在途显式点击或新意图序号，立即以 `retry_superseded` 让位，绝不建单、绝不覆盖或删除等待行；新点击独立完成并返回其真实结果（入队/本地已有/暂缓等）。
2. **等待调度重挂守卫**（`src/server/download/deferred-request.js`）：
   - 当 `retryDeferred` 因显式点击在途让位（`reason === 'retry_superseded'`）且 `repo.getDeferredRevision(row) === snapRev` 时重新 `arm(row)`，确保若新点击遇到 503 临时故障退出，既有合法等待行仍能继续自动重试；新点击一旦建单/释放/更新等待行，`revision` 与 `active` 状态保证旧定时器不再越权。
3. **边界与仓内正式用例**（`tests/unit/download/708-download-boundaries.test.js`、`tests/unit/download/r1-r7-fixes.test.js`）：
   - `708-download-boundaries.test.js` 校验 `service` 仅导出 `['requestCard', 'retryDeferred']`、生产代码均消费且 `routes.js` 不暴露 `retryDeferred`。
   - `r1-r7-fixes.test.js` 新增用例 `R7 后台等待自动重试不得凭定时器触发时间抢占在途的新用户点击` 沉淀该场景。

## 3. 全量门禁实跑结果

- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot`（带 `rg.exe` 于 `PATH`）退出码 `0`（`1743` pass，0 fail）。
- **前端构建**：`npm.cmd run build` 退出码 `0`（`✓ 678 modules transformed`，`✓ built in 28.93s`）。
- **单文件体积上限（≤ 20000 B）**：`CODE_COUNT=0`。
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m2/contract-snapshot.json --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739`
  → `SNAPSHOT modules=316 seq=83/17 missing=0 state=5 out=artifacts/B06/m2/contract-snapshot.json`。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1363`
- **账目核对**：`artifacts/B06/fill.json` 与 `artifacts/B06/m2/rows-b06-m2.csv` → `ROWS=17 FIELD_DIFF=0 LOC_BAD=0`（已更新 `service.js:239` 锚点）。
- **候选指纹与基线对账**（相对 `D:/tmp/b06-m2/baseline.json` 848 项）：
  - `node D:/tmp/b05-fp.cjs` → `FILE=874 BYTES=61266 SHA=52523dce44ac98cca369368688dd96b7e4d54251ee686a00e03b97e7b72165cb`
  - `src/` + `tests/`：**新增 29、修改 54、删除 1**（`src/server/download/admission.js`）；计入 `artifacts/B06/fill.json`（修改）与 M2 CSV/快照（新增 2）合计 **新增 31、修改 55、删除 1**（与 T4 名单完全一致，未增减文件路径）。

## 4. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：`requestCard`（对外显式点击）与 `retryDeferred`（内部等待重试）共享单一 `runAdmission` 核心并严格区分入口与消费边界，`routes.js` 不接触内部重试接口；`CODE_COUNT=0`，无新增 `extends`，依赖单向，未新增未登记模块级可变状态。
- **第 3 项（禁止补丁套补丁）**：撤销「重试也进 `requestCard` 混发意图号」的错误复用，在单一 `service.js` 状态机中由 `latestIntent` + `activeClicks` 统一判定让位与提交权威，不在外部加补丁或旁路。
- **第 4 项（禁止给不存在的东西加判定、校验）**：`retryDeferred` 仅供 `domain.js` 装配给 `deferred-request.js`，经 `708-download-boundaries.test.js` 与 `verify-readers.mjs` 验证零无主公开面。
- **第 5 项（良好修改空间）**：准入与调度通过 `retry_superseded` 契约解耦，显式点击规则、重试策略与仓储版本演进彼此独立修改。

B06_M2_FIX_T5: DONE 1 / PARTIAL 0
