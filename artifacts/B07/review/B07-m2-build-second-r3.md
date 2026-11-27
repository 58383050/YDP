SECOND_REVIEW_FULL: FAIL/1

# B07 M2 施工全量复审 r3

## 0 派单越界检查

派单越界检查：无

已核施工步骤、预设结论、引用效力与范围块。派单要求独立复现和判定，24 条 B07 seq 为复审核验范围，795 为联动。R2/R3 与整改的直接消费端按 REVIEW.md §1–§4 复核。 `node tools/check-dispatch.mjs --strict D:/tmp/b07-m2/dispatch-codex-r3.md` → five-lines=11、scope、method-words=0 三项 PASS。

## 1 锁定问题池复验

独立复跑 `node D:/tmp/b07-m2/audit-domain-r1.mjs` 与 `node D:/tmp/b07-m2/audit-domain-r2.mjs`。四个点名探针均达到原样本预期。R3 整改的直接消费端另有可复现阻断，详见 §4。

| 探针 | 实测与源码 |
|---|---|
| `R2_REIMPORT_IDENTICAL_BACKUP` | 有效备份两次均 `done`，两次预览冲突均为 `[]`，版本数为 1→1。 `src/server/import/version-match.js:4–31` 按目标画师和规范化路径查已有文件，再比对已映射版本字段。 `src/server/import/merge.js:36,40–51` 用同一事务写入映射。 |
| `VERSION_ROUNDTRIP` | 两个无键/无尺寸源版本创建时间 10、20，预览新增 2/合并 0，导入后仍两版。旧/新文件分别指向版本 1/2，缺失文件如实标 present=0。 `src/server/import/tables.js:35–41,86–89` 保留两个事实。 `tests/integration/import/779-r2-roundtrip.test.js:47–68` 另验证目标 ID 偏移及同时间两版重复导入，均通过。**R2 闭环。** |
| `R3_ACTIVE_CRAWL_BACKUP` | 原单轮样本 `validBackup:true, crawlRoundCount:0, related_round_id:null, tasks:0`，预览无冲突，执行 `done`，源任务仍 running。 `src/server/backup/format.js:108–112` 的新投影解开了在途父引用。 |
| `NO_NEW_WORKS_ROUND` | 已结原样本 `backupOk:true, conflict:[], state:done`，目标恢复画师。 `src/server/backup/format.js:54–58,92–107` 保留被相似轮引用的已结抓取轮。 `tests/integration/import/779-r1-roundtrip.test.js:60–73` 的内联查询也确认关联存在。**R3 原缺父引用不再复现，直接消费端仍把两个独立相似轮合并，根因未闭环。** |

## 2 定向测试与直接消费端

独立运行 `node --test --test-concurrency=1 --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js" tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js` → **96 pass、0 fail、0 skip**。其中备份和导入 83，m7／生命周期／补回合计 13。原始输出存 `D:/tmp/b07-m2/audit-r3-targeted.log`。

- **版本与文件消费**。 `version-match.js:4–31` 的输出只解决缺乏内容键/分辨率时的既有版本识别，经 `tables.js:39` 登记，由 `merge.js:36,45,51` 初始化、调用并落映射。移除该识别逻辑，其产出的 matcher 一起失效。路径归一化复用 `files.js:3–11`，认领 Set 与输入索引每次合并重建，均不跨请求持有。 `merge.js` 的新 hook 服务同一行匹配与事务，已有文件继续经 `files.js:13–19` 检验真实冲突，预览和写入均沿用原合并入口。795 的现存标记、编号/链接用例通过。
- **受管备份投影**。 `format.js:84–120` 的新相似轮分支与其他行选择都归受管备份的数据投影。直接消费侧为 `create.js:94–101` 生成备份、`format.js:135–143`／`daily.js:150` 摘要和 `import/plan.js:10–19,33` 读取。按原样本转成可空引用后，合并器对两轮身份的处理错误，见 §4。
- **结构复核**。本轮新增模块唯一导出有真实生产调用。新增函数、配置 hook 和投影均在上列运行路径。改单无 `extends`、无新增模块级可变状态，归属快照的状态登记总数仍 12。受管备份投影不逆向依赖导入或相似域实现，版本匹配在导入域内复用签名。未发现新增无主公开面或不可达校验。

施工记录中的历史全仓红项没有计入本轮运行结论。

## 3 候选与门禁

- 独立逐路径 SHA-256 统计 `980 → 1031`，同字节 958、新增 51、修改 22、删除 0，集合及散列与 `artifacts/B07/m2/baseline-delta.json` 一致。较 r2 审核候选新增 `src/server/import/version-match.js`、`tests/integration/import/779-r2-roundtrip.test.js`。基线中的 B06 fill 散列相同，B07 fill 为变更。
- `node D:/tmp/b05-fp.cjs` → `FILE=1029 BYTES=72369 SHA=a1617dadc04464348a22bfdbb43a7f16652a22bdc9a5fb294283e76f39ebc8c2`。BYTES 指候选清单长度。代码后缀体积 `CODE_COUNT=0 MAIN=19460`，满足 19500 B 线。
- `node tools/export-contract.mjs --out D:/tmp/b07-m2/audit-contract-r3.json --seqs 763,764,765,766,770,771,775,776,777,778,779,783,784,785,786,787,788,789,790,791,792,793,794,1071` → `modules=377 seq=158/24 missing=0 state=12`。重生与提交快照 SHA-256 均为 `d79f9d74c14f69cf5968ae9b6b31ae0eb220bb77fe49ffeFFD74EF3B0AC976A3`。
- 四条校验器独立实跑均 exit=0。末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1614`。
- 三账的 24 行 id、loc、plan、ev、status 一致。证据文件、实现锚点均存在，fill/CSV 依赖对齐。788 保持不涉及，795 的冻结归属保持 B06→B07。

## 4 根因归并

**1 个阻断根因，归入 R3 的备份投影与导入身份联动。** 适用 REVIEW.md §1.1、§1.2、§1.5，seq 779 / B06 795。

同一画师可以留有先前已完成的独立相似轮，也可以在新抓取轮运行时再开关联轮。 `src/server/similarity/round-store.js:65–78` 的复用查询只在同关系下复用 running 轮。 `src/server/db/migrations/017_similarity.sql:6–15` 的可空关系允许同画师多条空关联。R3 新投影在 `src/server/backup/format.js:108–112` 把在途抓取轮的关联改为 NULL，导出的两轮及页集仍完整。随后 `src/server/import/tables.js:59–60` 以 artist_id 和 related_round_id 为合并键。 `src/server/import/merge.js:12–14,44–51` 用 `IS ?` 令两个 NULL 相等，新轮复用旧轮 ID，页集随后映射到已完成轮。第二轮的独立状态和成员归属消失，执行仍报成功。

复现 `node D:/tmp/b07-m2/audit-domain-r3.mjs`。探针用生产作品准入、相似轮仓储与完成事务、抓取仓储和逻辑备份生成器，随后走真实导入准备、确认、状态。目标库起始为空，源备份检查通过。实际输出：

```text
R3_DISTINCT_ROUNDS_COLLAPSE {"check":true,"fromSource":[{"id":1,"link":null,"status":"completed","created_at":100},{"id":2,"link":1,"status":"running","created_at":400}],"fromBackup":[{"id":1,"link":null,"status":"completed","created_at":100},{"id":2,"link":null,"status":"running","created_at":400}],"backedPages":[{"round_id":1,"source_pid":"810"},{"round_id":2,"source_pid":"820"}],"preview":{"added":1,"merged":1},"conflicts":[],"state":"done","restored":[{"id":1,"link":null,"status":"completed","created_at":100}],"restoredPages":[{"round_id":1,"source_pid":"810"},{"round_id":1,"source_pid":"820"}]}
```

R3-1 的两个原 R3 场景通过，修复的消费端仍阻断。R3-2 的 96 项定向用例通过，新的业务反证命中同一根因。R3-3 候选、体积、快照、四校验器全部通过。R3-4 已归并。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M2_BUILD_REVIEW_SECOND_R3: PASS 1 / FAIL 1
