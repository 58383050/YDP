SECOND_REVIEW_FULL: FAIL/1

# B07 M2 施工全量复审 r5

## 0 派单越界检查

派单越界检查：无

逐查四类越界。派单给出复验条件与只读对象范围，未下达施工步骤、预设合规结果或把引用当作新增要求。24 条 B07 seq 和 B06 795 联动按范围块执行。 `node tools/check-dispatch.mjs --strict D:/tmp/b07-m2/dispatch-codex-r5.md` 三项 PASS。

## 1 R3 独立复验

独立复跑 `node D:/tmp/b07-m2/audit-domain-r4.mjs`，通过正式备份、导入请求和相似 runner 验证原四类行为。

| 探针 | 实际结果 |
|---|---|
| 同/异建轮时间首次导入 | 时间分别为 100/100 与 100/400，两组首次均新增 2、合并 0，completed/810 和 running/820 各保留自己的轮与页。 |
| 未推进的同备份重导 | 两组均新增 0、合并 2，轮 ID、状态和页归属均保持。 |
| `R4_REIMPORT_AFTER_PRODUCTION_RESUME` | 轮 2 扩页至 810/820 并完成后重导，新增 0、合并 2，原轮与页保留，完成事件为 `[2]`。 |
| 已结抓取轮关联 | 第一次新增 1、第二次合并 1 且无新增，两次完成，目标仍关联 `closed-908`。 |

`src/server/import/similarity-round-match.js:11–42,45–77` 按画师和时间分组，为各组先匹配未变化的成员，再用单调扩页的证据分配未匹配轮。已完成源轮要求同完成时间，其余非空关联继续走 `src/server/import/tables.js:60–66` 的普通关联键。原重复轮反例闭合。独立探针中，同一轮匹配成功后旧簇仍能覆盖已完成轮的输出，R3 整体未闭环，见 §4。

## 2 定向测试与直接消费端

独立实跑 `node --test --test-concurrency=1 --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js" tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js` → **100 pass、0 fail、0 skip**。导入与备份 87，跨域 13。原始输出 `D:/tmp/b07-m2/audit-r5-targeted.log`。

- **依赖和共灭**。 `src/server/import/similarity-round-match.js:45–79` 的唯一导出只负责定位空关联相似轮，`tables.js:9,60–64` 登记后由 `merge.js:36,44–51` 按签名构造、调用。移去定位职责，组内匹配及歧义处理一并失去用途。备份投影、已结关联及版本匹配维持各自职责，预览与实际导入仍走同一合并事务，未见新增逆向依赖或跨域私有访问。
- **状态与公开面**。候选定位所用 groups、pagesByRound、matched、available 均局限于单次合并。没有新增继承、模块级可变状态、无生产读者的公开面或不可达校验。归属快照状态登记仍为 12。
- **直接消费端**。新增匹配会把旧 running 轮映射到 completed 轮。页、对和簇仍随合并器通用引用映射。测试 `779-r2-roundtrip.test.js:125–171` 固定了轮、页及通知断言，其夹具的比较结果均为 `no_match`，未形成簇。用生产 runner 生成实际可发生的簇合并，复现旧簇进入已完成轮并重复投影作品，见 §4。

## 3 候选与门禁

- 相对 `D:/tmp/b07-m2/baseline.json` 独立复算路径与散列。980→1032，958 同字节、52 新增、22 变更、0 删除，与 `baseline-delta.json` 全部一致。B06 fill 保持基线。 `src/server/db/migrations/` 共 32 件，基线与当前逐件同字节，增删改皆 0。这轮相似轮变动没有引入迁移或持久化表。
- `node D:/tmp/b05-fp.cjs` → `FILE=1030 BYTES=72440 SHA=c6e6ae1f4c0d56452372a7058e9cd2c4f36bc32072cace9dc8db3c6b486344a0`。BYTES 是清单文本大小。按钩子代码后缀实测 `CODE_COUNT=0 MAIN=19460`。
- `node tools/export-contract.mjs --out D:/tmp/b07-m2/audit-contract-r5.json --seqs 763,764,765,766,770,771,775,776,777,778,779,783,784,785,786,787,788,789,790,791,792,793,794,1071` → `modules=378 seq=158/24 missing=0 state=12`。重生与提交快照 SHA-256 均为 `193f608a00d8d3d1b92981d21f1c47e7552d34c14aa1b08b354c12089ff2181a`。
- 四校验器独立实跑均 exit=0，末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1615`。
- 三份账目结构化回读 24 条，id、loc、plan、ev、status 一致，fill/CSV 依赖一致，证据文件与实现行均存在。实质结论受 §4 约束。

## 4 根因归并

**1 个阻断根因，仍归 R3 的相似轮匹配与其从属事实合并。** 适用 REVIEW.md §1.1、§1.2、§1.5。主落点 seq 779（GM-246），验证链与 B06 795 共用管理导入入口。

`src/server/import/similarity-round-match.js:11–14,29–41` 允许旧 running 轮在扩页后匹配当前 completed 轮。这一步保住了父轮 ID，但 `src/server/import/merge.js:39–51` 仍将备份的从属行写到该 ID。 `src/server/import/tables.js:72–76` 用轮 ID 和锚点定位簇。正式 runner 在合并成新簇时会更新锚点，并令旧簇失效。此时旧备份簇的锚点在已完成轮找不到，导入就把旧簇及其成员重新写回。在 `src/server/similarity/commit.js:23–31` 完成时原本只保留最终簇，`src/server/similarity/cluster-store.js:11–24,43–60` 也按整轮替换簇和成员。

复跑 `node D:/tmp/b07-m2/audit-domain-r5.mjs` 的 `R5_OLD_CLUSTERS_ENTER_COMPLETED_ROUND`。源库的生产 runner 在抓取未结时物化两个相似簇，按现行逻辑做普通备份。首次导入后，目标库的生产 runner 扩入第 5 页，并以正常页对结果合并两组、完成轮次。两边均由生产相似仓储保存事实，探针只在比较结果接口供给匹配关系。重导同一备份，运行时输出：

```text
R5_OLD_CLUSTERS_ENTER_COMPLETED_ROUND {"backupOk":true,"original":[{"anchor":1,"members":[1,2]},{"anchor":3,"members":[3,4]}],"before":[{"anchor":3,"members":[1,2,3,4,5]}],"after":[{"anchor":3,"members":[1,2,3,4,5]},{"anchor":1,"members":[1,2]}],"order":[1,2,3,4,5,1,2],"counts":{"added":0,"merged":1},"clusterCounts":{"added":1,"merged":1},"status":"done","completedRoundCount":1}
```

轮数仍为 1，已完成轮却含一份重叠的旧簇。 `src/server/waterfall/view.js:20–25` 会从已完成轮读取簇，`src/server/waterfall/order.js:44–50` 调用同一生产 `orderWithClusters`。探针读取完成轮的真实簇并调用该排序，输出 [1,2,3,4,5,1,2]，证明用户可见结果出现重复。

R5-1 原点名样本通过，R3 的消费端仍有上述阻断。R5-2 的 100 项定向测试通过，直接消费反证未通过。R5-3 通过，R5-4 已归并。连续未闭环按 REVIEW.md §4.1 记录。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M2_BUILD_REVIEW_SECOND_R5: PASS 1 / FAIL 1
