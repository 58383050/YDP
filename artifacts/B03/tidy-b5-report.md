# tidy 整改 B5 批执行报告（S6 AGENTS.md 收口）

- 执行席：r275-b03-exec2（WB国内2 HY4 续办会话）；日期：2026-11-07。
- 方案：`artifacts/B03/tidy-remediation-plan.md` v1.6（§6.1 / §6.2）。
- 开工 HEAD：`aaf9a3b762e199619dba238e039ed76bc0e56f9d`（收工未变）。
- 改前快照留档：`D:/tmp/b03r7-exec-k1/b5-agents-pre.md`、`b5-ledger-readme-pre.md`（供逐字比对与回滚参照）。

## 一、行数

- 压缩前：**153 行**（SHA256 `b14348be6305e9a9d0db38fc04c1aa2f33e414581cffe289eb5e4061e0c1274f`）。
- 压缩后：**98 行**（`awk 'END{print NR}'` 实测；≤100 达标；SHA256 前 16 `419a3a1336e36c96`，UTF-8 无 BOM / LF）。
- 压缩手法：§6.1 预算表收并（状态段 5→2、§0 6→2、§7.1 18→3 里程碑、§7.3 13→1 路标、§7.4 4→1）+ 移出三项（§三）+ 去节间空行（标题后空行，markdown 语义零变化）。**文字判定内容零删改**（§二逐字比对佐证）。
- 中间过程登记：首轮重写后实测 117 行 > 硬上限，二轮去标题后空行至 98 行；全程未动任何权威条款文字。

## 二、逐字比对（脚本比对，去空白后全文比对，换行重排不算改字）

| 段 | 结果 |
|---|---|
| 最高要求五项 + 「功能完整与第 2—5 项并列」段（原 :3—13） | **PASS** |
| §2 权威顺序 1—6 + 「不可作为施工指令」+「禁重问」（原 :39—52） | **PASS** |
| §3 禁止事项 5 条（原 :54—61） | **PASS** |
| §4 重做协议 1—6（含「原件没写的才叫选择」，原 :63—71） | **PASS** |
| §5「派单一律带五项原文」条（原 :85—88，判定内容） | **PASS** |
| §6 验证入口判定句「规则与哈希校验通过不等于…」（原 :102） | **PASS** |
| 移出：席位按顺序消耗全文（原 :77—81 → ledger/README.md） | **PASS** |
| 移出：重审触发线全文（原 :89—93 → ledger/README.md） | **PASS** |
| 移出：§7.1 已完成清单明细（原 :108—123 → ledger/README.md） | **PASS** |

**ALL-VERBATIM: True**（9/9；比对脚本逻辑与输出随报告节末留痕于执行席工作区 `b3-*` 同级目录）。

## 三、移出内容清单（ledger/README.md 新增「协作细则」段，+37 行）

1. **席位按顺序消耗**（2026-11-06 用户裁定全文，原 :77—81）——AGENTS.md §5 压为 1 行要点 + 路标。
2. **重审触发线**（记录层/内容层判定全文，原 :89—93）——AGENTS.md §5 压为 1 行要点 + 路标。
3. **已完成清单明细**（原 §7.1 全部 10 条明细，:108—123，标注「截至 tidy B5 前快照」）——AGENTS.md §7.1 压为 3 行里程碑指针。

AGENTS.md 留路标 1 行（§8 末）：「协作细则（席位顺序消耗全文、重审触发线全文、已完成清单明细）：`ledger/README.md`「协作细则」段」。**未新建文件**。

## 四、规则表（新增 §8，Q9）

表头 `| 规则 | 由什么拦住 |`（全文恰 1 命中）+ 5 行：

| 规则 | 由什么拦住 |
|---|---|
| 功能完整 | `verify-schedule.mjs` / `verify-batch-table.mjs` 覆盖性校验 + 四条命令计数 |
| 模块化 | 领域可脱离 UI 的单元/集成测试（`node --test`） |
| 禁止补丁套补丁 | 一审逐条对原件核对 |
| 禁止给不存在的东西加判定 | `verify-readers.mjs` 零读者键阻断 |
| 必须留下良好的修改空间 | 精修表 / 单一表示核对（一审人工核） |

只写「由什么拦住」，未复述规则正文。

## 五、验收结果（§6.2）

| 项 | 结果 |
|---|---|
| 行数 ≤100 | ✅ 实测 **98** |
| 规则表表头 / 路标行 | 各恰 1 命中 |
| 逐字比对 | 9/9 PASS（§二） |
| verify-batch-plan / schedule / batch-table | PASS V1–V7 / PASS SCHEDULE（55 项 / 1120 条）/ PASS BATCH-TABLE B03 |
| verify-readers | **PASS ZERO-READER keys=308** |
| vite build | exit 0（`b5-build.log`） |
| node --test | **276 pass / 0 fail**（`b5-node.log`） |
| e2e buttons 两份 / smoke | **20 passed** / **1 passed**（`b5-buttons.log` / `b5-smoke.log`，PowerShell 原生环境） |
| git diff 本批 | 仅 `AGENTS.md`（−90/+38 含表格重排）+ `ledger/README.md`（+37）；B3 加的 §7.2 verify-readers 两行**保留**（并入 §6 代码块第 5 行与括注）；工作区其余 18 个 tracked 变更均为 B1—B4 已验收既有未提交改动，本批零触碰 |
| seq 覆盖 | `ledger/rules.jsonl`、`BATCH_PLAN.*`、`fill.json`、验收矩阵零改动（git status 无对应条目） |

## 六、五项最高要求逐条表态

1. **功能完整：不违反。** 判据是功能性条款完整（9 段逐字 PASS）+ 校验 PASS + 四条命令全绿——全部成立；98 行只是结果。verify×4 与 276/20/1 计数零变化，seq 覆盖零变动。
2. **模块化：不违反。** 纯文档分层调整：协作细则一处存放（ledger/README.md，本就是 §1 分区表中的指针载体）、AGENTS.md 一处路标；无代码无依赖变化。
3. **禁止补丁套补丁：不违反。** 无「旧文档 + 新文档」双轨：移出段从 AGENTS.md 删除、唯一存在于 ledger/README.md；里程碑与明细不再两处重复表示。
4. **禁止给不存在的东西加判定：不违反。** 只加规则表 5 行与路标行（prove-it §S6 明确要求），无新校验面、无新公开面；规则表只指认既有拦截机制，不新设判定。
5. **良好修改空间：不违反。** 改协作细则只动 ledger/README.md 一处；AGENTS.md 各节职责单一（§5 协作 / §6 验证 / §7 交接 / §8 规则表）；权威条款逐字保留使后续比对基线稳定。

## 七、留痕

- 日志：`artifacts/B03/b5-build.log`、`b5-node.log`、`b5-buttons.log`、`b5-smoke.log`（UTF-8 无 BOM / LF；*.log 不入库）。
- 快照：`D:/tmp/b03r7-exec-k1/b5-agents-pre.md`、`b5-ledger-readme-pre.md`（回滚亦可 `git restore AGENTS.md ledger/README.md`，HEAD 有历史）。
- 收工 git：HEAD 未变；tracked M×18 + D×4（B1—B5 累计，本批 +AGENTS.md/ledger/README.md 两项）；untracked×35。
