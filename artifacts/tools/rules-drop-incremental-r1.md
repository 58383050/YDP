# 去除增量审核设定 — 执行报告（r1）

任务：按 `D:/tmp/rules-drop-incremental.md` 的 A1—C2 逐处执行（用户 2026-11-24 裁定）。

## 执行清单（11/11）

| 编号 | 文件 | 状态 |
|---|---|---|
| A1 | `AGENTS.md` | 已完成 |
| A2 | `AGENTS.md` | 已完成 |
| A3 | `AGENTS.md` | 已完成（执行时已等于新文，未重复改写） |
| B1 | `PLAYBOOK.md` | 已完成 |
| B2 | `PLAYBOOK.md` | 已完成 |
| B3 | `PLAYBOOK.md` | 已完成 |
| B4 | `PLAYBOOK.md` | 已完成 |
| B5 | `PLAYBOOK.md` | 已完成 |
| B6 | `PLAYBOOK.md` | 已完成 |
| C1 | `ledger/README.md` | 已完成 |
| C2 | `ledger/README.md` | 已完成 |

工作树在本单开始前已含同主题前序未提交改动；本单只归一上述 11 处区段，未改清单外文字。

## 逐处回读

以下为 `node` 唯一性扫描原始输出（每个新文 `count=1`）：

```text
A1 | AGENTS.md:8 | chars=12 | HEAD40=（一审、二审每轮均须判； | TAIL40=（一审、二审每轮均须判；
A2 | AGENTS.md:89 | chars=469 | HEAD40=- **全量审核（用户 2026-11-24 裁定，取代 2026-11-16「 | TAIL40=改动项与未改动项之间的联动」**（跨层对账＋消费端反证），这是全量链的核心判据。
A3 | AGENTS.md:135 | chars=6 | HEAD40=（每轮均判； | TAIL40=（每轮均判；
B1 | PLAYBOOK.md:193 | chars=92 | HEAD40=- 已发出的缩水单**不打断在跑进程**：缺口由该链下一轮（一审全量／二审全量） | TAIL40=单须写明「上一轮判定口径缺四子条细则，本轮按 AGENTS 原文全量核结构项」。
B2 | PLAYBOOK.md:205 | chars=403 | HEAD40=**Why**：2026-11-21 B05 M5「重排事实」连续三轮被判（二审 | TAIL40=片对象），能自己给自己发绿灯。所以方向判定**只能主控做**，不能外包给审核席。
B3 | PLAYBOOK.md:221 | chars=105 | HEAD40=- **一审**：每轮对全部 FAIL 归因，必答一项——**本次改动修的是根因 | TAIL40=轮改动触及的层；怀疑根因在别层时写「疑似在 X 层，需二审核」，不自行展开全仓。
B4 | PLAYBOOK.md:228 | chars=52 | HEAD40=- 一审、二审派单「要判的」均固定含本条；一审不得以「只判本轮改动」为由跳过归因 | TAIL40=的」均固定含本条；一审不得以「只判本轮改动」为由跳过归因，但也不得越界全仓展开。
B5 | PLAYBOOK.md:404 | chars=89 | HEAD40=2. **报告首行固定格式**（便于机检）：一审 `FIRST_REVIEW_F | TAIL40=/<n>`；二审 `SECOND_REVIEW_FULL: PASS/<n>`。
B6 | PLAYBOOK.md:416 | chars=150 | HEAD40=- 任一任务、任一轮次：一审全量 → PASS → 二审全量 → PASS →  | TAIL40= **只有二审全量 PASS 才算收口**；任何单轮 PASS 都不是收口依据。
C1 | ledger/README.md:111 | chars=67 | HEAD40=- **续会话的本轮指令**：首句写明本轮变化（候选新哈希、上轮阻断清单、只核哪 | TAIL40=哈希、上轮阻断清单、只核哪些项），并要求其先读自己上一轮报告，避免重复通读全文。
C2 | ledger/README.md:116 | chars=965 | HEAD40=### 全量审核矩阵（用户 2026-11-24 裁定，取代 2026-11-1 | TAIL40=据面看不见这类问题；全量单轮成本与 resume 的增量轮同量级，链型步数减半。
```

旧锚点缺席核验（`0`＝未残留）：

```text
A1 old=0
A2 old=0
A3 old=0
B1 old=0
B2 old=0
B3 old=0
B4 old=0
B5 old=0
B6 old=0
C1 old=0
C2 old=0
```

清单新文逐字比对（从 `rules-drop-incremental.md` 提取对应新文块）：

```text
A1_EXACT=true
A2_EXACT=true
A3_EXACT=true
B1_EXACT=true
B2_EXACT=true
B3_EXACT=true
B4_EXACT=true
B5_EXACT=true
B6_EXACT=true
C1_EXACT=true
C2_EXACT=true
```

## 残留扫描

命令：`grep -n 增量 AGENTS.md PLAYBOOK.md ledger/README.md`。命中 7 行，逐行归类如下；**遗漏＝0**。

- `AGENTS.md:27`：历史状态记录（D 节允许）。
- `AGENTS.md:89`：A2 指定新文（含“取代”说明与 B06 M1 实测依据）。
- `AGENTS.md:121`：历史状态记录（D 节允许）。
- `ledger/README.md:116`：C2 指定新文（标题引用旧称）。
- `ledger/README.md:118`：C2 指定新文（“不再设增量轮”）。
- `ledger/README.md:125`：C2 指定新文（“原增量二审四项”）。
- `ledger/README.md:135`：C2 指定新文（Why 段历史实测）。
- `PLAYBOOK.md`：0 命中。

## 机检

```text
$ node tools/check-dispatch.mjs --emit D:/tmp/head-after.md
OK D:/tmp/head-after.md (11 lines)

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B06
PASS BATCH-TABLE B06

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=1326

$ git status --short AGENTS.md PLAYBOOK.md ledger/README.md
 M AGENTS.md
 M PLAYBOOK.md
 M ledger/README.md
```

本单报告为唯一新增未跟踪文件：`artifacts/tools/rules-drop-incremental-r1.md`。

RULES_DROP_INCREMENTAL: DONE 11/11 / MISS 0
