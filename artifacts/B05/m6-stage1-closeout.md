# B05 第一段收口记录（批次收口）

> 日期：2026-11-23　主控汇总，不引用执行方/审核方自报（逐条给证据）。
> 判据：最高要求第 1 条第一段（AGENTS.md「最高要求」段）三项。
> 前置：M1—M5 全部收口（各 M 收口登记见下）。

## 0. M1—M5 收口链汇总

| M | 范围 | 终局审核 | 收口登记 |
|---|---|---|---|
| M1 | 方案 | 二审 r4 `SECOND_REVIEW: PASS/0`（2026-11-15） | `m1-second-review-r4.md` |
| M2 | 施工 25 seq＝13 in/12 partial/0 out | 二审 r13 §2 逐行实跑＋主控亲跑 gate | `m2-stage1-closeout.md` |
| M3 | 方案 v30＋施工 41 seq | 方案终局闸二审全量 r7 `PASS/0`；施工二审全量 r1 `PASS/17` | `m3-closeout.md` |
| M4 | 施工 19 seq（663、690—707） | 二审全量 r8 `PASS/27`（观察非阻断） | `m4-closeout.md` |
| M5 | 施工 30 seq（124/125、675—689、751—761、1041、1068） | b751 二审全量 r4 `PASS/0`；b683 一审 r43 `PASS/0`＋二审 r23 记录层挂账（2026-11-23 放宽裁定，仅本次有效） | `m5-closeout.md` |

## 1. 三项核对

| 项 | 结果 | 证据 |
|---|---|---|
| ① 交付 seq 有可运行证据 | 满足 | M2—M5 各 M rows 交付；M6 欠账核对 41 行**逐行实测**（`m6/rows-m6-sweep.csv`，义务段按 `ledger/rules.jsonl` 原件条目切分，现行代码＋现行用例为准）；`node --test --test-timeout=60000` 全量 1456／1455 pass／**0 fail**／1 skip（执行席 2026-11-23 实跑；一审 r1 亲跑同值，只跑不改） |
| ② gate 全绿 | 满足 | `node --test` 0 fail（同上）；`CODE_COUNT=0`（两份 >20KB 文件为 `SOURCE_RECORD` 登记数据字典 `tag-cn.json`／`pinyin-table.json`，不在钩子扩展名内）；四校验器：`PASS V1–V7`＋`PASS ZERO-READER keys=1214`（2026-11-23 主控亲跑）、`PASS BATCH-TABLE B05`＋`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`（回填后复跑） |
| ③ 未交付项有归属 | 满足 | 账目 153 行全判定：**已实现 92／待依赖 47／未实现 12／不涉及 2**（r7b 整改后终值）。47 待依赖行 depends 指向 `@B02`／`@B06`／`@B07`／`@B08`／`@B12`（依赖点逐行写明承接 seq）；12 未实现行全部跨批。**失效指针 `@B05/Mx` 清零**（depends 字段机检 0 命中） |

## 2. 账目终态

```text
FILL_KEYS 153 TABLE_ROWS 153 EXTRA 0 MISSING 0
COUNTS {"已实现": 92, "待依赖": 47, "未实现": 12, "不涉及": 2}（r7b 整改后）
来源行：M1—M4 回填 95 行＋M5 回填 30 行＋M6 欠账核对重判 41 行＋历次审核整改（一审 r1 3 行、二审 r1 5 行、r3 3 行、r5 1 行）＋sweep2 专项核对 10 行＋r7b 整改 9 行（4/1040→@B02；109/111/114/115→@B08；110→@B06+@B08；112/115→@B12；1041→@B06）
```

`rule-table.md` 由 `export-batch-table.mjs B05` 重导出（153 条，未判定 0）。G 行终态不随本登记判定，随最高要求 1 第二段（B00—B12 全部施工完成后一次性执行）。

## 3. M6 欠账核对（批次收口前置修复）

批次收口前发现：41 行 status=未实现的去向指针指向 `@B05/M2／M4／M5`（已收口的本批里程碑），指针失效。执行席派单 `D:/tmp/b05m6sweep.md`（gate 三判 PASS，pid 65936）逐行实测核对，交付：

- `artifacts/B05/m6/rows-m6-sweep.csv`（41 行终态，无待填）
- `artifacts/B05/m6/report-m6-sweep.md`，末行 `M6_SWEEP: DONE 41 IMPL 32 UNIMPL 9 NA 0`
- 关键差异：2/4/5/6/36/41/43/47/48/51/57/75 由 M4 标签与预览面补齐；643—1073 间 20 行由 M1—M5 实际落地并有现行断言——均属「已落地未记账」，按实际证据补判（最高要求 1 口径）。
- 回填由主控执行（`fill-m6-backfill.cjs`，41 行 loc/ev/status/depends 按 CSV 实测更新，id 不变），回填后 `BATCH-TABLE B05`／`SCHEDULE` PASS。

## 4. 挂账（不阻断，随后续批次或第二段处理）

- M5 二审 r23 记录层微瑕 2 条（S22-1、S23-1）——2026-11-23 放宽裁定范围内，仅本次有效。
- M5 b751 二审 r4 G1—G21 非阻断观察。
- M6 sweep 自报观察项：653 回顶无独立 scrollY 断言、669 勾选集合未逐字段断言（note 列在案，随 @B12 全产品回扫补证）。
- 存量整改 14 条观察（`ledger/legacy-remediation-build-closeout.md`）。
- 二审 r8 §3 观察 O-01—O-05：695/699/704/705/706 的 depends 数组缺项（ev 已逐项写明方向）；110/112 ev 残留整改前摘要、24/38 行号与 14/15 用例名字面漂移；653 独立 scrollY 断言与 669 集合对照待 @B12 回扫；521 取证首轮漏选前序用例（补跑 3/3 通过）；M5 r23 观察编号写法差异。

## 5. 审核链（本登记）

| 轮 | 类型 | 结果 | 报告 |
|---|---|---|---|
| 一审 r1 | 全量 | FAIL/3（F-01 seq 653 无义务断言、F-02 seq 669 证据不承载义务、F-03 seq 85 死指针未清） | `m6/m6-closeout-first-review-r1.md` |
| 整改 r1 | — | 85 补 M4 证据改已实现；653/669 义务段证据缺口改未实现＋@B12；回填后 BATCH-TABLE/SCHEDULE PASS，depends 死指针机检 0 命中 | （本文件 §2/§3 更新，记账更正见 `fill-m6-remediate.cjs` 输出） |
| 一审 r2 | 增量 | PASS/0（F-01—F-03 闭合） | `m6/m6-closeout-first-review-r2.md` |
| 二审 r1 | 全量（收口闸） | FAIL/3（696 应复判已实现；664/1073 义务段缺证据；672/654 同义务分账不一致） | `m6/m6-closeout-second-review-r1.md` |
| 整改 r2 | — | 696 补证判已实现；664/1073 待依赖 @B06；672 未实现 @B12；654 承接点写明。回填后 BATCH-TABLE/SCHEDULE PASS | 本文件 §1/§2 同步更新（`fill-m6-remediate2.cjs`） |
| 一审 r3 | 增量 | PASS/0（二审 r1 三条闭合） | `m6/m6-closeout-first-review-r3.md` |
| 二审 r2 | 增量 | PASS/0 | `m6/m6-closeout-second-review-r2.md` |
| 二审 r3 | 全量（收口闸） | FAIL/2（47/674 DPY 供方段应待依赖 @B06；688 应待依赖 @B06+@B08） | `m6/m6-closeout-second-review-r3.md` |
| 整改 r3 | — | 47/674 待依赖 @B06；688 待依赖 @B06+@B08。回填后 BATCH-TABLE/SCHEDULE PASS | 本文件 §1/§2 同步更新（`fill-m6-remediate3.cjs`） |
| 一审 r4 | 增量 | PASS/0（二审 r3 两条闭合） | `m6/m6-closeout-first-review-r4.md` |
| 二审 r4 | 增量 | PASS/0 | `m6/m6-closeout-second-review-r4.md` |
| 二审 r5 | 全量（终局闸） | FAIL/1（F-01 seq 5 取消段与保留段同记已实现；单图下载执行体空接缝归 @B06、管理备份／导出属 @B07） | `m6/m6-closeout-second-review-r5.md` |
| 整改 r4 | — | seq 5 改待依赖 `["@B06","@B07"]`，ev 保留取消段证据并写明外链／单图下载／管理备份三段归属；回填后 BATCH-TABLE/SCHEDULE PASS（105/34/12/2） | 本文件 §1/§2 同步更新（`fill-m6-remediate4.cjs`） |
| 一审 r5 | 增量 | PASS/0（F-01 闭合；独立复算 105/34/12/2；另记挂账：§1 表③ 未逐批列 34 条依赖批次） | `m6/m6-closeout-first-review-r5.md` |
| 二审 r6 | 全量（终局闸） | FAIL/4（seq 20 下载与原始格式保留段、seq 130 下载任务直达、seq 110 F13 右侧通知、seq 464／5 画师主页快捷跳转——同为「保留段由他批交付但整行记已实现」） | `m6/m6-closeout-second-review-r6.md` |
| 专项核对 | — | 同模式集中核对 13 行（`5,4,6,19,20,24,57,106,110,112,130,464,521`），执行席派单 `D:/tmp/b05m6sweep2.md`（gate 三判 PASS，pid 43924）交付 `m6/rows-m6-sweep2.csv`＋`report-m6-sweep2.md`（末行 `M6_SWEEP2: DONE 13 IMPL 3 DEP 10 UNIMPL 0`）；回填 10 行后 BATCH-TABLE／SCHEDULE PASS（96/43/12/2）。越界核对：`src/**`、`tests/**` 近 90 分钟零写入；5 张 B03 截图被浏览器复跑重写（统计性产物，不动） | — |
| 二审 r7 | 全量（终局闸） | FAIL/5（F-01 标签来源供需 4/1040；F-02 F13 通知 109/111/114/115；F-03 顶栏下载 110；F-04 勾选后视图未重建 111/112/115；F-05 整轮相似供方 1041）。首轮会话 Rust OOM 崩溃，半成品 `-r7.md` 无结论且被占用不可删，结论以 `-r7b.md` 为准（新会话） | `m6/m6-closeout-second-review-r7b.md` |
| 整改 r5 | — | 9 行条目补依赖（4/1040→@B02；109/111/114/115→@B08；110→@B06+@B08；112/115→@B12；1041→@B06）；回填后 BATCH-TABLE/SCHEDULE PASS（92/47/12/2） | 本文件 §1/§2 同步更新（`fill-m6-sweep3.cjs`） |
| 二审 r8 | 全量（终局闸） | **PASS/0**（9 行整改证据与承接核实；153 行 92/47/12/2；Node 1455 pass／0 fail／1 skip；四校验器 PASS；CODE_COUNT=0） | `m6/m6-closeout-second-review-r8.md` |

STAGE1_CLOSEOUT: B05 PASS
