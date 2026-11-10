# HANDOFF.md — 主控交接

> 交接时间：**2026-11-10 16:20**（本地）
> 交接原因：更换主控。
> 接手必读顺序：`AGENTS.md`（工程规则）→ **`PLAYBOOK.md`（怎么干活，尤其 §2 自动推进）** → 本文件（当前在哪、下一步做什么）→ `ledger/BATCH_PLAN.md` §2/§6/§8 → `artifacts/` 最新报告。

---

## 0. 最新在途（2026-11-10 22:46 出门前快照，覆盖 §0 其余小节与 §2.1）

**B03 记账已冻结；当前在跑：拆分 7 个超 20 KB 文件（cn1，PID 32872，`D:/tmp/split20k.out`，会话 `--session r275-split20k`，派单 `D:/tmp/split20k.md`）。**

### 0.1 冻结（用户 2026-11-10 裁定）

链到二审 r5 `FAIL/6` 后，整改 r9 执行到「8 行改判＋台账 185/481＋492/493 收窄」即被叫停冻结。冻结记录：**`artifacts/B03/M7-FREEZE.md`**（含四件哈希、账目、已完成／未完成项、后续口径）。

| 口径 | 已实现 | 待依赖 | 未实现 | 合计 |
|---|---:|---:|---:|---:|
| B03 G 行 | **50** | **19** | **52** | 121 |
| fill／rule-table | 80 | 34 | 82 | 196 |

四件（冻结时点，主控已实核）：CSV 373828 `6a2e10ba…ad3411`；fill 349866 `5f768b8c…814f03`；rule-table 519026 `47ba749f…bd83`；report 53320 `d40ec7f8…6f79a16`（报告未改，仍无 r9 节、`:60` 指 r6，以冻结记录为准）。机检：四校验器 PASS、rule-table identical=true、`src/tests` 守恒 96 行、`>20000 B` = 7。

**冻结不是收口**：按新判据（见 §0.0b）B03 第一段收口尚未成立——gate 项 `>20000 B` count=7，待拆分完成；①③ 已满足。

### 0.0b 收口判据已改（用户 2026-11-10 裁定，取代 2026-11-08 版）

原文落在 `AGENTS.md` 最高要求 1 与「收口判据」段，此处只记指针与差异：

- **旧**：每批判收口时本批 G 行必须逐行勾满（实现位置／证据／状态三项齐），勾不满即未收口。
- **新**：分两段。**第一段 批次收口**＝本批交付 seq 有可运行证据 ＋ gate 全绿（`node --test` 0 fail、size count=0、四条校验器 PASS）＋ 未交付 seq 有归属（`@Bxx` 或本批欠账）；**未交付项清零不是条件**，`待依赖` 是归属指针不是阻断项。**第二段 终局勾选**＝B00—B12 全部施工完成后对 536 G 行＋19 后发行一次性判终态，只认可运行证据（测试名／`命令+输出`／`文件:行`），散文不算；脚本扫缺口 → 人只判义务段切分 → 一审 → 二审。
- 同步改到位的活文档：`AGENTS.md`（最高要求 1、收口判据、§7.1 状态段、§7.2 每 M 出口、§8 表）、`ledger/SCHEDULE.md`（§1 尾、§2、§6 尾）、`ledger/BATCH_PLAN.md` §6 开头、`PLAYBOOK.md` §7。
- **改后机检**：`verify-batch-plan` PASS V1–V7、`verify-schedule` PASS（55 项／1120 条／后发 19）、`verify-batch-table B03` PASS。`artifacts/` 下历史报告中的旧口径表述不动（证据只增不改）。
- **效果**：B03 不再需要继续逐行整改；拆分完成＋`node --test` 0 fail 即 B03 第一段收口，随后进 B04 M1。

### 0.2 当前任务：拆分已两审 PASS 并入库 → B04 M1 在跑

**拆分链路（全部闭环）**：施工（cn2 `r275-split20k3`）→ 一审 r1 PASS/0 → 二审 r1 **FAIL/1**（SPLIT-SR1-E01：83 passed 跑在拆前构建）→ 整改 r1（cn2 **resume** 同一施工会话，err 首行 `mode=exec resume session=r275-split20k3`）→ 一审 r2 **PASS/0**（八项全 PASS）→ 二审 r2 **PASS/0**（E01 关闭，同一 codex 会话 `01a1c645-…` 续）。

**整改 r1 内容**（`artifacts/B03/split20k-remediation-r1.md` 8051 B / `F511291E…`）：零代码改动；同轮重建 `dist/web/assets/index-BOIZxSma.js` 216922 B（mtime 00:49:54，晚于全部被拆源码），`PanelList`/`scrollerRect`/`focusArtist` 计数 3/2/2，同轮 e2e `83 passed (38.0s)`；勘误 plan`:92`「18」→ 22（表 21 + 漏列 `artist-panel-model.test.js`）。

**报告清单**：`split20k-plan.md` 10158 `6E884354…`；`split20k-report.md` 8442 `0E8F8EE0…`；`split-first-review-r1.md` 16223 `E14C627D…`；`split-first-review-r2.md` 20411 `DD53F593…`；`split-second-review-r1.md` 6615 `56CE3642…`；`split-second-review-r2.md` 5704 `09367D91…`。

**已入库**：commit `3d4b107`（800 files / 171603 insertions / 1435 deletions），tag **`g4-trunk-2026-11-11`**。pre-commit 体积钩子通过（count=0）。`git status` 仅剩 `?? test-results/`。

**一处非阻断瑕疵已修**：`split-second-review-r1.md` 初版落盘时 UTF-8 被按 GBK 二次解码，全文乱码（一审 r2 观察项 O4 记录）。已用 `D:/tmp/split-sr1.last` 原样重落盘为 UTF-8（8341 → 6615 B，正文未改），损坏副本留 `D:/tmp/split-second-review-r1.corrupt.bak`。二审 r2 已确认编码修复与派单哈希一致。**后续所有 codex 报告落盘一律走 `D:/tmp/save-sr2.cjs` 的 UTF-8 写法，禁用 `Get-Content -Raw` + `WriteAllText`。**

**B04 M1 首次派发失败（2026-11-11 02:46，已定因，已修）**

- 事实：cn2 席位 PID 43800、会话 `r275-b04-m1`，跑了 90 分钟，`out=0`、`git status -- src/ tests/` = **0 行**，工作区零改动。
- 死因（err 原文）：`[wb-direct] spawn error: Error: spawnSync ... ETIMEDOUT` —— 派发时 `--timeout 5400000`（90 分钟），wb-direct 的 `spawnSync` 到点自杀，超时路径丢弃 stdout（所以 `out=0` 不代表没干活，也不代表有产出）。
- **根因（主控自己的错）**：执行 agent 读了本文件的 §0.2，看到「轮询（前台）：`$env:PIDWATCH=43800; node D:/tmp/relaypoll.cjs 100 D:/tmp/b04m1.out`」，把**主控的监控动作**误当成自己的任务，从约第 20 轮起改为轮询自己的 PID，直到被 spawnSync 超时杀掉。会话 jsonl 末条 `function_call` 的 reasoning 原文即 `CPU growing (27.4s), memory stable. Alive and working. Continue polling. It's been ~84 min...`——这是执行 agent 在监控自己。
- 修法三条：① 派单显式禁止执行 agent 读 `HANDOFF.md`/`PLAYBOOK.md`、禁止轮询/监视 PID；② 派发 `--timeout` 提到 **14400000**（4 小时），避免真施工被 90 分钟砍断；③ 本节以下「轮询」字样一律视为**主控专用**，不构成执行方指令。

**B04 M1 在跑（第二轮，cn1）**：席位 workbuddy-cn1，会话 `r275-b04-m1b`，派单 `D:/tmp/b04m1b.md`，产物 `D:/tmp/b04m1b.out`，预期证据 `artifacts/B04/evidence/m1-node.txt` + 交付报告。

**B04 M1 施工已完成（cn1 `r275-b04-m1b`，370 turns / 2730 s / `success` / 无权限拒绝），一审 r1 在跑**

产物：`src/server/db/migrations/010_crawl.sql`(3742) + `src/server/crawl/` 8 件（repository 9606 / engine 7717 / gates 4573 / scheduler 4264 / rounds 2201 / queue 1470 / routes 1306 / scope 917）+ 10 个测试文件；改动既有 3 处（`src/server/main.js` 装配、`egress-whitelist.test.js` 白名单 +1、`tests/integration/server/db.test.js` 表清单）。
报告 `artifacts/B04/m1-report.md`（14033 B / `D8BEC4FD…`，30 行 seq 落点表 + 五项自证 + **9 条未完成项**）；证据 `artifacts/B04/evidence/m1-node.txt`（87506 B / `4C464014…`）。

主控独立自核：`node --test` **693 / 692 pass / 0 fail / 1 skip**（施工方报 602 是因只跑 unit+integration glob，差 91 个既有用例，fail 均 0）；`>20000 B` **count=0**；四校验器 PASS（V1–V7 / SCHEDULE 55-1120-19 / BATCH-TABLE B04 / ZERO-READER **634**）；`git status -uall -- src/ tests/` **22 行**（19 新增 + 3 改动）。

**报告 §5 第 1 条是待裁定项**（施工方自己提出）：`crawl/engine.js` 未在 `main.js` 构造，因其相似检索/封面缓存被调方 pairs 属 B05/B06，按第 4 项不为缺席被调方造 stub。一审须判这是否成立。

**B04 M1 一审 r1 = FAIL/3（已实测确认三条全成立），整改 r1 在跑（cn1 resume `r275-b04-m1b`，PID 27888）**

一审报告 `artifacts/B04/m1-first-review-r1.md`（30356 B，`FINAL: FAIL/3`）。30 行逐条判：**成立 21 / 归属合理 6 / 不成立 3（626、632、1033）**。三条阻断：

| 编号 | 实质 | 主控实核 |
|---|---|---|
| **B1** 记账与实体不符（要求 1） | `createEngine`（engine.js:8）／`createGates`（gates.js:9）全 `src/` 只有定义无生产调用，`runTasks`／`enqueueRescan` 无触发源；报告 §2/§4 却记成「30/30 逐条有落点与用例」，违反方案 `§10.4 L707`「B05/B06 本体未交付则 (b) 不成立，只能判未实现，不得因编排落地改判、不预支」 | ✅ `main.js:198-199` 原文「本 M 不构造 engine」；`rescan-queue.test.js:106/113` 两次手工 `engine.enqueueRescan()` 才驱动出 626 结果 |
| **B2** 第 4 项辩护方向反了（要求 4） | 报告 §5-1 用「不为缺席造 stub」为 engine 未构造辩护；但第 4 项禁的是「放进无调用方公开面」，`createEngine`/`createGates` 本身就是这种面 | ✅ 同上 |
| **B3** 调用点缺位＋散文填充 | 方案 §3.3 L127（engine→http-get）登记与事实分离；L131（queue→engine#enqueueRescan）无代码；`queue.js:5-7` 头注声称该方向但 `submit`/`recover` 从不调 engine | ✅ `queue.js` 全文 23 行，仅 `submit`→`repository.enqueueRescan`、`recover`→改状态 |

整改 r1 派单 `D:/tmp/b04m1-fix1.md`：只准改 `m1-report.md`、`queue.js` 头注、`rescan-queue.test.js` 用例名/注释（**断言不许删弱、实现逻辑不许动**），§2 逐行改判为 已实现／未实现（欠账）／待依赖 @Bxx 三态，§4-1 计数如实，§5-1 改成「功能缺口＋归属」，并给欠账清单。方案文件不动（已两审 PASS）。

**B04 M1 整改 r1 已完成 → 一审 r2 在跑（intl1 resume `r275-b04-m1-review1`，PID 44716）**

整改报告 `artifacts/B04/m1-remediation-r1.md`（10367 B / `416BAE17…0B2A`，`FINAL: 3/3 已改`）。三处改动经主控实核：

| 项 | 实核结果 |
|---|---|
| B1 | `m1-report.md` §2 表头已加「判定（整改 r1/B1）」列，30 行逐行判定（脚本统计：已实现 21 / 未实现（欠账）2 / 待依赖 7）；§4-1 计数一致；§3 已改为「unit+integration 子集 602 例，裸 `node --test` 693 例」 |
| B2 | §5-1 已改为「engine 生产接线未落地＝本 M 功能欠账，不是合规选择」，归属 B05/B06 组合根，第 4 项降为「修法形态说明，不作合规依据」 |
| B3 | `queue.js:5—8` 头注已如实（「本文件不调用 engine」）；626/632 用例名改为「增量进行中不启动；完成后由调用方 kick 才按队列执行」；欠账清单登记 §3.3 L127/L131 两处缺口；方案文件未动 |

**主控自核发现一个待一审判定的点（已列入一审 r2 必判项 4）**：整改把 7 行标「待依赖」，但 `BATCH_PLAN.md §6.1` 判定分支 D 明写「(b)『本批已有可运行交付（有生产调用链）』不成立时**不得**写『待依赖』，只能『未实现』」。主控初判：`625` 有 `main.js` 路由装配，疑 (b) 成立；`618/622/629`（报告自述「本 M 无该条义务段交付」）、`630/635/1033`（承载符号 engine/gates 无生产调用方）疑 (b) 不成立；`1033` 整改报告自己写「(b) 判未实现」却仍标待依赖，自相矛盾。由一审独立裁决，不预设。

gate 复跑（主控）：size **0**、`node --test` **693 / 692 pass / 0 fail / 1 skip**（9564 ms）、四校验器 PASS、`git status -uall` 22 行。

**B04 M1 一审 r2 = FAIL/3（B2/B3 已关闭，B1 仍未关闭）→ 整改 r2 在跑（cn1 resume `r275-b04-m1b`，PID 40092）**

一审 r2 报告 `artifacts/B04/m1-first-review-r2.md`（22701 B，`FINAL: FAIL/3`）。三条阻断（主控已核）：

| 编号 | 实质 | 改法 |
|---|---|---|
| **阻断 1** | 5 行「待依赖」无生产调用链（`createEngine`/`createGates` 在 `src/` 除定义 0 命中），按 `BATCH_PLAN.md:219` **(b) 不成立不得写待依赖，只能未实现**；`:247` 部分段未交付整行判未实现。涉 618/622/629/630/635 | 5 行改判「未实现（欠账）」；**625 保留待依赖**（有真实链 `main.js:239`→`routes.js:10/23`→`queue.js:13`→`repository.js:172`） |
| **阻断 2** | 1033 行状态写「待依赖」、行内又写「(b) 判未实现」，互斥 | 整行改判「未实现（欠账）」；上轮报告只可追加勘误段，不改原文 |
| **阻断 3** | `m1-report.md:93`（§4-4）用「engine/repository/gates 全部被测试与互相调用」充当「各有调用方」；`main.js:199` 注释仍以「最高要求 4」为「不构造 engine」背书——与 §5-1 已改判的「功能欠账」互斥 | §4-4 改写为「不以第 4 项自证覆盖」；`main.js:199` 仅改注释 |

改判后目标计数：**已实现 21 / 未实现（欠账）8（618、622、626、629、630、632、635、1033）/ 待依赖 1（625）**。必须同步 §2 判定列、§4-1、§5、整改报告计数表与欠账清单（三列口径：源 seq｜目标 seq｜最终验收证据所在批）。

> **【主控专用】** 当前在跑：一审 r5（`workbuddy-intl1`，**resume** `r275-b04-m1-review1`），轮询 `$env:PIDWATCH=26532; node D:/tmp/relaypoll.cjs 285 D:/tmp/b04m1rev5.out`。执行 Agent 读到本行请忽略。
**环境硬限制**：单次工具调用 ≤10 分钟；长任务靠「前台 100s—280s 一轮、连续发」把主控 turn 拉长。`wb-direct --print` 模式下 `out` 在整体结束前恒为 0，判活看子进程 CPU/内存 + 会话 jsonl 是否增长。

**B04 M1 审核链实况（2026-11-11 05:2x）**

- 施工：cn1 `r275-b04-m1b`（create）→ 一审 r1 FAIL/3 → 整改 r1（resume）→ 一审 r2 FAIL/3 → 整改 r2（resume）→ 一审 r3 FAIL/1（N1 锚点漂移）→ 整改 r3（resume，仅改报告锚点为符号字面）→ 一审 r4 **PASS/0** → 二审 r1 **FAIL/5**（codex 会话 `01a1c742-bf94-7823-b90e-face0571c888`）→ 整改 r4（resume，代码＋记账）→ 一审 r5（在跑）。
- 二审 r1 五条阻断：E01「机制类豁免」违反 `BATCH_PLAN.md:218/:247`（已删豁免，三十行重判为 **3 已实现 / 26 未实现 / 1 待依赖**）；E02 `isManaged` 双实现（已改生产消费 `scope.isManaged`）；E03 revisited 早退致相似度失败作品永不重试（Engine 已改，新增 `repository.hasSuccessfulPairReceipt` 只读查询）；E04 让位任务不在同一 `runTasks` 内接续（已改，`resumeYielded()` 移入循环）；E05 `crawlStartup.register()` 2 命中（已改三条 `grep -c`=1 的符号锚点）。
- 整改 r4 后主控自核：`node --test` **695/694 pass/0 fail/1 skip**、`playwright` **83 passed**、`>20000 B` **0**、四校验器 PASS（ZERO-READER keys=**635**）、`git status -uall -- src/ tests/` **22 行**、`main.js` 15511 B `68C6E712…1083`。
- 记账出口（M1 二审 PASS 后执行）：30 条 seq 按 3/26/1 回填 fill／CSV／rule-table；26 条未实现逐条登记去向（组合根 B05/B06、UI M4、日志 M2、分派接缝 M3）。
- 拆分会话链已闭环入库：commit `3d4b107`，tag `g4-trunk-2026-11-11`。

---

## 0.0 旧记录（19:00 时点，已被上一节取代）


**B03 M7 记账链已走到：整改 r6（系统清账）在跑，PID 22316，产物 `D:/tmp/b03m7Fix6.out`，会话 `--session r275-b03-fillback-m7`。**

链路实况（本轮会话）：一审 r5 **PASS/0** → 二审 r2 **FAIL/3** → 整改 r5（改 SUP-13 计数、526、127/129）→ 一审 r6 **PASS/0** → 二审 r3 **FAIL/4** → 整改 r6（四条 + 121 行系统清账）。

二审 r3 四条（主控已逐条实核成立）：
- `M7S3-E01` rule-table 与 fill 七格不逐字等 —— 根因是 `tools/export-batch-table.mjs:64` 的派生文件未重导出，修法是跑导出器，**禁止手改**。
- `M7S3-E02` G-CAND-14（seq 10）仍以不可达的 identify→confirm 链判待依赖。
- `M7S3-E03` G-CAND-128（seq 121）+ 引用 1006 漏暗色缺段（与 127/129 同型）。
- `M7S3-E04` G-CAND-497（seq 476）判已实现，但 `societies.js:66-72` leave 只调 `setRelationEnded`、`repository.js:363-364` 只改 status/ended_at，退出证据未落库。

**当前候选（整改 r5 终态，一审 r6 复核未变）**

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 285797 | `a81e060050b2922dd0c6d23659ee02dd3a63cbe16e1279b0688edb1777e1db0d` |
| `artifacts/B03/fill.json` | 340827 | `bf3d779935921576d4ec47b9ba8c40f4d1355fa33d47d8ee55d37ba6004bef2b` |
| `artifacts/B03/rule-table.md` | 509640 | `0cd36de70de0a33c631819e1f4a0b4851ce3cf7c59d49f20c139e48a4b71e121` |
| `artifacts/B03/fillback-m7-report.md` | 45238 | `0f0c5d31cde65a341ccd51113fb3d0d1a340c497c9f9399485754c0eb6bbea96` |

（报告另有自哈希口径：载荷 45101 B / `ad1b2c8f53b90d046f81377e0136696e7bb897ee8aa2e21870288f66fa927b14`。整改 r6 会再次变动全部四件。）

一审 r6 后计数：B03 121 = 63/23/35；fill 196 = 93/39/64；四校验器 PASS；size count=7；`git status src/tests` 96 行。

**轮询**：`$env:PIDWATCH=22316; node D:/tmp/pollsize.cjs 300 D:/tmp/b03m7Fix6.out`。
**整改 r6 出来后**：主控自核（哈希/计数/锚点/导出器一致性）→ 派一审 r7（intl4，续 `r275-b03-m7-review1`）→ PASS 后派二审 r4（codex 续 `01a1c486-2d64-7032-8372-df6e58306e49`，派单模板 `D:/tmp/b03m7SR4.md` 改轮次）。
**注意**：拆分 7 个文件的单子必须等本链二审结束再派（拆分改 `src/tests` 会破坏守恒判据 96 行 / mtime）。

---

## 1. 一句话状态

**B03 记账收尾正在二审；代码侧 7 个文件超 20 KB 待拆分（已裁定只能拆）；B04 方案已两审 PASS、M1 已停待重启。** 没有阻塞项，不需要等用户。

---

## 2. 在途任务（接手后第一件事）

### 2.1 B03 M7 记账收尾（已冻结）

**见 §0.1 与 `artifacts/B03/M7-FREEZE.md`。** 冻结时点：B03 G 行 121 = 50/19/52；fill 196 = 80/34/82；depends 34；四校验器 PASS；守恒 96 行、超限 7 件。**冻结不是收口**；报告缺 r9 节、`:60` 仍指 r6，一律以冻结记录为准。不再开逐行整改轮次。

### 2.1b 拆分 7 个超 20 KB 文件（正在跑）

**见 §0.2。** cn1 PID 32872，会话 `r275-split20k`，派单 `D:/tmp/split20k.md`。属内容层 → 一审＋二审 PASS 后才 `git commit` 与 tag。



### 2.2 上一轮的错误（已纠正，留档）

B03 M7 二审第一次派发时误用了 B04 方案二审的 codex 会话 `01a1c2ba-…`（跨任务串用），跑了 17 分钟无产物后已 `Stop-Process` 并新开会话重派。**教训已写入 `PLAYBOOK.md` §4「每个任务一套会话」。**

---

## 3. 待办队列（按优先级）

### 第 1 项 — B03 M7 记账（**已冻结**）
见 §0.1。冻结不等于收口，121 行未勾满。

### 第 2 项（在途）— 拆分 7 个超 20 KB 文件（清主干的前提）

**用户 2026-11-10 裁定**：20 KB 上限是五项铁律第 2 条「模块化」的机检，**`--no-verify` 与调阈值两条路作废**，只能按功能拆。

派单已备好：**`D:/tmp/split20k.md`**（含五项原文、7 文件清单与建议拆分边界、硬约束、gate）。派发：
```powershell
cd "D:\program files\tools\codeg-YDP"
node D:\tmp\spawn-detached.cjs node "C:\Users\24964\.codebuddy-accounts\codeg-team\wb-direct.cjs" `
  D:/tmp/split20k.out D:/tmp/split20k.err `
  --seat workbuddy-cn1 --session r275-split20k `
  --prompt-file D:/tmp/split20k.md --mode exec --no-proxy --timeout 5400000 `
  --cwd "d:\program files\tools\codeg-YDP"
```
拆分属**内容层** → 必须一审 + 二审；两审 PASS 后才 `git commit` 与 tag。
**已派发（2026-11-10 22:50）**：PID 32872，产物 `D:/tmp/split20k.out`。原「必须等 §2.1 二审结束再派」的约束已随 B03 记账冻结解除。

7 个文件（`count=7`，均为 M4/M5/M6 期新增、HEAD 中不存在）：

| 文件 | 字节 |
|---|---:|
| `src/server/attribution/review.js` | 28471 |
| `tests/integration/attribution/decisions.test.js` | 28223 |
| `src/web/artist-panel/ArtistPanel.vue` | 26590 |
| `tests/unit/platform/port-pool.test.js` | 25027 |
| `tests/e2e/review-workbench.spec.js` | 24699 |
| `src/web/review/ReviewItem.vue` | 21050 |
| `tests/integration/platform/refresh.test.js` | 20060 |

### 第 3 项 — B04 M1 施工（重启）

派单已备：**`D:/tmp/b04m1.md`**（cn1，会话 `r275-b04-m1`，PID 已停，零产出）。重启前补一条 gate：**每个 M 的技术出口必须含 `Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000` → count=0**（已写入 `AGENTS.md` §6 与 §7.2）。

范围：seq 614—639 + 1032/1033/1038/1067 = 30 条。产物：`010_crawl.sql`（只建 round/task/task_event/work/rescan_queue）、`src/server/crawl/{rounds,scheduler,scope,queue,gates,engine,repository}.js`、`POST /api/crawl/rescan`、白名单 +1、单测+集成、证据 `artifacts/B04/evidence/m1-node.txt`。

### 第 4 项 — B04 M2…M6
按 `artifacts/B04/construction-plan.md` §9：M1 30 → M2 17 → M3 56 → M4 86 → M5 121 → M6 5。每 M「技术出口（测试绿 + 体积 count=0）+ 记账出口（两审 PASS 后立即回填本 M 全部 seq）」。

### 第 5 项 — B02 / B01 收口（需等后批）
- B02：22 行 G = 3 已实现 / 2 待依赖 / **17 未实现**；其中 10 行整簇移交 B05-03，7 行无生产调用链（按 §6.1(b) 只能判未实现）。**B02 收口时点天然排在 B05/B06 之后**，现在无法推进。
- B01：1 行（G-CAND-557）仍是占位，从未判定，等 B04 落地后补。

---

## 4. 数字快照（2026-11-10 16:20 实测）

**勾选表共 555 行 = 536 行 G-CAND + 19 行后发 SUP/REQ。**

| 批 | G 行 | 已实现 | 待依赖 | 未实现 | 占位/未判 |
|---|---:|---:|---:|---:|---:|
| B01 基线盘点 | 1 | 0 | 0 | 0 | 1 |
| B02 来源适配与网络 | 22 | 3 | 2 | 17 | 0 |
| B03 画师身份与本地目录 | 121 | 65 | 26 | 30 | 0 |
| B04 抓取轮次与 S04 | 271 | 0 | 0 | 0 | 271 |
| B05 瀑布流排序预览 | 53 | 0 | 0 | 0 | 53 |
| B06 下载与缓存 | 13 | 0 | 0 | 0 | 13 |
| B07 备份与迁移 | 18 | 0 | 0 | 0 | 18 |
| B08 通知与人工审核 | 5 | 0 | 0 | 0 | 5 |
| B09 杂图反向搜图 | 5 | 0 | 0 | 0 | 5 |
| B10 设置与界面 | 17 | 0 | 0 | 0 | 17 |
| B11 排除项与已撤销入口 | 10 | 0 | 0 | 0 | 10 |
| **合计** | **536** | **68** | **28** | **47** | **393** |

后发三行：**SUP-06 已实现**；**SUP-11 未实现**；**SUP-13 未实现**（五类持久数据快照中抓取任务、下载任务、UI 偏好三类域未建成，属 B04/B06 未施工，不是记账欠账）。

**B03 整批仍未收口**：121 行里 65/26/30，`0` 占位。收口要等那 30 行未实现里能转已实现/待依赖的部分，以及 B04/B05/B06/B08 落地后回填。

**三本账当前一致性**：CSV / `fill.json` / `rule-table.md` MISMATCH=0，均为 95 已实现 / 44 待依赖 / 57 未实现（fill 全 196 行口径）。

---

## 5. 文件与会话地图

### 5.1 权威顺序（冲突时按此）
1. 用户当前明确指令
2. `AGENTS.md` 顶部五项最高要求
3. `06_后发工程决定与裁决/`、`09_需求补全与用户裁决/`
4. `02_现行规则原件_已修正/`（1108 条）
5. `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（功能完整唯一权威表）

### 5.2 关键文件
| 文件 | 作用 |
|---|---|
| `AGENTS.md` | 工程规则、最高要求、当前状态、§7.2 路标 |
| `PLAYBOOK.md` | **主控操作守则（新增，必读）** |
| `HANDOFF.md` | 本文件 |
| `ledger/BATCH_PLAN.md` | 13 批归属、§6.1 待依赖三条件、§8 里程碑 |
| `ledger/SCHEDULE.md` | §1 批次顺序、§6 后发 SUP/REQ 登记 |
| `ledger/DECISION_LEDGER.md` | SUP-01…15 裁决原文 |
| `artifacts/B03/` | M1—M6 施工两审报告、prove-it、M7 记账链（r1—r4 一审、整改 r1/r2/r2b/r3） |
| `artifacts/B04/construction-plan.md` | B04 施工方案（两审 PASS，91527 B / `d336f6ae…`），§9 六里程碑、§14.2 20 KB 预拆表 |

### 5.3 会话（换主控后仍可续）
| 用途 | 类型 | 标识 |
|---|---|---|
| B03 M7 作者 / 整改 | workbuddy-cn1 | `--session r275-b03-fillback-m7` |
| B03 M7 一审 | workbuddy-intl4 | `--session r275-b03-m7-review1` |
| B03 M7 二审 | codex | `01a1c486-2d64-7032-8372-df6e58306e49` |
| B04 方案二审（已收口，留档） | codex | `01a1c2ba-71f0-7582-8614-1267d526b9c4` |
| B04 M1（待重启） | workbuddy-cn1 | `--session r275-b04-m1` |

### 5.4 常用脚本（`D:/tmp/`）
| 脚本 | 用途 |
|---|---|
| `spawn-detached.cjs` | 派 workbuddy 席位（执行/一审） |
| `pollsize.cjs` | 轮询 workbuddy 任务（`$env:PIDWATCH=<pid>`） |
| `codex-new-ultra.cjs` | 新开 codex 二审（ultra） |
| `codex-sr-ultra.cjs` | 续 codex 会话 |
| `waitcodex.cjs` | 轮询 codex 任务 |
| `b03g.cjs` / `bstat3.cjs` | 统计勾选表四态（按批） |
| `b03three.cjs` | 三本账一致性比对 |
| `handoffstat.cjs` | CSV 行数、批次分布、超 20 KB 清单 |
| `struct7.cjs` | 7 个超限文件的顶层结构（拆前必看） |

---

## 6. 刚发生的三件事（理解现状的上下文）

1. **用户裁定 20 KB 是铁律**（2026-11-10）：此前主控把 pre-commit 钩子当成「外部障碍」，摆出 A/B/C 三选项请用户裁定；用户指出这本身就是五项铁律第 2 条。现已：`AGENTS.md` 第 2 条 + §6 + §7.2 + §8 四处改写，B/C 作废，memory 新增 `feedback_file_size_limit.md`。
2. **B03 M7 记账链走了 4 轮一审**：r1 FAIL/2（192 升级依据不足、008 错锚）→ 整改 → r2 FAIL/2（「无生产状态源」笼统错误断言、fill.json 5 处字面未清零）→ 整改 → **主控自查发现第三本账 `rule-table.md` seq 474 未同步** → 整改 r2b → r3 FAIL/1（报告内两个矛盾哈希块）→ 整改 r3 → **r4 PASS/0**。
3. **B04 M1 施工曾被派出并主动停止**：用户追问「b03 还没完工怎么就开始 b04」，主控核查后停掉 M1（零产出），转做 B03 记账收尾。现已获用户指令「先把 B03 该做的做完然后开 B04」。

---

## 7. 已知风险（接手先看）

| 风险 | 现状 | 处置 |
|---|---|---|
| 审核「报告自洽但与事实不符」 | 已发生 3 次（旧哈希块、字面未清零、错锚迁移） | 每次 PASS 后主控必须自核哈希/计数/锚点（PLAYBOOK §6） |
| 跨任务串用审核会话 | 主控自己犯过 1 次（B03 M7 二审误用 B04 会话） | 派单前对任务与会话 id；FAIL 后只 `--resume` 同 id |
| intl2 席 429 | 锁到 2026-11-11 07:05 | 一审当前用 intl4 |
| `wb-direct.cjs` 丢 `--model` | 实际跑 `hy4free`（1M、high），非 spec 声明的 SG 付费档 | 已知，不影响上下文长度；要改需单独裁定 |
| 20 KB 钩子 | 7 文件超限，主干未建 | 走拆分（§3 第 2 项），禁 `--no-verify` |
| B02/B01 未收口 | 依赖 B05/B06 | 不推进，等后批；不要在 B02 上白做工 |
| `spawnSync` 超时 | 曾用 40 min 被 `ETIMEDOUT` 打断 | 派单一律 `--timeout 5400000` |

---

## 8. 新主控前 30 分钟动作清单（可照抄）

1. 读 `AGENTS.md` 顶部五项 + `PLAYBOOK.md` §2（自动推进）与 §3（派单）。
2. 跑三条确认当前状态：
   ```powershell
   cd "D:\program files\tools\codeg-YDP"
   node D:/tmp/handoffstat.cjs          # CSV 行数、批次分布、>20KB 清单
   node D:/tmp/b03g.cjs                 # B03 四态
   git status --short -- src/ tests/ | Measure-Object -Line
   ```
3. 查在途：`Get-Process -Id 33824`；活 → 轮询；死且 `D:/tmp/b03m7SR2-last.md` 有内容 → 直接取结论。
4. 按 §2.1 分支走；走完进 §3 第 2 项（拆分），再回 §3 第 3 项（B04 M1）。
5. 每完成一件：归档报告 → 主控自核 → 更新 `AGENTS.md` §7 与 memory → 继续下一件。
6. **不要问用户「下一步做什么」**——队列已在 §3 排好；只有 §9 四种情形才停。

---

## 9. 什么时候才允许停下来问用户

1. 功能裁定（原件冲突或原文两种读法）。
2. 需要授权（删除、推远端、改生产）。
3. 用户指令互斥。
4. 同一目标连续 3 次尝试失败。

其余自决，汇报时一句话交代「按 X 处理，理由 Y」，不请求批准。
