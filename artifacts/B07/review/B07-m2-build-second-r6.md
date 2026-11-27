SECOND_REVIEW_FULL: FAIL/1

# B07 M2 施工全量复审 r6

## 0 派单越界检查

派单越界检查：无

逐项核查施工步骤、预设结论、引用效力及范围块。派单给出复验条件，明确 24 条 B07 seq 与 B06 795 联动范围。 `node tools/check-dispatch.mjs --strict D:/tmp/b07-m2/dispatch-codex-r6.md` 的五项原文、范围及措辞三项 PASS。按 REVIEW.md §1–§4 复验 R3 及整改直接消费端。

## 1 R3 独立复验

两个锁定探针实跑通过。

- `node D:/tmp/b07-m2/audit-domain-r5.mjs` 的 `R5_OLD_CLUSTERS_ENTER_COMPLETED_ROUND` 经正式备份、真实相似 runner 和导入请求回读。旧备份两簇 [1,2]、[3,4] 在目标推进后合为 [1,2,3,4,5]。重导后仍只有最终簇，`orderWithClusters` 输出 `[1,2,3,4,5]`，父轮新增 0、合并 1，状态 done，已完成轮数 1。仓内 `tests/integration/import/779-r2-roundtrip.test.js:189–245` 还独立覆盖在途/已结父轮，验证四张从属表逐行保持一致及首次导入/未完成重导。
- `node D:/tmp/b07-m2/audit-domain-r4.mjs` 的 `R4_REIMPORT_AFTER_PRODUCTION_RESUME` 输出 `added:0, merged:2, conflicts:[], status:done`，轮 2 已完成、扩页 810/820 保留，通知事件仍仅 `[2]`。同/异建轮时间未推进重导均 0 新增 2 合并。已结抓取轮重导 0 新增 1 合并，关联仍为 closed-908。

`src/server/import/merge.js:39–53` 将匹配成功的父轮登记给 `src/server/import/similarity-dependents.js:9–24`。只有源 running 映射到目标 completed 才将该源轮的页、页对、簇及簇成员全部判为过期。父轮 ID 映射仍落在 `merge.js:55`。原 R3 重复轮和过期簇复现均收敛。新增过期过滤与坏记录事务的直接联动有一处回归，详见 §4。

## 2 定向测试与直接消费端

独立运行 `node --test --test-concurrency=1 --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js" tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js`。**102 pass、0 fail、0 skip**，其中四组导入/备份 89，跨域 13。原始输出 `D:/tmp/b07-m2/audit-r6-targeted.log`。

- **依赖与共灭**。新增 `src/server/import/similarity-dependents.js:3–30` 的唯一导出服务已完成相似轮的从属投影保护。登记父轮与从属判定由 `merge.js:3,32,40,53` 生产消费，移去该职责时两项输出一同失效。合并器仍是原事务与映射入口。预览同样经 `mergeImport`，两条链复用同一保护判定。
- **组合、状态及真实读者**。新增模块内部 Set 随一次合并实例创建，状态仅在 `rememberMatch`/ `shouldSkip` 局部使用。无新增 `extends`、模块级可变状态或未登记读写者。归属快照状态总数 12。两个返回接口与模块导出均有生产调用。未见逆向跨域依赖、无主公开面或不可达校验。
- **消费联动**。排序链确认读取完成轮的最终簇。新增跳过发生在通用合并器引用映射与错误定位之前。定向旧坏记录测试只含悬挂的图库记录，未经过本轮添加的过期从属过滤。§4 使用结构检查通过的逻辑坏记录完成同一路由对照。

## 3 候选与门禁

- 逐路径比对 `D:/tmp/b07-m2/baseline.json`。980→1033，958 同字节、53 新增、22 修改、0 删除，路径和 SHA-256 与 `baseline-delta.json` 完全一致。B06 fill 与基线一致。32 个迁移文件逐件同字节。
- `node D:/tmp/b05-fp.cjs` → `FILE=1031 BYTES=72510 SHA=8414957f6a9eb99b26544f0c0ba8a97cf01233151efe0aa3bac4f539afe06584`。BYTES 指清单文本长度。按钩子代码后缀计算 `CODE_COUNT=0 MAIN=19460`。
- `node tools/export-contract.mjs --out D:/tmp/b07-m2/audit-contract-r6.json --seqs 763,764,765,766,770,771,775,776,777,778,779,783,784,785,786,787,788,789,790,791,792,793,794,1071` → `modules=379 seq=158/24 missing=0 state=12`。重生和施工快照 SHA-256 均为 `bc44f5511f3e31245aec981fa0887ec08af4426a2b66131eb7e7f7d367198b74`。
- 四校验器独立实跑均 exit=0，末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1617`。
- 三份结构化账目复核 24 条，id、loc、plan、ev、status 一致，fill/CSV 依赖一致，loc 行与用例路径均存在。seq 792 的实质义务见 §4。

## 4 根因归并

**1 个阻断。R3 原过期簇问题已修复，本轮过滤提前退出造成 seq 792 坏记录回滚回归。** 适用 REVIEW.md §1.1。GM-262 要求整体暂停并指出异常记录，禁止跳过坏记录后部分导入（`artifacts/B07/rule-table.md:60`）。

`src/server/import/merge.js:39–45` 先调用 `shouldSkip`，命中过期行直接跳过，早于源记录引用和目标 ID 映射。 `src/server/import/similarity-dependents.js:9–24` 仅按轮状态和父引用过滤，未区分有效但过期的记录和同批坏记录。原坏记录路径是 `merge.js:18–20,43–45,59–60` 报缺引用并定位来源行，外层事务整体回滚。 `src/server/backup/check.js:87–91,105–116` 的文件结构与元信息检查可通过，应用层逻辑引用仍由导入合并器查验。

复现命令 `node D:/tmp/b07-m2/audit-domain-r6.mjs`。探针先从生产生成的健康备份导入一轮，其中一个目标由真实相似 runner 推到 completed。随后给源数据库构造一个应用层坏页对（`work_id=999`，源库没有该作品），再新增合法作品 901，用同一生产备份生成器和 prepare → confirm → status 路径导入。两个备份的受管数据摘要一致（探针输出 BACKUP_MANAGED_HASH_MATCH true），目标轮状态是对照变量。实际输出：

```text
R6_BAD_STALE_CHILD {"validBackup":true,"targetBefore":"running","conflicts":[{"table":"similarity_pair","key":"999//1/","reason":"Missing work reference 999"}],"state":"failed","error":"import_bad_record","badRecord":{"table":"similarity_pair","key":"999//1/"},"unrelatedWorkWritten":0,"badPairWritten":0}
R6_BAD_STALE_CHILD {"validBackup":true,"targetBefore":"completed","conflicts":[],"state":"done","unrelatedWorkWritten":1,"badPairWritten":0}
```

同类逻辑坏记录在运行轮会被识别且合法作品不落盘，目标轮完成后被静默跳过并提交合法作品。该回归直接来自本轮新增分支，区别于已实证通过的有效旧簇保留行为。

R6-1 的两个锁定探针通过。R6-2 的 102 项定向测试通过，直接消费端回归阻断。R6-3 通过，R6-4 已将回归归并为一条。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M2_BUILD_REVIEW_SECOND_R6: PASS 2 / FAIL 1
