SECOND_REVIEW_FULL: PASS/0

# B07 M2 施工全量复审 r7

## 0 派单越界检查

派单越界检查：无

逐查施工步骤、预设结论、引用效力和范围块。派单给出独立复验条件，以现行规则为判据，范围为 24 条 B07 seq 与 B06 795 联动。 `node tools/check-dispatch.mjs --strict D:/tmp/b07-m2/dispatch-codex-r7.md` 三项 PASS。依 REVIEW.md §1–§4 复核锁定的 seq 792 及整改直接消费端。

## 1 seq 792 独立复验

**锁定回归闭环。** 独立复跑 `node D:/tmp/b07-m2/audit-domain-r6.mjs`。两份受管数据摘要一致，初始目标轮状态分别为 running 与 completed。两次均在预览定位 `similarity_pair` 的 `999//1/`、原因 `Missing work reference 999`；确认终态均为 `failed / import_bad_record`，`badRecord={table:"similarity_pair",key:"999//1/"}`。两边作品 901 写入数均 0，坏页对写入数均 0，输出 `BACKUP_MANAGED_HASH_MATCH true`。

独立复跑 `node D:/tmp/b07-m2/audit-domain-r5.mjs`。正常旧备份在目标完成后重导，目标仍只有一个最终簇 `[1,2,3,4,5]`；生产 `orderWithClusters` 输出 `[1,2,3,4,5]`。父轮新增 0、合并 1，结果 done，已完成轮数 1。 `audit-domain-r4.mjs` 额外验证重导不重复发完成事件，记录仍为 `[2]`，已结抓取轮关联 closed-908 往返保留。

源码落点为 `src/server/import/merge.js:39–50`。同一重映射和 transform 先运行，随后才决定过期行是否写入。悬挂引用仍由 `merge.js:18–21,63–64` 报错定位，在 `merge.js:82–83` 的事务内回滚。已校验后跳过的旧簇在 `merge.js:48` 登记源 ID；成员根据 `tables.js:76` 的簇引用过同一 remap，再由 `similarity-dependents.js:19–24` 跳过，已有簇不会因未写旧簇而误报缺失。未发现这条 ID 标记会进入实际成员写入。

## 2 定向测试与直接消费端

独立执行：

```powershell
node --test --test-concurrency=1 --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js" tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js
```

输出 **111 pass、0 fail、0 skip**，原始输出存 `D:/tmp/b07-m2/audit-r7-targeted.log`。 `tests/integration/import/792-stale-child-bad-record.test.js:76–87` 的页、页对、簇、簇成员四类悬挂引用 × 两种目标状态共 8 项通过。 `:89–104` 的有效旧从属项对照通过，四表行逐项相等，合法作品 901 成功提交，过期四表未计作新增或合并。

- **依赖接口与共灭**。 `src/server/import/merge.js:5–10,82–83` 两个原导出服务写入与事务，`src/server/import/plan.js:35,42` 分别用于准备预览和事务试算，正式确认也通过同一 `mergeImport`。移动跳过条件未新增公开面或写入路径。 `similarity-dependents.js:3–30` 的两个返回方法仍由 `merge.js:47,57` 消费，共同维护完成轮从属投影。
- **组合与状态**。本轮四个变动文件无 `extends`、新增模块级可变状态或未登记状态读写。 `maps` 与过期判定状态随单次合并实例销毁。过期簇 ID 标记只供同事务的成员引用校验，无持久化副本。
- **测试消费端**。 `tests/integration/import/_backup-import.js:10–34` 只负责构造正式备份并走导入路由，唯一导出由 `779-r2-roundtrip.test.js:8–12` 与 `792-stale-child-bad-record.test.js:6,26,43` 实际调用。检查备份、prepare、confirm、status 都在共用辅助执行，成功/失败断言留在各自的测试。原 779 相似轮往返、旧簇过滤与 795 读取均通过。未发现新实锤回归、无主公开面、逆向依赖或重复校验。

## 3 候选与门禁

- 相对 `D:/tmp/b07-m2/baseline.json` 独立重算路径与 SHA-256。980→1035，958 同字节、55 新增、22 变更、0 删除，与 `artifacts/B07/m2/baseline-delta.json` 的集合及散列完全一致。B06 fill 匹配基线，32 个迁移文件无增删改。
- `node D:/tmp/b05-fp.cjs` → `FILE=1033 BYTES=72667 SHA=20f069346127812b136b9fe89d92e611fdeefe2cc4e7dff5922b78fcc0e96b3b`。BYTES 为清单文本大小。按钩子代码后缀实测 `CODE_COUNT=0 MAIN=19460`。
- `node tools/export-contract.mjs --out D:/tmp/b07-m2/audit-contract-r7.json --seqs 763,764,765,766,770,771,775,776,777,778,779,783,784,785,786,787,788,789,790,791,792,793,794,1071` → `modules=379 seq=158/24 missing=0 state=12`。两份快照 SHA-256 同为 `57916f5ffc3e46f4327276c6743b8edb0990d820823aab39a8a1f42b9cbb69cc`。
- 四条校验器均 exit=0，末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1617`。
- 独立对账 24 条，id、loc、plan、ev、status 全部一致，fill/CSV 依赖对齐，loc 行与证据文件均可读。 `report-b07-m2-build.md:212–218` 的主控核验是最新施工记录，与独立测试、探针和指纹一致。
- WARNING（记录层）。seq 792 三账仍引用已有坏记录用例，尚未列入新增的 `792-stale-child-bad-record.test.js`。本报告 §1–§2 与归属快照已给出该增量的可运行证据，既有锚点均存在。施工报告第 3 行保留早期未验证提示，最新结果位于第 212–218 行。

## 4 根因归并

**0 个阻断根因。** seq 792 在 running 和 completed 目标轮均定位坏记录并回滚，合法过期从属行仍只做引用校验，不进入写入。原 R3 的父轮去重、最终簇及排序均通过独立反证。R7-1 至 R7-3 均通过，R7-4 完成归并。记录层观察见 §3。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M2_BUILD_REVIEW_SECOND_R7: PASS 3 / FAIL 0
