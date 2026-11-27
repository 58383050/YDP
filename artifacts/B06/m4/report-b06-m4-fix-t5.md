# B06 M4 整改 T5 交付报告

## 1. 根因闭合（1 项）

### F-02 · `DEFERRED_CROSS_WORK_REUSE`（seq 799 / GM-267）
- **原缺陷**：`source_deferred` 成员在来源恢复后经 `retryDeferred` 正式受理命中 `task_exists`（跨作品等键复用另一运行中任务）时，`download/service.js` 在 `deferred.release(...)` 触发 `pending.onTaskSettled()` 之前未将产出的 `result.task.id` 回写 `restore_batch_member.task_id`，导致 `isMemberInFlight` 仅按 `(work_id, page_key)` 查不到被复用的跨作品任务，进而提前清空成员并暴露待确认项。
- **T5 改法**：
  1. [src/server/restore/pending.js](file:///d:/program%20files/tools/codeg-YDP/src/server/restore/pending.js#L149-L156)：新增 `bindMemberTask({ workId, pageKey, taskId })`，执行 `UPDATE restore_batch_member SET task_id = ? WHERE work_id = ? AND page_key = ? AND task_id IS NULL`。
  2. [src/server/wiring/download-domain.js](file:///d:/program%20files/tools/codeg-YDP/src/server/wiring/download-domain.js#L45) → [src/server/download/domain.js](file:///d:/program%20files/tools/codeg-YDP/src/server/download/domain.js#L30-L74) → [src/server/download/service.js](file:///d:/program%20files/tools/codeg-YDP/src/server/download/service.js#L53-L231)：通过组合根内部闭包注入 `onDeferredAdmitted`（不向 `domain` / `createDownloadWiring` 外层返回面暴露死接口）；在 `runAdmission`（涵盖 `retryDeferred` 与 `requestCard`）拿到 `result.task?.id != null` 后、调用 `deferred.release(...)` 之前先执行 `onDeferredAdmitted({ workId: card.workId, pageKey: card.pageKey ?? null, taskId: result.task.id })`。
  3. [tests/integration/restore/_fixture.js](file:///d:/program%20files/tools/codeg-YDP/tests/integration/restore/_fixture.js#L66) 同步注入 `onDeferredAdmitted: (member) => restore?.pending.bindMemberTask(member)`；并将 799 跨作品复用与重叠批次用例拆分沉淀至 [tests/integration/restore/799-cross-work-reuse.test.js](file:///d:/program%20files/tools/codeg-YDP/tests/integration/restore/799-cross-work-reuse.test.js#L101-L220)，覆盖 `DEFERRED_CROSS_WORK_REUSE`（`retryDeferred` 命中 `task_exists` 后 `restore_batch_member.task_id` 立即绑定为 `9813` 任务 ID、待确认清单保持 `[]`、`published=0`，待 `9813` 完成后集中暴露 `[9811]` 且 `published=1`）以及 `createDownloadWiring` 组合根闭环实测。

## 2. 探针复跑说明（禁改探针原件）
- 原样运行 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r5-probe.mjs` 实测 `3 pass / 0 fail`（`PROBE_EXIT=0`）。
- 实测现象如实说明：未改动的 `D:/tmp/b06-m4/review-r5-probe.mjs:33-47` 直接以孤立入参调用 `createDownloadUnitService({ ..., deferred: { hold, release } })`，未传入 `onDeferredAdmitted`，且其 `L89-L91` 仍保留 r5 复现旧态断言（`membersAfterRecovery === 0`、`exposed === [bad]`、`published === 1`），因此该脚本输出 `membersAfterRecovery: 0`；完整注入 `onDeferredAdmitted` 链路与 `createDownloadWiring` 生产闭环已在 [tests/integration/restore/799-cross-work-reuse.test.js](file:///d:/program%20files/tools/codeg-YDP/tests/integration/restore/799-cross-work-reuse.test.js#L101-L220) 实证。

## 3. 五项最高要求逐条自证
1. **功能完整**：16 条 seq（`795—809, 1035`）均对应可运行用例与源码锚点；`795` 保留 `待依赖 / @B07`，其余 15 条为 `已实现`。补回专属测试 `30 pass / 0 fail / 0 skipped`，`fill.json`（74 键）与 `rows-b06-m4.csv`（16 行）精确同步（`FIELD_DIFF=0 / LOCS=63 / LOC_BAD=0`）。
2. **模块化**：依赖单向（`download/service.js` 不依赖 `restore/*`，仅通过组合根注入回调 `onDeferredAdmitted` 沟通）；新增 `bindMemberTask` 归属 `pending.js` 单一职责；零新增 `extends`；零未登记模块级可变状态（快照 `state=6` 与 r5 一致）；单文件全部 ≤20,000 B（`CODE_COUNT=0`，拆出 `799-cross-work-reuse.test.js` 后 `799-pending-nonblocking.test.js` 回落至 `10,410 B`）。
3. **禁止补丁套补丁**：唯一持久化与绑定入口为 `restore_batch_member` + `pending.js#bindMemberTask`，不在队列/执行器另设旁路或兼容层。
4. **禁止给不存在的东西加判定、校验**：`onDeferredAdmitted` 仅通过组合根内部闭包注入 `createDownloadDomain` → `createDownloadUnitService`，未在 `domain` 或 `createDownloadWiring` 返回面暴露多余方法。
5. **必须留下良好的修改空间**：`bindMemberTask` 仅 1 条按 `(work_id, page_key)` 索引的幂等条件更新，调用点收敛于 `service.js#runAdmission` 单一位置。

## 4. 门禁、体积、基线与指纹实跑结果
- **补回专属测试**：`node --test --test-reporter=spec "tests/integration/restore/*.test.js" "tests/unit/restore/*.test.js"` → `30 pass / 0 fail / 0 skipped`（`RESTORE_EXIT=0`）。
- **r5 探针原样复跑**：`node --test --test-reporter=spec D:/tmp/b06-m4/review-r5-probe.mjs` → `3 pass / 0 fail`（`PROBE_EXIT=0`）。
- **全量测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `1695` 项全绿（`TEST_EXIT=0`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1456`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m4/contract-snapshot.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` → `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`。
- **单文件体积（`CODE_COUNT=0`）**：
  - `src/server/main.js`：`19,977 B`
  - `src/server/restore/pending.js`：`10,108 B`
  - `src/server/download/service.js`：`11,667 B`
  - `src/server/download/domain.js`：`5,053 B`
  - `src/server/wiring/download-domain.js`：`1,845 B`
  - `tests/integration/restore/799-pending-nonblocking.test.js`：`10,410 B`
  - `tests/integration/restore/799-cross-work-reuse.test.js`：`10,027 B`
- **SHA-256 校验**：
  - `artifacts/B06/fill.json`：`a550b5b7a3f39d4877c1d769707c457916ad33400952ee7841306e9b35c6b3f9`
  - `artifacts/B06/m4/rows-b06-m4.csv`：`34db71fa18d2d2e49da209b86559fed31b03438ebf3b82186b3f6b5e6b142144`
  - `artifacts/B06/m4/contract-snapshot.json`：`bdce29172efa8641f0d9bb278f49a83b683af693b7e3d71e1efb511267f51249`
- **基线对账与仓指纹**（相对 `D:/tmp/b06-m4/baseline.json`）：
  - `BASE=898 CUR=929 added=31 modified=21 removed=0`（新增相较 T4 多 `tests/integration/restore/799-cross-work-reuse.test.js`）
  - `node D:/tmp/b05-fp.cjs` → `FILE=928 BYTES=65336 SHA=79879d9c89dfb76873f9af1ad51c09910e783c3967860e015a7291bf82956ac3`

B06_M4_FIX_T5: DONE 1 / PARTIAL 0
