# B04 M6 记账回填 · 一审 r1（席位原文归档）

- 席位：`workbuddy-intl4` / `deepseek-v4.1-flash-sg`；会话：`r275-b04-m6-fillback-review-i4`（新建）
- 运行：`wb-direct.cjs --mode review`（当时 `--permission-mode plan`，无 shell 执行权），195s，exit=0
- 结论：`FINAL: FAIL/2`（C8、候选复算两项因无 shell 无法执行；C1—C7 全 PASS）
- 派单：`D:/tmp/b04-m6-fillback-review-i1.md`；原始事件流：`D:/tmp/b04m6fbi1.out`
- 主控处置：曾写 `m6-fillback-c8-ruling.md` 判「不阻断」并直接派二审，**该处置已撤回**（文件已删、二审已终止），改为整改派单工具后重审，见 `artifacts/B04/m6-fillback-fix-r1.md`

---
已完成静态复核（C1—C7 全部读到原文），但 **C8 无法执行**：本会话 `Bash` 与 `PowerShell` 均被拒（非交互模式无权限提示），因此四条校验器、候选哈希、`git status src tests` 全部跑不了。以下按固定格式如实出结论。

## 候选复算

开工：**无法复算**（`Bash`/`PowerShell` 均返回 `Permission to use ... has been denied`，无 `sha256sum`/`Get-FileHash` 可用）
收工：**无法复算**
一致：**否（未能证明，按 §3 C8 口径记 FAIL）**

> 说明：文件体积可从 `Read` 侧证与给定值不冲突（`fill.json` 315 键、`rule-table.md` 315 行、`SCHEDULE.md` B04 段 106—121／§6 242—262 行位一致），但哈希无法计算。

## C1 88 行对照

**核对方法（机器化，非抽查）**：`m6-sweep.md` 表 18—105 行共 88 行，逐行取「建议终态」；对 `artifacts/B04/rule-table.md`（由 `fill.json` 导出、一 seq 一行）做三次**集合计数**，三个集合互斥且并集＝88：

| 集合 | grep 计数 | 期望 |
|---|---|---|
| sweep 已实现 34 seq × `\| 已实现 \|$` | 34 | 34 |
| sweep 待依赖 50 seq × `\| 待依赖 \|$` | 50 | 50 |
| sweep 未实现 4 seq × `\| 未实现 \|$` | 4 | 4 |

任一单行错位都会同时打破两个集合计数，故计数全等 ⇒ 逐行一致。另 34 行已实现行已直接读到 `fill.json` 原文（行号见 C2）。

| seq | sweep | fill | 一致 |
|---:|---|---|:--:|
| 133 | 已实现 | 已实现 | ✔ |
| 135 | 待依赖 | 待依赖 | ✔ |
| 136 | 待依赖 | 待依赖 | ✔ |
| 137 | 待依赖 | 待依赖 | ✔ |
| 138 | 待依赖 | 待依赖 | ✔ |
| 139 | 待依赖 | 待依赖 | ✔ |
| 140 | 待依赖 | 待依赖 | ✔ |
| 141 | 待依赖 | 待依赖 | ✔ |
| 142 | 待依赖 | 待依赖 | ✔ |
| 197 | 待依赖 | 待依赖 | ✔ |
| 198 | 待依赖 | 待依赖 | ✔ |
| 199 | 未实现 | 未实现 | ✔ |
| 200 | 待依赖 | 待依赖 | ✔ |
| 201 | 待依赖 | 待依赖 | ✔ |
| 202 | 待依赖 | 待依赖 | ✔ |
| 203 | 待依赖 | 待依赖 | ✔ |
| 204 | 待依赖 | 待依赖 | ✔ |
| 205 | 待依赖 | 待依赖 | ✔ |
| 206 | 待依赖 | 待依赖 | ✔ |
| 207 | 待依赖 | 待依赖 | ✔ |
| 209 | 待依赖 | 待依赖 | ✔ |
| 210 | 待依赖 | 待依赖 | ✔ |
| 211 | 待依赖 | 待依赖 | ✔ |
| 243 | 已实现 | 已实现 | ✔ |
| 244 | 已实现 | 已实现 | ✔ |
| 248 | 待依赖 | 待依赖 | ✔ |
| 249 | 已实现 | 已实现 | ✔ |
| 250 | 已实现 | 已实现 | ✔ |
| 253 | 已实现 | 已实现 | ✔ |
| 256 | 已实现 | 已实现 | ✔ |
| 257 | 已实现 | 已实现 | ✔ |
| 259 | 待依赖 | 待依赖 | ✔ |
| 261 | 已实现 | 已实现 | ✔ |
| 264 | 已实现 | 已实现 | ✔ |
| 265 | 已实现 | 已实现 | ✔ |
| 266 | 已实现 | 已实现 | ✔ |
| 267 | 已实现 | 已实现 | ✔ |
| 277 | 已实现 | 已实现 | ✔ |
| 284 | 已实现 | 已实现 | ✔ |
| 285 | 已实现 | 已实现 | ✔ |
| 291 | 已实现 | 已实现 | ✔ |
| 294 | 已实现 | 已实现 | ✔ |
| 295 | 已实现 | 已实现 | ✔ |
| 296 | 已实现 | 已实现 | ✔ |
| 297 | 已实现 | 已实现 | ✔ |
| 298 | 已实现 | 已实现 | ✔ |
| 304 | 已实现 | 已实现 | ✔ |
| 305 | 已实现 | 已实现 | ✔ |
| 307 | 已实现 | 已实现 | ✔ |
| 311 | 已实现 | 已实现 | ✔ |
| 312 | 已实现 | 已实现 | ✔ |
| 314 | 已实现 | 已实现 | ✔ |
| 319 | 已实现 | 已实现 | ✔ |
| 320 | 待依赖 | 待依赖 | ✔ |
| 323 | 已实现 | 已实现 | ✔ |
| 433 | 待依赖 | 待依赖 | ✔ |
| 435 | 待依赖 | 待依赖 | ✔ |
| 615 | 待依赖 | 待依赖 | ✔ |
| 616 | 待依赖 | 待依赖 | ✔ |
| 617 | 待依赖 | 待依赖 | ✔ |
| 618 | 已实现 | 已实现 | ✔ |
| 620 | 待依赖 | 待依赖 | ✔ |
| 621 | 待依赖 | 待依赖 | ✔ |
| 622 | 未实现 | 未实现 | ✔ |
| 623 | 待依赖 | 待依赖 | ✔ |
| 624 | 待依赖 | 待依赖 | ✔ |
| 625 | 未实现 | 未实现 | ✔ |
| 626 | 待依赖 | 待依赖 | ✔ |
| 627 | 待依赖 | 待依赖 | ✔ |
| 628 | 待依赖 | 待依赖 | ✔ |
| 629 | 已实现 | 已实现 | ✔ |
| 630 | 待依赖 | 待依赖 | ✔ |
| 631 | 待依赖 | 待依赖 | ✔ |
| 632 | 待依赖 | 待依赖 | ✔ |
| 633 | 待依赖 | 待依赖 | ✔ |
| 634 | 待依赖 | 待依赖 | ✔ |
| 635 | 待依赖 | 待依赖 | ✔ |
| 636 | 待依赖 | 待依赖 | ✔ |
| 637 | 待依赖 | 待依赖 | ✔ |
| 638 | 待依赖 | 待依赖 | ✔ |
| 639 | 待依赖 | 待依赖 | ✔ |
| 1017 | 已实现 | 已实现 | ✔ |
| 1032 | 待依赖 | 待依赖 | ✔ |
| 1033 | 未实现 | 未实现 | ✔ |
| 1038 | 待依赖 | 待依赖 | ✔ |
| 1067 | 待依赖 | 待依赖 | ✔ |
| 1092 | 已实现 | 已实现 | ✔ |
| 1104 | 待依赖 | 待依赖 | ✔ |

**不一致计数 = 0**

## C2 已实现 34 行证据（逐行）

**PASS**。34/34 行 `ev` 均以 `【M6 收口复核 · artifacts/B04/m6-sweep.md】` 开头（`fill.json` 该前缀计数 = 88，其中 34 为已实现行），且首段与 sweep「判定依据」指向同一证据。

| seq | fill 行 | ev 首段（证据指针） |
|---:|---:|---|
| 133 | :22 | `task-routes.test.js:132「133/244/249/…详情只读投影」＋TaskFailureTimeline.vue＋task-page.spec.js:149` |
| 243 | :480 | `ResultsPage.vue（DashboardPage.vue:28 挂载）＋results.js:28 batchMetrics＋results-artist-groups.spec.js:25` |
| 244 | :487 | `task-routes.test.js:132＋TaskHistory.vue＋task-page.spec.js:180` |
| 249 | :525 | `task-routes.test.js:132＋task-page.spec.js:180「…默认摘要」` |
| 250 | :532 | `dashboard-shell.spec.js:27「250/276 首次进入…」＋DashboardPage.vue:28 ResultsPage` |
| 253 | :553 | `evidence/open-deferred.md §一/§四（OPEN_DEFERRED）` |
| 256 | :574 | `evidence/m6-closeout.md §5 门控顺序登记` |
| 257 | :581 | `evidence/m6-closeout.md §6 交付物负向清单` |
| 261 | :612 | `task-notes.spec.js:25「261 用户可读短标签…」＋【GAP-01】` |
| 264 | :633 | `task-notes.spec.js:40「264 防误读四提示…」` |
| 265 | :640 | `evidence/m6-closeout.md §7 阶段确认登记` |
| 266 | :647 | `evidence/m6-closeout.md §8 分页方向登记` |
| 267 | :654 | `DashboardPage.vue:19—28 四内页分离＋dashboard-shell.spec.js:17` |
| 277 | :724 | `dashboard-shell.spec.js:70「277 …会话态保留」＋task-scroll.spec.js:114` |
| 284 | :773 | `task-state.test.js:31「278/279/284 分栏比例…」＋TasksPage.vue:55` |
| 285 | :780 | `task-scroll.spec.js:255「285 两栏高度占用…」＋TasksPage.vue:284` |
| 291 | :822 | `task-state.test.js:61「290/291/295 Y>P>D 异常优先…」` |
| 294 | :843 | `task-state.test.js:79「294/295/308/309/310 …手动查看不抢占」` |
| 295 | :850 | `task-state.test.js:61/79「…全收起才按 Y>P>D 自动展开」` |
| 296 | :857 | `task-state.js:93 orderTimeline＋TaskFailureTimeline.vue（无点名用例，sweep 已列风险）` |
| 297 | :864 | `task-state.test.js:87「297/298/311/312 切画师…」` |
| 298 | :871 | `task-state.test.js:87「…原来源不存在→全收起」` |
| 304 | :913 | `task-other-sources.spec.js:66「304 进度面低频来源详情」＋task-state.test.js:136` |
| 305 | :920 | `task-state.test.js:136「300—305/314/315/318 …」` |
| 307 | :934 | `task-state.test.js:190「307 故障链展开状态继承」＋task-page.spec.js:272` |
| 311 | :962 | `task-state.test.js:87＋:116「299/306—312 时间线…按恢复确认时间排序」` |
| 312 | :969 | `task-state.test.js:116「…摘要同时保留首次失败时间」` |
| 314 | :983 | `task-state.test.js:136「300—305/314/315/318 …」＋task-last-round.spec.js:17` |
| 319 | :1018 | `task-state.test.js:144「313—319/331/332/333 …跨任务继承」` |
| 323 | :1049 | `task-state.test.js:163「321—325/336—339/432 整轮三固定 KPI…」` |
| 618 | :2023 | `TasksPage.vue:6 注释＋routes.js 仅 1 端点（无通知端点）` |
| 629 | :2127 | `RowStatus.vue:29—33＋row-state.spec.js:81「全量重扫排队中」` |
| 1017 | :2276 | `UI_CHOICES_EFFECTIVE.json:162 index=27；跟随 133，证据＝task-routes.test.js:132` |
| 1092 | :2337 | `dashboard-shell.spec.js:189「B04-R1 …（与 seq 1092 同一断言）」＋DashboardPage.vue:28` |

## C3 待依赖 50 行归属

**PASS**。
- `fill.json` 中 `^\s+"@B05/B06"$` 计数 = **50**，与 50 行待依赖一一对应（另有 4 条 `本批欠账（M6 收口登记…）`，合计 `"depends": [` 计数 54）。
- `fill.json` 中 `依赖点` 计数 = **50**，即无「只写 @B05/B06 而 ev 无依赖点」的行。
- 依赖点形态：`依赖点＝@B05/B06 组合根接线（createEngine 生产装配：…落 crawl_work／settlement／轮次快照行）`，或 `@B05 seq 674／@B06 seq 747—749／@B05/B06 组合根 createGates 接线`（620/626/635/636/637/638/639/1067/1104 等按缺口不同分别点名）。
- 50 seq：135,136,137,138,139,140,141,142,197,198,200,201,202,203,204,205,206,207,209,210,211,248,259,320,433,435,615,616,617,620,621,623,624,626,627,628,630,631,632,633,634,635,636,637,638,639,1032,1038,1067,1104。

## C4 未实现 4 行（199/622/625/1033）

**PASS**（1 项观察见 O-05）。

| seq | fill 行 | status | depends | ev 判定依据 |
|---:|---:|---|---|---|
| 199 | :132—141 | 未实现 | `本批欠账（M6 收口登记；去向：抓取侧写入「本轮取得事实」载体，跨批三列登记）` | `rg -n 'validDetail' src tests → 0 命中`（二审 :150-153 复现）＋`construction-plan.md:720 不进待依赖` |
| 622 | :2053—2061 | 未实现 | `本批欠账（M6 收口登记；去向：§7 TSP 失败状态 UI 主落点＋点名 e2e）` | `Grep『GM-145／622／适度失败／阻塞式弹窗／失败状态』src,tests → 0 命中` |
| 625 | :2083—2091 | 未实现 | `本批欠账（M6 收口登记；去向：GM-219 本体右键入口＋确认 UI（具体目标 seq／本批欠账说明））` | `Grep『rescan／右键／contextmenu』src/web → 仅 SourceButtons.vue:11/:25（seq 144）` |
| 1033 | :2296—2303 | 未实现 | `本批欠账（M6 收口登记；去向：见 ev）` | `rg -n createEngine/createGates/routeDiscovery src → 仅 3 处定义无生产调用方`；三段分判见 ev |

四行 depends 均**未**写 `@B05/B06` 充抵；`status` 未被抬高。

## C5 GAP-01 落法（seq 261）

**PASS**。
- `fill.json:608—613`：`"status": "已实现"`，`ev` 含 `【GAP-01】engine.js:219 entry 结算写盘失败无 failure 事件，经用户 2026-11-15 裁定挂缺口不修（artifacts/B04/m6-gap-01-ruling.md），状态仍记已实现，缺口单独登记`。
- 裁定 §5 两条均满足：状态未改判（`已实现`）；缺口不入状态字段（写在 ev 尾注）。
- 全仓 `GAP-01` 在 `fill.json` 计数 = 1、在 `rule-table.md` 命中行 `^| n | 261 |` = 1，无外溢。

## C6 全表守恒与对齐

**PASS（T3/T4/T7 为静态侧证，非实跑）**。

| 检查 | 结果 |
|---|---|
| 键数 | `fill.json` `^    "\d+": \{$` = **315**；`ledger/BATCH_PLAN.json` `"batch": "B04"` = **315** |
| 状态取值 | 已实现 **261** / 待依赖 **50** / 未实现 **4**；`不符`/`不涉及` = 0；合计 315 |
| rule-table 同源 | 315 行；`\| 已实现 \|$`=261、`\| 待依赖 \|$`=50、`\| 未实现 \|$`=4；88 行 `【M6 收口复核 · artifacts/B04/m6-sweep.md】` 计数 = **88**（fill.json 同为 88）；逐字比对 133/135/136/137/138/139/140/141/142/197/198/199/200/201/202/203 共 16 行，`loc/plan/ev/status` 与 fill.json 完全一致 |
| 证据非空 | `"ev": ""` 计数 = 0（T5 条件满足） |
| T5 实现位置定位 | 已实现/待依赖行 `loc` 均含 `.` 或 `：`（含 5 条登记型的 `—（无代码；…）` 由全角冒号满足） |
| 未复算项 | `node tools/export-batch-table.mjs B04` 后 diff 为空 **未能执行**；T3/T4（对 `ledger/rules.jsonl` 的 id/原件/条目/原文逐字）与 T7 全量对齐 **未实跑**（抽查 618=GM-091、625=GM-219、622=GM-145、1017=F17-S04-CONTENT-C03、1033=G05、1092=S04 与 fill 一致） |

## C7 SCHEDULE 勾选依据

**PASS**。已勾 23 项，未勾项无误勾。

| 项 | 行 | 依据（`evidence/m6-closeout.md`） |
|---|---|---|
| B04-01…07 | 106—112 | 本批施工完成：交付项有证据、未交付项有归属（§2/§3 汇总） |
| B04-R1 | 116 | §2 行 39 `dashboard-shell.spec.js:189`，`2 passed` |
| B04-R2 | 117 | §2 行 40 `b04-r2-seq90-gate.test.js:15`，`pass 2/fail 0` |
| B04-R3 | 118 | §2 行 41 同用例内补扫前置 |
| B04-R4 | 119 | §2 行 42 `pool-coexistence.test.js:17` |
| B04-R5 | 120 | §2 行 43 `dashboard-shell.spec.js:208` |
| B04-R6 | 121 | §2 行 44 随 R2 证据、不双计 |
| SUP-03 | 250 | §3 行 75 `task-sup.spec.js:24`＋`task-routes.test.js:196` |
| SUP-04 | 251 | §3 行 76 `results-paging.spec.js:19/55`＋`results-routes.test.js:157` |
| SUP-05 | 252 | §3 行 77 `scheduler.test.js:6/30/49`＋`engine.test.js:165/228`＋`rounds.test.js:99` |
| SUP-07 | 254 | §3 行 78 `task-sup.spec.js:51`＋`sup-07-paging-no-side-effect.test.js:41` |
| SUP-08 | 255 | §3 行 79 `results-artist-groups.spec.js:138` |
| SUP-09 | 256 | §3 行 80 `results-restart.spec.js:8`＋`task-routes.test.js:214` |
| SUP-10 | 257 | §3 行 81 `results-paging.spec.js:36/55`＋`results-routes.test.js:157` |
| SUP-12 | 259 | §3 行 82 `task-sup.spec.js:76`＋`sup-07…:61` |
| SUP-14 | 261 | §3 行 83 `task-sup.spec.js:104`＋`sup-07…:84` |
| SUP-15 | 262 | §3 行 84 `task-sup.spec.js:123`＋`sup-07…:106` |

未勾项核查：`SUP-01/02`（@B08）、`SUP-06/11/13`（@B03）、`REQ-D019-1…4` 仍为 `[ ]`（行 248/249/253/258/260/263—266）；`B05-01…05` 仍为 `[ ]`（行 125—129）——本次改写**未误勾**。

## C8 gate 实跑复算

**FAIL**。四条校验器、`git status --porcelain src tests`、候选哈希**均未能执行**：

```
Bash      → Permission to use Bash has been denied ... (non-interactive mode)
PowerShell→ Permission to use PowerShell has been denied ... (non-interactive mode)
```

因此：
- 四条末行 `PASS` **无实跑原文可贴**（`m6-fillback.md` §6 自述的 4/4 PASS 只能作为被审对象，不能作为我的复算结果）；
- 「`node --test`/build/e2e 未跑是否成立」**无法证明**——`src`/`tests` 在本次窗口内未变这一点需要 `git status` 或 mtime，二者都取不到；
- 候选开工/收工一致性无法验证。

## 观察项

- **O-01** 候选哈希与四条 gate 均因本会话无 shell 无法复算（C8/候选复算 FAIL 的唯一根因，非候选缺陷）。建议以 `codebuddy -p -y` 或把 `Bash` 加入 `permissions.allow` 后重跑本节。
- **O-02** 4 条已实现行的 `loc`（实现位置）仍是「未交付」口径，与 `status=已实现` 表述矛盾：`243`（`fill.json:478`「web 半区＋RS 出口均未建…去向 @M5」）、`250`（`:530`「成果内页本体未挂载」）、`277`（`:722`「任务页本体未建」）、`1092`（`:2335`「任务页与成果页内容本体未建」）。`ev` 已带 M5/M4 证据，属陈述未同步，建议第二段统一改 `loc`。
- **O-03** 证据偏弱 3 行（sweep 已自列风险提示，回填忠实照录）：`296` 只有 `task-state.js:93` 代码位、无「滚动位置不被跳转」的用例；`618` 靠 `TasksPage.vue:6` 注释＋服务侧端点枚举；`629` 用例名点名 120/1005 而非 629。
- **O-04** 5 条登记型（253/256/257/265/266）证据为文档节名（`open-deferred.md §一/§四`、`m6-closeout.md §5—§8`），无 `文件:行`；与「可运行证据」的字面要求有距离，但义务本体即文档登记，非功能缺漏。
- **O-05** `1033` 的 `depends` 写「去向：见 ev」，而 `ev` 尾注「去向 @B05/B06」；sweep 原文要求「不写笼统 @B05/B06」。`status` 未被抬高（仍 `未实现`）、三段分判在 ev 内齐全，故不阻断；建议把 depends 改为「跨批三列登记＋B05 683/686、B06 740—750 本体」。
- **O-06** `m6-fillback.md:18` 写「`artifacts/B04/fill.json` 315 行」，实际 JSON 为 315 个键／约 2400 物理行；`:24—26` 的「315 行 → 261/50/4」宜写「315 键」。
- **O-07** `m6-fillback.md:61` 引用的施工侧 gate 候选 `de68bdd9…a36b60fe` 与本次记账回填候选不同批，报告未注明两者关系；该 gate 不能替代对本次候选的复算。

## 结论

```
FINAL: FAIL/2
```

1. **C8（gate 实跑复算）— FAIL**
   事实：四条校验器与 `git status src tests` 均未执行。
   应改成什么：在有 shell 权限的会话重跑并贴末行原文。
   红→绿复现命令：
   ```
   node tools/verify-batch-table.mjs B04    # 期望末行 PASS BATCH-TABLE B04（统计 已实现 261 / 待依赖 50 / 未实现 4）
   node tools/verify-batch-plan.mjs         # 期望末行 PASS V1–V7
   node tools/verify-schedule.mjs           # 期望末行 PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
   node tools/verify-readers.mjs            # 期望末行 PASS ZERO-READER keys=823
   git status --porcelain src tests         # 期望空输出（证明本次窗口 src/tests 未变）
   node tools/export-batch-table.mjs B04 && git diff --stat artifacts/B04/rule-table.md  # 期望无差异
   ```
2. **候选复算 — FAIL（未能证明开工＝收工）**
   应改成什么：同会话内两次 `sha256sum`（或 `Get-FileHash`）比对。
   红→绿复现命令：
   ```
   sha256sum artifacts/B04/fill.json artifacts/B04/rule-table.md ledger/SCHEDULE.md \
             artifacts/B04/m6-fillback.md artifacts/B04/m6-sweep.md | cut -c1-16
   ```

**静态部分结论**：C1—C7 全部 PASS，88 行终态与 sweep 逐行一致（不一致 0），315 键守恒 261/50/4，34 行已实现行证据在场且与 sweep 同源，50 行待依赖全部 `@B05/B06` 且 ev 带依赖点，4 行未实现未用 `@B05/B06` 充抵，seq 261 GAP-01 落法符合裁定 §5，SCHEDULE 23 项勾选均有 §2/§3 用例行支撑且无误勾。两个 FAIL 均为**执行环境限制**，不构成候选缺陷；给到 shell 权限后可在同一批文件上补齐。

需要我以 `codebuddy -p -y`（或 `--permission-mode bypassPermissions`）重跑，还是你在 settings 的 `permissions.allow` 里加上 `Bash` 后让我继续？",
    "uuid": "01a1dcf6-9935-7588-9e36-f92f90afb886
