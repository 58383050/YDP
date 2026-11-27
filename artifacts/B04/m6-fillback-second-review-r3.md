## 结论速览

| 项目 | 结论 |
|---|---|
| I1 | **PASS**：五个既有对象与 r2 候选一致，新增整改报告匹配 |
| I1-B01 | **PASS**：10a—10d 已补齐，取代关系明确 |
| I2 | **FAIL，归 FB-B03**：本轮两次裸 CLI 均 `EPERM`，`EXIT=1` |
| I3 | **PASS**：第 10 项申报以 fix-r4 为权威，旧项已明确被取代 |
| I4 | **PASS**：本轮无接口、结构或判据清单变更 |

独立阻断 **1 项**：FB-B03。本轮未成功写入任何仓库文件。

## 10a—10d 逐项

核对对象：[fix-r4 §1](<D:/program files/tools/codeg-YDP/artifacts/B04/m6-fillback-fix-r4.md:7>) 与 [fillback 正文第 65 行](<D:/program files/tools/codeg-YDP/artifacts/B04/m6-fillback.md:65>)。

| 项 | 申报位置 | 当前正文对应片段 | 结论 |
|---|---|---|---|
| 10a | fix-r4:11 | 整段以“**完整留痕**：`artifacts/B04/evidence/m6-fillback-gate.txt`”起始 | PASS：整段新增已单独申报 |
| 10b | fix-r4:12 | “`export-batch-table` **裸 CLI** 幂等复算” | PASS |
| 10c | fix-r4:13 | `BEFORE=AFTER=89615673c820742c` | PASS |
| 10d | fix-r4:14 | “最新 mtime 早于回填窗口”及“所有计数以 `259/50/6` 为唯一口径” | PASS |

自跑文本核验：

```text
OLD_TIMESTAMP_LINE65 0
OLD_TIMESTAMP_FULL_BODY 0
CURRENT_HASH_LINE65 1
CURRENT_BARE_CLI_LINE65 True
```

fix-r3:22 的原第 10 行仍作为历史记录存在；fix-r4:7 明写“**取代原第 10 行，不是追加**”，:40 再次明确被取代。因此，每项事实只有一套当前有效申报。**I1-B01 闭环。**

## 反向核

复算窗口：`2026-11-15T06:27:04Z—06:29:23Z`。以下六件开工、收工 SHA 与字节均相同，也均匹配本轮候选。

| 对象 | SHA-256[:16]，开工＝收工 | 字节 |
|---|---|---:|
| m6-fillback-fix-r4.md | d5aca36686dd888b | 3450 |
| m6-fillback.md | d5809d8576b6496e | 7736 |
| fill.json | 2c6e3c587c734f0e | 403470 |
| m6-sweep.md | 1c6fa8f2ef9d942a | 62032 |
| rule-table.md | 89615673c820742c | 948027 |
| SCHEDULE.md | a1831751d22df99d | 16722 |

src/tests manifest 两端均为：

```text
COUNT=355 BYTES=23570
SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
```

自写脚本实产：

```text
FILL_KEYS 315
STATUS_COUNTS {"已实现": 259, "待依赖": 50, "未实现": 6}
EMPTY_EVIDENCE []
ROW 314 FILL_STATUS 未实现 TABLE [[141, "未实现"]] MATCH True
ROW 629 FILL_STATUS 未实现 TABLE [[298, "未实现"]] MATCH True
```

正文 `:25`、`:31—33`、`:59`、`:65`、`:83`、`:85` 的现行全表计数一致。`:16` 的 `32/50/6` 是本批 88 行计数；明确标注的历史计数与现值没有混用。

亲自运行校验器：

```text
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 259 / 待依赖 50 / 未实现 6
PASS BATCH-TABLE B04
EXIT=0
```

受审六件的 `git status --porcelain` 两端一致，`EXIT=0`，集合内无额外项。全仓另有既有脏项及历轮报告；不能把全仓状态当成本轮新增清单。

**I2／FB-B03 实跑：**

两次执行 `node tools/export-batch-table.mjs B04`，均得到：

```text
Error: EPERM: operation not permitted, open
'D:\program files\tools\codeg-YDP\artifacts\B04\rule-table.md'
at tools/export-batch-table.mjs:78:1
EXIT1=1
EXIT2=1
```

每次随后读取的文件均为：

```text
SHA256=89615673C820742C802BD8970DD7C3D100D751F839177DBA43738B947E362ADB
BYTES=948027
```

写盘权限拒绝使文件保持原值，本轮未取得成功导出的实产。按本轮要求，**FB-B03 仍未闭环**。

权威导出位置：[export-batch-table.mjs:78](<D:/program files/tools/codeg-YDP/tools/export-batch-table.mjs:78>)。无需修改导出逻辑；转绿需要在允许写入该派生件的执行环境运行：

```powershell
node tools/export-batch-table.mjs B04
$exit1 = $LASTEXITCODE
$sha1 = (Get-FileHash artifacts/B04/rule-table.md -Algorithm SHA256).Hash

node tools/export-batch-table.mjs B04
$exit2 = $LASTEXITCODE
$sha2 = (Get-FileHash artifacts/B04/rule-table.md -Algorithm SHA256).Hash

"EXIT1=$exit1 EXIT2=$exit2 SAME=$($sha1 -eq $sha2)"
```

须取得两个 `EXIT=0`，且两次 SHA 均等于上述完整值。

以下可套用 diff 仅记录本轮未闭环事实，不能替代成功复跑：

```diff
--- a/artifacts/B04/m6-fillback-fix-r4.md
+++ b/artifacts/B04/m6-fillback-fix-r4.md
@@ -35,6 +35,8 @@
 
 ## 4 五项条文（本轮改法为何不违反）
 
+> 本轮二审的只读沙箱中，两次裸 CLI 均在 export-batch-table.mjs:78 写盘时报 EPERM，EXIT1=1、EXIT2=1；当前文件哈希未变。I2／FB-B03 尚缺本轮成功复跑证据，须在允许写入 rule-table.md 的执行环境复跑转绿。
+
 1. **功能完整**：不改任何 seq 终态，账目仍 `259/50/6`。
 2. **模块化**：零代码、零新增层级。
 3. **禁止补丁套补丁**：申报表仍是唯一一处（fix-r3 §1 第 10 行被本表取代，本表指明取代关系），不新增第二套记账机制。
```

## 五项逐条认定

1. **功能完整：本轮未满足。** 申报缺漏已补齐、账目反向核通过；FB-B03 的成功运行证据仍缺。
2. **模块化：PASS。** 零代码改动；自扫白名单代码文件 `338` 件，`>20000 B` 为 `0`。
3. **禁止补丁套补丁：PASS。** 未新增业务实现或记账机制；取代关系明确。
4. **禁止给不存在的东西加判定、校验：PASS。** 本轮只补申报，没有新增接口或校验分支。
5. **必须留下良好的修改空间：PASS。** 第 10 项当前有效申报集中在 fix-r4，正文未再新增申报表。

## 没验证到的

未取得裸 CLI 成功写盘证据；未独立重建 10a 所述历史时间点的完整文件快照，未将其历史时间声明作为通过依据。本轮未重跑 `node --test`、build 或 e2e。

## 沿用 r2 结论

沿用 r2 结论：C1—C7、FB-B01、FB-B02。

SECOND_REVIEW: FAIL/1
