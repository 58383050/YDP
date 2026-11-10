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

### 0.2 当前任务：拆分 → 整改 r1 已闭环 → 一审 r2 在跑

**链路**：施工（cn2 `r275-split20k3`，280 turns / 46min）→ 一审 r1 **PASS/0**（`split-first-review-r1.md` 16223 B）→ 二审 r1 **FAIL/1**（SPLIT-SR1-E01：`split20k-report.md:63` 的「83 passed」跑在**拆前构建** `index-PMYtpaxe.js` 上）→ 整改 r1（cn2 续 `r275-split20k3`，**`resume` 已验证**：err 首行 `mode=exec resume session=r275-split20k3`）→ 一审 r2 在跑。

**整改 r1**（`artifacts/B03/split20k-remediation-r1.md` 8051 B，末行 `FINAL: E01 已关闭 / 1`）：零代码改动；重建 `dist/web/assets/index-BOIZxSma.js` 216922 B（mtime 00:49:54，晚于全部被拆前端源码）；bundle 特征计数 `PanelList` 3 / `scrollerRect` 2 / `focusArtist` 2；`npx playwright test` **83 passed (38.0s)** 加载该新构建；另更正 plan `:92` 的「新增 18 个」笔误 → 实为 **22**（plan 表格实列 21，漏列 `artist-panel-model.test.js`）。

**主控独立自核（整改后）**：`>20000 B` **count=0**；`node --test` **642 / 641 pass / 0 fail / 1 skip**（8888ms）；四校验器 PASS（V1–V7 / SCHEDULE 55-1120-19 / BATCH-TABLE B03 / ZERO-READER 582）；`git status --short -- src/ tests/` **105 行**；`-uall` 163 文件 / 1041908 B / rollup `bf3058944afecd912b25d86b8f18ed5db692c96f4a8c2a90178a7fb14e709ffb`；整改「零代码改动」成立（`src/tests` 最新 mtime 仍 11-10 23:29）。

**一审 r2 在跑**：intl1 席位，PID **10336**，会话 `r275-split20k-review3`（`resume`），派单 `D:/tmp/split-review-r2.md`（八项判定：E01 关闭／e2e 加载哪个构建／证据形态／一致性／双份表示／勘误 22-21／体积回归／整改越界），产物 `D:/tmp/split-rev2.out`，报告落 `artifacts/B03/split-first-review-r2.md`。

轮询（前台，保持主控 turn 连续）：`$env:PIDWATCH=10336; node D:/tmp/relaypoll.cjs 100 D:/tmp/split-rev2.out`。
**环境硬限制**：单次工具调用 ≤10 分钟；长任务靠「前台 100s 一轮、连续发」把主控 turn 拉长——这才是 5 小时连续运行的真相，**不要退回「丢后台 + 回话结束 turn」**。`wb-direct --print` 模式下 `out` 在整体结束前恒为 0，判活看子进程 CPU/内存。
一审 r2 PASS → 复核候选哈希未变 → 派二审 r2（codex 续 `D:/tmp/split-sr1.last` 那场新会话）→ 二审 PASS → `git commit` + tag → 重启 B04 M1（`D:/tmp/b04m1.md`，会话 `r275-b04-m1`）。
一审 r2 FAIL → 写整改 r2 派 cn2（`--session r275-split20k3` 续）→ 回一审 r3。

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
