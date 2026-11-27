FINAL: FAIL/3

本轮只读：未改 `src/` `tests/` `tools/`，未改 `artifacts/B04/` 下任何其他文件，未 `git add/commit/stash/checkout`，未派其他 agent。唯一写入＝本报告。候选 69 文件 / 542217 B 在审核前后一致（§0.1）。

**1. 候选复算与 gate 实跑**

**1.1 候选复算（审核开始与结束各一次）**

```text
$ node D:/tmp/srfixhash2.cjs
TOTAL_BYTES=542217 FILES=69 MISSING=0
```

前后两次输出一致，逐文件哈希无差异。

**1.2 七项 gate 实跑输出**

```text
$ node --test
ℹ tests 812
ℹ suites 0
ℹ pass 811
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11808.2758
EXIT=0
```

```text
$ node node_modules/@playwright/test/cli.js test --workers=1
  149 passed (1.9m)
```

```text
$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
SIZE_OVER_20000=0
```

```text
$ node tools/verify-batch-plan.mjs        → PASS V1–V7
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=798
$ node tools/verify-batch-table.mjs B04   → PASS BATCH-TABLE B04
                                            统计：已实现 98 / 未实现 214 / 待依赖 3
```

**1.3 环境噪音（如实登记，不判产品缺陷）**

- 在 Git Bash 下跑 Playwright 时 webServer 起不来：`[WebServer] 'node' 不是内部或外部命令`。原因是本会话进程 PATH 为 POSIX 形态（`/c/Program Files/nodejs/`），Playwright 经 `cmd.exe` 起 `node src/server/main.js` 时解析不了。改在 PowerShell（PATH 为 Windows 形态）下执行后 `149 passed`。属工具链环境差异，非产品缺陷。
- 本轮未出现 EPERM、未出现 7 worker V8 OOM（按任务单已用 `--workers=1`）。
- 副作用登记：e2e 运行按既有 `fixtures/proof.js` 约定重写 `artifacts/B03/screenshots/**` 截图，并在 `.data/r275.db` 落运行库。两者均不在 69 文件候选内，候选哈希未变；本报告未据此改动任何判定。

**2. 十条逐条判定**

「实跑」列均为本轮亲自执行，命令见各条证据。

| 编号 | 判定 | 实跑证据 |
|---|---|---|
| M3-SR-E07 | 关闭 | 真实 `deriveStates`：`pending@900+ok@200 → observedAt=1699999999100`（＝ok 行时间，不是 pending）；仅 `pending@900 → observedAt:null`；对照 `ok@100 → observedAt:1699999999900`。`D:/tmp/b04r3-probe-e07-e09.mjs`；`port-observer-query.js:177-178` |
| M3-SR-E10 | **表面关闭** | 见阻断 M3M4-FR-E01：8 口事件数实测全为 0，`:135-151` 的倒序比较分支永不进入 |
| M3-SR-E11 | 关闭 | 真实 observer＋真内存库＋真 repository 跑 18 个出口样本：16 个 IANA 特殊用途/越界地址全部 `registered:false,ip:null`；`8.8.8.8`、`1.1.1.1` 为 `registered:true`；`latestVerifiedExitPerPort()` 只有这两个口。`D:/tmp/b04r3-probe-e11.mjs` |
| M4-SR-E01 | 关闭 | 真实 `TasksPage.loadDetail` 三请求并发 `1→2→1`：`SEQS 3`；最新 seq3 成功 → `detailId:1`；seq2 后到 → 仍 `1`；seq1 的 503 最后到 → 仍 `{detailId:1,unavailable:false}`，`VERDICT ABA_CLOSED`。`D:/tmp/b04r3-probe-e01.mjs` |
| M4-SR-E08 | 关闭（来源级） | 真库未知 P 来源：`{"key":"P","newCount":1,"checked":1,"newPages":null,"completeWorks":null,"partialWorks":null,"deduped":0,"pendingPages":null}`；整轮 KPI 三项全 `null`；对照可核实 Y 来源给确定数 `newPages:1,completeWorks:1`。`D:/tmp/b04r3-probe-e08.mjs` |
| M4-SR-E09 | 关闭 | 真实 `settleScroll`：未选任务 `restorePending=null,left=240`；404 `restorePending=null,right=0`；正常 `restorePending=null,right=460`。`D:/tmp/b04r3-probe-e07-e09.mjs` |
| M4-SR-E10 | 关闭 | 真实 `scrollVisibility` ＋ DashboardPage 同形 hub：`left 0→240 hidden=true`；`right 0→200 hidden=true`（旧实现按 200<240 判上滑→false）；`right 200→120 hidden=false`；`left 240→100 hidden=false`；`left 100→300 hidden=true`；`left 300→0 hidden=false`。`D:/tmp/b04r3-probe-e10.mjs` |
| M4-SR-E11 | **未关闭** | 见阻断 M3M4-FR-E02：282「程序重启」无运行证据，r2 §1 仍判已关闭 |
| M3M4-SR2-E01 | 关闭 | `grep -rn unknownWorks src tests tools` 仅 1 处，且为负向断言 `tests/integration/crawl/task-routes-round.test.js:81`；真投影 `P_KEYS` 无该键（`HAS_unknownWorks false`）。`D:/tmp/b04r3-probe-e08.mjs` |
| M3M4-SR2-E02 | 关闭（该文件） | `grep -rn FIXTURE src tests tools` 已无 `_port-payload.js` 命中；同类残留见 M3M4-FR-E03 |

合计：**8 关闭 / 1 表面关闭 / 1 未关闭**。

**3. 阻断项**

**M3M4-FR-E01 — M3-SR-E10①「事件默认倒序」没有运行证据（表面关闭）**

- 现象：`tests/e2e/dashboard/port-monitor.spec.js:135-151` 把倒序断言包在 `if (eventCount > 1)` 里，`else` 分支改为断言 `port-card-detail-events-empty` 可见。该 spec 不注入端口载荷（`:8-11` 只 `goto`），走 `playwright.config.js:16-21` 的真实 `node src/server/main.js`。实测该服务 8 张卡的 `events` 全为空 ⇒ `eventCount=0` ⇒ 倒序比较一次都不执行，用例改为「断言事件为空」通过。
- 实跑（本轮）：

```text
$ R275_DATA_DIR=D:/tmp/b04r3-data R275_PORT=15201 node src/server/main.js
$ fetch('http://127.0.0.1:15201/api/dashboard/ports')
PIXIV_CARDS 8
EVENT_COUNTS 7911:0 7912:0 7913:0 7914:0 7915:0 7916:0 7917:0 7918:0
CARD_7911 {"status":"pending","events":0,"states":{"nodeState":"unknown","pixivState":"unknown","observedAt":null}}
```

  同源旁证：本轮 149 条 e2e 跑完后，webServer 实际使用的 `.data/r275.db` 中 `SELECT COUNT(*) FROM port_observation` ＝ `0`（`node --input-type=module` + `node:sqlite` 直查）。根因链：`main.js:343-351` 的 `pixivAuthorization()`（`:174-180` 需库内 active P 账号）为空 → 跳过 `observeExits()`；`startupRefresh.startRound()` 无账号不发请求 → 无观测行 → `port-observer-query.js:305` `events: portEvents(rows, …)` 恒为 `[]`。
- 复现：`node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/port-monitor.spec.js --workers=1 -g "221/233"`（该例通过，但通过的是 `else` 分支）；或上表 API 直查。
- 违反：第 1 项（「落地有可运行证据」）。判定为**断言空转**而非「夹具缺事件」：既有 `port-card-states.spec.js` 已证明注入载荷可得确定性事件（7917 有 2 条、7918 有 1 条），本 spec 未用同一 `_port-payload.js`，于是义务段落到一条永不执行的比较上。
- 为什么阻断：seq 221/233 的「默认倒序」是本批交付义务，现无任何用例在真实执行路径上验证过它；用「149 passed」不能替代。

**M3M4-FR-E02 — M4-SR-E11 标「已关闭」，但 282「程序重启」义务段无任何运行证据（未关闭）**

- 现象：r2 §1 把 M4-SR-E11 判「已关闭」，交付物只有 `tests/e2e/dashboard/task-split-ratio.spec.js:37`（同次切页）与 `:49`（改 hash 后从顶栏重开，同一进程同一页面）。该文件 `:1-5` 自述「真实进程重启后的 UI 恢复不在本沙箱可验范围」，r2 §3-1 亦登记未验。全仓 e2e 无任何进程重启路径：

```text
$ grep -rn "reload()|restart|process.exit|webServer" tests/e2e/dashboard/*.js
tests/e2e/dashboard/task-page.spec.js:52:  await page.reload();
tests/e2e/dashboard/task-scroll.spec.js:134:  await page.reload();
tests/e2e/dashboard/runtime-page.spec.js:49,60: await page.reload();
```

  `page.reload()` 只重载浏览器页面，服务进程不变；且 `task-page.spec.js` 的 `ui_pref` GET/PUT 由 `installTaskRoutes` 的内存桩（`_task-payload.js:130-137`）应答，重载后读到的仍是测试进程里的 `rec.pref`，连真实库都未触碰。
- 义务来源：`G_CURRENT_EFFECTIVE_CLEAN.json:1964-1972`（G-CAND-296 / S04-PG17=A）明确「**刷新网页／重新载入界面或退出再启动程序**，依然恢复用户上次保存的分栏比例」。`fill.json` 的 seq 282 `plan` 也写着「重启用例断言」。
- 旁证（账目漂移，非独立阻断）：`fill.json` seq 282 的 `ev` 指向 `tests/integration/crawl/task-routes.test.js:151`，而该行现为事件时间线断言；`282 GET/PUT /api/ui-prefs/task_split_ratio` 用例实际在 `:214`（拆分 `task-routes.test.js` 20661→16040 B 后未回填指针）。该用例本身是跨 reader 的真库持久化，但它不能替代 UI 重启路径——正是 r1 原文禁止的替代。
- 复现：`sed -n '1,5p;49,61p' tests/e2e/dashboard/task-split-ratio.spec.js`；`grep -rn "reload()" tests/e2e/dashboard/*.js`。
- 违反：第 1 项；同时属任务单 §5 点名的「拿『已关闭』措辞掩盖未交付」。
- 为什么阻断：282 是 Locked 规则且点名「程序重启」，本批交付项现在只有同进程两条路径。若沙箱确实做不到，正确状态是「未关闭／受阻」并保留欠账，而不是判关闭。

**M3M4-FR-E03 — 仍有无调用方的公开导出（与刚被关闭的 SR2-E02 同类）**

- 现象：

```text
$ grep -rn "FIXTURE" src tests tools
tests/e2e/dashboard/_task-payload.js:150:export const FIXTURE = { NOW, HOUR };
```

  全仓零导入、零读取（`NOW`/`HOUR` 在同文件内被 `taskList`/`detailFor` 使用，属模块内常量，不需要导出）。
- 机检盲区：`tools/verify-readers.mjs:254` 的产出面只扫 `src/**/*.js`（`:255` 起遍历 `srcFiles`），`tests/**` 只作消费面（`:292`），因此测试夹具里的死导出永远进不了 `ZERO_READER`。
- 报告不符：r2 §1 写「全仓 `FIXTURE` 仅剩 review 侧既有用法」，与上述命中不符。
- 复现：`grep -rn "FIXTURE" src tests tools`。
- 违反：第 4 项（「不放无调用方的公开面」）。
- 为什么阻断：上一轮 M3M4-SR2-E02 对 `_port-payload.js` 的同一写法判了阻断并要求删除，r2 只删了那一处；同一类缺陷在同一交付面（M4 e2e 夹具）仍存在，判定标准必须一致。

**4. 未验证项（不计阻断，但不得当作已验）**

| 编号 | 内容 |
|---|---|
| U01 | 暗色 `surface`/`appBar`（`#252525`）在冻结原件样式块无字面来源——AGENTS.md §0 已登记的 `tokens.json` 缺口，本轮 251 只比对 `primary`/`accent`/`border`（`dashboard-shell.spec.js:174-181`，本轮实跑通过）。 |
| U02 | 真实 SSE 网络流：`port-live.spec.js:22-41` 用假 `EventSource` 替换传输层，订阅与重取走真实代码，真网络流未单独验证（r2 §3-2 已如实登记，与本轮结论一致）。 |
| U03 | 「修复前」不可原地复跑：旧代码已被 r1 覆盖，本轮所有「关闭」判定用**当前代码构造反例**得出（§2 各行），未伪造旧态实跑。 |
| U04 | G-CAND-217 的「基本 PID 详情与逐页完成情况」属作品级面，`m4-second-review-r1.md` 表内 seq 203/209 已列欠账，本轮不重复计阻断，也不视作已交付。 |

**5. 观察项（不得升格为阻断）**

| 编号 | 结论与证据 |
|---|---|
| O01 | `scroll-visibility.js:29` 首次采样（`prev == null`）一律判「下行隐藏」：容器重挂后第一次若是上滑也会隐藏。属既有行为，无用例覆盖，本轮 E10 反例未涉及该分支。 |
| O02 | `_task-payload.js:4` 自述「逐字段对齐 `task-view.js`」，即 e2e 载荷为手工拼装、非生产投影函数现场产出；仅 events 顶层键集有 integration 锚点（`task-routes.test.js:84-90`），`sourceProgress`/`lastRound`/`history` 形状靠人工同步。本轮实测该载荷与生产投影键集一致（`D:/tmp/b04r3-probe-e08.mjs` 的 `P_KEYS` 与 `_task-payload.js:66-68` 同为 8 键），故不计阻断。 |
| O03 | `TaskHistory.vue:111-124` 把快照来源对象与 `workCounts` 的**原始英文键**直接当行标签渲染（`checked`/`newPages`/`completeWorks`…）。r2 给 `metricsFor` 新增的 `deduped`/`pendingPages`/`completeWorks`/`partialWorks` 会经 `roundSnapshot` 进入历史快照（实测 `SNAPSHOT_SOURCE_KEYS ["checked","retained","deduped","completeWorks","partialWorks","pendingPages","newPages"]`），从而在「更早抓取历史」多显示 4 个英文键。属 seq 330 已列欠账（「完整字段不足」）范围内，本轮只登记，不新增阻断。 |
| O04 | `TasksPage.vue:227-231` 左栏待恢复只在「列表已有行」时结算；列表确证为空（无任何任务）或窄屏详情态下 `pending.left` 会长期挂起。不会反复拉回（未被应用即无副作用），当前用例未覆盖该路径。 |
| O05 | `counters.js:47` `deduped = rows.length - checked` 的口径是「同来源重复登记行数」，与 G-CAND-329「去重」的逐字对应关系未在原件中找到定义，建议随 seq 315 的账目核对一次。 |
| O06 | `verify-readers.mjs` 对 `TEST_ONLY` 只登记不阻断（`:17`），当前 92 条 TEST_ONLY 属既有登记面；E03 指出的是 `tests` 侧死导出连 `TEST_ONLY` 都统计不到（产出面不扫 tests）。 |

**6. 五项逐条表态**

1. **功能完整：不通过。** 十条中 8 条已用本轮实跑关闭（证据见 §2），但 M3-SR-E10① 的倒序义务无执行路径（E01），M4-SR-E11 的 282「程序重启」义务无任何运行证据却判已关闭（E02）。
2. **模块化：通过（就本轮可机检范围）。** `SIZE_OVER_20000=0`；`node --test` 812/811/0/1 说明领域可脱离 UI 测试；`task-routes.test.js` 拆分按「列表/详情骨架、ui_pref、只读纪律」与「最近一轮成果/历史轮次/来源进度投影」两族切分，`task-routes-round.test.js:4` 仍复用 `_task-fixture.js` 唯一夹具，不是搬运命名空间；`task-page.spec.js` 19334 B（余 666 B）已在 r2 §2 提示下次新增须再拆。
3. **禁止补丁套补丁：未发现独立阻断。** 可靠观测时间只在 `port-observer-query.js:177-178`；公网判定只在 `port-observer.js:29-53`；来源级计数只在 `counters.metricsFor`；详情请求身份只在 `TasksPage.loadDetail` 的 `detailSeq`；滚动方向只在 `scroll-visibility.js:24-30`（hub 只转交容器与当次位置，不重算方向）。未发现覆写、兼容层或旁路。
4. **禁止给不存在的东西加判定／无调用方公开面：不通过。** `_task-payload.js:150` 死导出（E03），且现有机检覆盖不到该类。
5. **良好的修改空间：基本成立。** 来源详情字段集单点声明（`labels.js:301-309`，7 项数据驱动渲染）；两栏恢复按分量各自结束；显隐指令对任意数量容器成立；`deduped`/`pendingPages` 与既有 `checked`/`newPages` 同源 `metricsFor`，未引入第二套统计口径。E02 暴露的是「证据账」而非结构重复，不据此判第 5 项失格。

**7. 结论**

七项 gate 全绿（812/811/0/1、149 passed、`SIZE_OVER_20000=0`、四条校验器 PASS），但 gate 绿不等于交付闭合：10 条中 8 条经本轮实跑关闭，`M3-SR-E10` 的倒序断言在真实数据下永不执行（M3M4-FR-E01），`M4-SR-E11` 的 282「程序重启」义务无运行证据却判已关闭（M3M4-FR-E02），另有同 SR2-E02 同类的无消费者导出（M3M4-FR-E03）。五项中第 1、4 项不成立。

FINAL: FAIL/3
