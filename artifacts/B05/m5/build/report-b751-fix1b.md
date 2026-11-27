# B751 整改 r2b（F4 生产接线）
1. 注入位置：`src/server/wiring/similarity.js:61` 新增 `visibleArtistIdsOf: listSelection`（同函数 `:31` 既有名单读面 `() => identityRepo.listSelection()`，与 760/761 消费同源）；`:57-58` 注释同步为「可见全流＝当前勾选∪本轮画师」。只加此一构造参数，未改该文件其他装配行为，`runner.js`／`drive.js`／`main.js` 未动。
2. 装配行为未变：681/683/684/689 直接相关用例 15/15 pass（`1068-cross-artist-reorder`、`689-reordered-strict`、`683-runner-null`、`689-reorder-scope`、`684-round-complete-once`）——`runner.js:86-90` 的全流比较在生产装配下与注入契约同形。
3. 全量：`node --test --test-timeout=60000` → `tests 1453 / pass 1452 / fail 0 / skipped 1`；四校验器末行 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=1214`；`CODE_COUNT=0`（`similarity.js` 3,778 B）。
4. 1068 状态保持 `待依赖 @B06+@B08`（`coverProvider` 仍待 @B06），`rows-b751-fix1.csv` 未改。
B751_FIX1B: DONE 1 / PARTIAL 0
