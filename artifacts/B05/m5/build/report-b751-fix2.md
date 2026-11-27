# B751 整改 r2c（F4 簇投影闭合）
1. 修复位置：`src/server/similarity/runner.js:92` 新增 `afterClustersOf`——「后」投影只把本轮画师换成 `finalClusters`，其他画师仍取 `clustersOfProjection`（各自当前生效簇）；`:86-87` 记因由。既有 `visibleArtistIdsOf` 作用域（`:89-90`）不变，`wiring/similarity.js` 本轮未改。
2. 新用例：`tests/unit/similarity/1068-scope-cluster-projection.test.js`（3 条：无换序不得误报／其他画师已有簇保留／真实全流 [B1,A1,A3]）＋`tests/integration/similarity/1068-domain-scope-projection.test.js`（走 `createSimilarityDomain` 生产装配＋真 `orderKeys`＋真比较器）。
3. 红态：把 `:92` 还原为 `() => finalClusters` 后同命令 `ℹ tests 3 / pass 0 / fail 3`，三条均 `actual: true / expected: false`（重复簇块致长度差异误报）；恢复后哈希 `560136F7A3B5A04C` SAME——原始输出 `b751-fix2-red.txt`。
4. 绿态：同命令 `ℹ tests 3 / pass 3 / fail 0`（`b751-fix2-green.txt`）；689 回归与 683/684 消费面 21/21 pass；全量 `node --test --test-timeout=60000` → `tests 1456 / pass 1455 / fail 0 / skipped 1`。
5. 出口：四校验器 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=1214`；`CODE_COUNT=0`（`runner.js` 8,162 B）。
6. `rows-b751-fix1.csv` 未改（2,239 B／`FCABD9D49EE755BD`），1068 状态仍 `待依赖 @B06+@B08`；`src/server/main.js` 未动。
B751_FIX2: DONE 1 / PARTIAL 0
