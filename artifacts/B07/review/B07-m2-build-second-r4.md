SECOND_REVIEW_FULL: FAIL/1

# B07 M2 施工全量复审 r4

## 0 派单越界检查

派单越界检查：无

逐查施工步骤、预设合规结论、引用效力及范围块。派单给出独立复验条件、24 条 B07 seq 与 795 联动范围、唯一报告。 `node tools/check-dispatch.mjs --strict D:/tmp/b07-m2/dispatch-codex-r4.md` 的 five-lines=11、scope、method-words=0 三项均 PASS。实质复核按 REVIEW.md §1–§4，聚焦 R3 和整改面直接消费者。

## 1 R3 独立复验

通过真实手动备份、独立 SQLite 目标库、导入路由 prepare → confirm → status 复验。原始 `node D:/tmp/b07-m2/audit-domain-r3.mjs` 返回 `added:2, merged:0, conflicts:[], state:done`，两轮和成员分开。另以 `node D:/tmp/b07-m2/audit-domain-r4.mjs` 执行相同/不同建轮时间、两种重导路径和已结轮场景。

| 场景 | 实测 |
|---|---|
| 同一画师，两独立相似轮 | 建轮时间分别 100/400 与 100/100，两组首次均新增 2、合并 0。目标保留 completed/810 和 running/820，关联为空时页仍各在原轮。 |
| 目标轮未推进，同备份第二次导入 | 两组均新增 0、合并 2，轮 ID、轮状态、页归属完全一致。 |
| 已结抓取轮关联往返 | 无新增作品的 `closed-908` 首次新增相似轮 1；重导合并 1、新增 0。联查只返回该已结抓取轮。 |
| 目标轮正常推进后，同备份第二次导入 | **阻断**。第二次新增 1、合并 1，已完成轮被复制为一条新 running 轮，后续再发一次完成事件。见 §4。 |

`src/server/import/tables.js:60–66` 将非空抓取轮关联交普通键查找，空关联走 `src/server/import/similarity-round-match.js:7–30`。后者只查合并前既有轮，并逐次认领。单次导入不再吞并同备份中的两轮，但把页集合相等作为重导识别条件，在生产推进后失效。已结关联仍走 `src/server/backup/format.js:54–58,108–112` 的保留路径。

## 2 定向测试与直接消费端

独立实跑 `node --test --test-concurrency=1 --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js" tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js`。**98 pass、0 fail、0 skip**（四组 85，跨域 13）。原始输出在 `D:/tmp/b07-m2/audit-r4-targeted.log`。新增同/异时间往返场景通过，另以 §4 的正常推进序列核验直接消费联动。

- `src/server/import/similarity-round-match.js:7–31` 的唯一导出负责识别目标库里的独立相似轮。生产调用是 `tables.js:60–66` 登记、`merge.js:36,44–51` 构造并消费 matcher；移除此职责，返回的 matcher 整体失效。 `membershipOf` 为私有函数。索引和认领集在单次合并闭包，未添加跨请求状态。
- `tables.js:60–73` 的关联轮键、空关联匹配和页/簇/对的映射都属于导入身份声明。预览与执行共用合并器，既有模块仍经其签名调用。本轮无新增 `extends`、逆向跨域依赖、未登记模块级可变状态、仅测试消费的公开面或不可达分支。
- 运行时相似轮的直接消费入口为 `src/server/wiring/similarity.js:71–72` 注册 worker，`src/server/wiring/import-domain.js:39–41` 导入结束调用 resume，`src/server/similarity/drive.js:27–31` 续跑。原独立相似轮合并后的正常推进会改变页集，因此必须用 §4 的往返结果判定 R3。

## 3 候选与门禁

- 相对 `D:/tmp/b07-m2/baseline.json` 独立复算 SHA-256。980→1032 项，958 同字节、52 新增、22 变更、0 删除，各路径和前后散列与执行席的 `baseline-delta.json` 一致。较 r3 审核候选新增 `src/server/import/similarity-round-match.js`。B06 fill 与基线同字节。
- `node D:/tmp/b05-fp.cjs` → `FILE=1030 BYTES=72440 SHA=f34e6358bda1aebfec4cad8169de3e71ecdc0e399adccc9088ec438b97f3603a`。BYTES 为清单文本大小。限定代码后缀的体积重算 `CODE_COUNT=0 MAIN=19460`。
- `node tools/export-contract.mjs --out D:/tmp/b07-m2/audit-contract-r4.json --seqs 763,764,765,766,770,771,775,776,777,778,779,783,784,785,786,787,788,789,790,791,792,793,794,1071` → `modules=378 seq=158/24 missing=0 state=12`，两份 SHA-256 同为 `1810e36394777adc214453f71308870e70e176e7854688aff9ef6e04324f7235`。
- 四校验器均 exit=0，末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1614`。
- 结构化账目回读 24 条，无 id、loc、plan、ev、status 差异，依赖对齐，loc 行和用例路径均在。业务状态判定受 §4 约束。

## 4 根因归并

**1 个阻断根因，仍归 R3 的独立相似轮身份。** 适用 REVIEW.md §1.1、§1.2、§1.5，关联 seq 779，并覆盖 B06 795 的导入链复验。

`src/server/import/similarity-round-match.js:15–27` 用画师、创建时间及当前页集合完全相等来识别旧轮。 `src/server/similarity/runner.js:126–150` 在正常推进中先扩展页集合，再完成并发出通知。 `src/server/similarity/round-store.js:97–103` 将新增成员落盘。已合法推进的同一轮因此不再命中 matcher，`src/server/import/merge.js:45–51` 为旧备份中的记录创建新 running 轮。新 ID 随 `runner.js:142–150` 再次完成。

复现 `node D:/tmp/b07-m2/audit-domain-r4.mjs` 的 `R4_REIMPORT_AFTER_PRODUCTION_RESUME`。生产准入生成两件作品，生产备份和导入路由第一次导入两轮。目标库的生产 runner 将轮 2 从页 820 扩到 810、820 并完成。独立探针注入正常页对结果，通过真实相似仓储提交，其余链路为生产代码。再导入同一份备份，实际输出节录如下：

```text
afterResume: rounds=[1 completed(created_at=100), 2 completed(created_at=400)]
afterResume: pages=[1→810, 2→810, 2→820]
reimport: {"counts":{"added":1,"merged":1},"conflicts":[],"status":"done"}
afterReimport: rounds=[1 completed, 2 completed, 3 running(created_at=400)]
afterReimport: pages=[1→810, 2→810, 2→820, 3→820]
completionEvents: [2,3]
```

该序列经过正常导入与后台推进，无外部改库或并发第三方写入。修复首先保住了不同轮的归属，但页集合是运行事实，不能作为可变更后的同一轮标识。R4-1 与 R4-2 的业务复验因此未通过，共计一条阻断。R4-3 通过，R4-4 完成归并。R3 属 REVIEW.md §4.1 的连续未闭环情形。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M2_BUILD_REVIEW_SECOND_R4: PASS 1 / FAIL 1
