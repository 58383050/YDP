# b751-fix3 · F4 验收证据补强（纯用例层）
夹具：`tests/unit/similarity/1068-scope-cluster-projection.test.js:96` `cardOf(4, 8, 60)`→`cardOf(4, 8, 400)`（B 簇仍锚定 B1=`:104`、成员 `:105`、`pageKey: null` 无定位时间、B1 首成员）；`tests/integration/similarity/1068-domain-scope-projection.test.js:37` `postedAt: 60`→`postedAt: 400`（B 簇仍锚定 `b1`=`postedAt: 50`、成员 `:51`、`pageKey: null`、`b1` 首成员）。其余夹具语义未动；正确全流前后均 `[B1,B2,A1,A3]`，丢他画师簇则为 `[B1,A1,A3,B2]`。
红态：受控变异 `src/server/similarity/runner.js:92` 的 `afterClustersOf` 他画师分支 `clustersOfProjection(artistId)`→`[]`，同命令 exit=1，`ℹ tests 3 / pass 1 / fail 2`，两失败断言为 `actual: true, expected: false`（丢 B 簇后全流 `[B1,A1,A3,B2]` 被判重排）；`finally` 回写原字节后 SHA-256 `560136F7…484E` 与开工比对 **SAME**。落档 `b751-fix3-red.txt`。
绿态：恢复后同命令 `ℹ tests 3 / pass 3 / fail 0` exit=0；689/683/684/688 回归 6 件 `ℹ tests 13 / pass 13 / fail 0` exit=0。落档 `b751-fix3-green.txt`。
全量：`node --test --test-timeout=60000` → `ℹ tests 1456 / pass 1455 / fail 0 / cancelled 0 / skipped 1`。
结构：`verify-batch-plan` PASS V1–V7｜`verify-schedule` PASS SCHEDULE（55 项 / 1120 条 / 后发 19）｜`verify-batch-table B05` PASS BATCH-TABLE B05｜`verify-readers` PASS ZERO-READER keys=1214｜钩子扩展名下 `>20000 B` `CODE_COUNT=0`。
未改声明：生产代码零改动——`runner.js` 8162 B `560136F7A3B5A04C…CA484E`、`src/server/wiring/similarity.js` 3778 B `EAC6D35C0257A11A…4718E02`；`rows-b751-fix1.csv` 未改 2239 B `FCABD9D49EE755BD…C5DCE2E6`（1068 状态仍 `待依赖 @B06+@B08`）。
B751_FIX3: DONE 1 / PARTIAL 0
