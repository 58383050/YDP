# B751 整改 r2（F1—F4）
1. F2 修复：`src/server/dpy/repository.js:97` 仅在 `boundaryWorkId != null` 时写 `dpy_marker`（`018_dpy.sql:8` NOT NULL），`src/server/dpy/computation.js:49` 目标级独立事务；无边界目标（`marker.js:7` 的 751 有效场景）只结算自身、不落 marker。新用例 `tests/unit/dpy/753-no-boundary-target-isolation.test.js`、`tests/unit/dpy/758-resume-no-boundary-isolation.test.js`。
2. F4 修复（决策层）：`src/server/similarity/runner.js:86-90` 按 `visibleArtistIdsOf()`（勾选全流 ∪ 本轮画师）取同一完整排序投影做前后比较；新用例 `tests/unit/similarity/1068-cross-artist-reorder.test.js`。**未交付点**：生产组合根未注入该作用域（需在 `src/server/wiring/similarity.js:56-66` 增加 `visibleArtistIdsOf: listSelection`）——本单 §4 禁改 `wiring/**`，已停手报主控；归属＝组合根接线（非批次），故 1068 记 `待依赖 @B06+@B08` 且 F4 计 PARTIAL。
3. 红态：`node --test --test-timeout=60000 <上述 3 件>` → `ℹ tests 3 / pass 0 / fail 3`；末行 `NOT NULL constraint failed: dpy_marker.boundary_work_id`（753、758）与 `owner-only 投影看不到跨画师重排`（1068）——原始输出 `b751-fix1-red.txt`。
4. 绿态：同命令 `ℹ tests 3 / pass 3 / fail 0`；全量 `node --test --test-timeout=60000` → `tests 1453 / pass 1452 / fail 0 / skipped 1`；四校验器 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=1214`；`CODE_COUNT=0`。
5. F1／F3 登记更正：`artifacts/B05/m5/build/rows-b751-fix1.csv`（表头 `seq,loc,test,status,depends`，12 行）；752／753／758／759／760／761＝`待依赖 @B06`（`DPY-ACCOUNT-PROVIDER-01`，注入段证据保留在 loc/test 列），1068＝`待依赖 @B06+@B08`，751／754／755／756／757＝`已实现`。
6. 未改：752／759／760／761 的代码与用例、`src/server/wiring/**`、`src/server/main.js`、`src/web/**`、G1—G8 挂账项。
B751_FIX1: DONE 3 / PARTIAL 1
