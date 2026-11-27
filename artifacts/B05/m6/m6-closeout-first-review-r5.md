# B05 M6 批次收口登记一审 r5（增量复核）

> 日期：2026-11-23
> 范围：seq 5 记录层更正及收口登记同步
> 判据：项目最高要求第 1 条第一段与第 2 条四子条，限 2026-11-23 放宽裁定。第 3—5 项及记录层散文微瑕记挂账，不阻断本轮。

## 0. 审核对象与指纹

| 对象 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B05/fill.json` | 101947 | `E6A90DD1C6FD4052339FB424B5B15EA160579E270EACDCF478E5B5CD7DCFDA71` |
| `artifacts/B05/rule-table.md` | 177301 | `2AA017F856C20D12D38282981C378133131463BE55BA4060209E769B4A432DCF` |
| `artifacts/B05/m6-stage1-closeout.md` | 6632 | `11E4F183665348E61ECEC7CC71E224555BC881D9AD89779BC5A9D7D0FE0C6525` |
| `artifacts/B05/m6/m6-closeout-second-review-r5.md` | 18243 | `168D0AF26FE3667CE08A44ABE9999A3B92A43CF49615915CF258C02A1B33C239` |

本次没有重跑 `node --test` 或代码 gate。执行范围是记录层增量，审核只读取账目、收口登记、义务原件及承接项。

## 1. E01—E04 逐条实测

### E01：二审 r5 的 F-01 已闭合

**结论：通过。**

`artifacts/B05/fill.json` 的 seq 5 现为：

- `id=G-CAND-05`
- `status=待依赖`
- `depends=["@B06","@B07"]`

其 ev 已按四段分账：

| 原文义务 | 当前证据与归属 | 判定 |
|---|---|---|
| 取消多图 URL 汇总、批量复制、批量导出和普通瀑布流批量下载 | `tests/e2e/waterfall/waterfall.spec.js:107-109` 以「5 无多图URL导出」扫描 `导出`、`多图`、`批量下载`、`批量导出`、`导出链接`，断言零命中 | 已交付 |
| 保留单图点击下载及其他有效单图操作 | `src/web/waterfall/PreviewDialog.vue:151-154` 发出下载请求并给出档位回执，`tests/e2e/waterfall/preview.spec.js:179-190` 断言档位显示、当前图片不前进且对话框不关闭。`src/web/waterfall/WaterfallPage.vue:359-361` 仍为空执行接缝，归 `@B06` | 部分交付，待依赖 |
| 保留作品 ID、标签原站外链和画师主页来源外链 | `tests/unit/waterfall/external-links.test.js:79` 断言无 href 不动作、有 href 以新标签和 `noopener` 打开。`src/web/waterfall/external-links.js:22-57` 是三类外链的唯一构造与动作实现 | 已交付 |
| 保留 GM-150、GM-246 管理资料备份与导出 | `ledger/rules.jsonl:762` 是 GM-150 的手动导出义务，`ledger/rules.jsonl:779` 是 GM-246 的备份内容义务。`ledger/SCHEDULE.md:169` 将 `762-794` 列入 `B07-01`，因此 seq 762/779 均有可解析承接 | 待依赖 |

`ledger/rules.jsonl:5` 的四段原文与上述分账逐项对应。单图下载的承接也已落到正式范围。`ledger/rules.jsonl:708` 要求明确点击后保存原图，`ledger/rules.jsonl:712` 要求不增设批量下载并保留单图下载。`ledger/SCHEDULE.md:145` 将 `708-739` 列入 `B06-01`，覆盖 seq 708/712。

F-01 指出的错误是取消段与保留段合并标为已实现。现账不再把未交付的单图执行体及管理备份／导出计入完成，且两个依赖批次均可解析，缺陷闭合。

### E02：计数与登记同步

**结论：通过，附一项非阻断观察。**

从现行 `fill.json` 独立重算：

```text
ROWS=153 DIST={"已实现":105,"待依赖":34,"不涉及":2,"未实现":12}
```

34 条待依赖的 `depends` 分布为：

```text
["@B06"] 19
["@B06","@B07"] 1
["@B06","@B08"] 3
["@B08"] 3
["@B12"] 2
["@B02"] 1
[] 5
```

五个空值为 695、699、704、705、706，其 ev 已逐条写明具体 @B06 承接点，二审 r5 亦已核对到 `artifacts/B05/m4-build-second-review-r8.md:404`。seq 5 是唯一的 `@B06+@B07` 双依赖行，指向可解析。

`artifacts/B05/m6-stage1-closeout.md:23`、`:29-30` 的终值与实算一致。`artifacts/B05/rule-table.md:14` 的 seq 5 已同步为「待依赖」。登记 §2 的来源行加入二审 r5 的 1 行记录层整改，和本次实际变更相符。

登记 §1 表③对 34 条依赖批次的文字概括仍漏列 `@B02`、`@B12` 和五个结构化空值。该行不涉及 seq 5 的功能判定，结构化账与逐行 ev 完整，按本轮放宽裁定记入观察。

### E03：记录层校验器复跑

**结论：通过。**

审核席独立执行：

```text
node tools/verify-batch-table.mjs B05
PASS T1 行数 — 表 153 / 计划 153
PASS T2 seq 序列 — 153 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 153 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 105 / 待依赖 34 / 不涉及 2 / 未实现 12
PASS BATCH-TABLE B05

node tools/verify-schedule.mjs
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

两次进程退出码均为 0，末行分别为 `PASS BATCH-TABLE B05` 和 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。

### E04：增量范围与代码 gate

**结论：范围符合。**

本轮只核 seq 5 的一行、其四段义务证据、相关依赖承接及登记同步。没有复核其余 152 行，也没有把既有 M1—M5 施工质量或代码 gate 纳入本轮重判。记录层不改变产品代码，按派单要求未重跑全量测试与构建。

## 2. 缺陷

无阻断缺陷。二审 r5 的唯一缺陷 F-01 已通过 `artifacts/B05/fill.json` 的 seq 5 状态、依赖与分段 ev，以及收口登记 §1／§2 的同步更正闭合。

## 3. 观察

- **O-01 依赖批次概括不全。** `artifacts/B05/m6-stage1-closeout.md:23` 写 34 条待依赖指向 `@B06`／`@B07`／`@B08`，实际还含 `@B12` 2 条、`@B02` 1 条及 5 个以 ev 明写承接的空 depends。逐行账和校验器均完整，该散文摘要可后续校正，不阻断。
- **O-02 后续轮次占位符合当前阶段。** `artifacts/B05/m6-stage1-closeout.md:68-70` 的一审 r5、二审 r6、二审 r7 仍为「待派」。本轮报告生成前它们尚无结果，不构成登记失实。

M6_CLOSEOUT_FIRST_REVIEW_R5: PASS/0
