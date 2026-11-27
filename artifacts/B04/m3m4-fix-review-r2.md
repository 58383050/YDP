# B04 · M3+M4 整改 r3 —— 施工一审 r2（同一席续审）

判据 = 项目最高要求（AGENTS.md，五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m3m4-srfix-r3.md`（自称 E01/E02/E03 全关闭）、`artifacts/B04/m3m4-fix-review-r1.md`（本人 r1，`FINAL: FAIL/3`）、`artifacts/B04/evidence/m3m4-srfix-r3-{node,e2e,e2e-target,gate,probe,counterexample}.txt`。范围＝M3+M4 全量交付（与二审对等），不只三条。

只读约束遵守情况：本轮仅写本文件；`src/`、`tests/`、`tools/`、其余 `artifacts/B04/` 文件未改；无 `git add/commit/stash/checkout`；未起子代理。**唯一例外**：为复现 E01 反例，按报告给出的改法临时互换 `_port-payload.js` 两条 `ts`，跑完立即还原，候选哈希前后一致（见 ①）。

---

## ① 候选哈希与 gate 实际输出

### 1.1 候选哈希（改动前 / 反例还原后）

```
$ node D:/tmp/srfixhash2.cjs
…
TOTAL_BYTES=548055 FILES=70 MISSING=0      ← 本轮开始
TOTAL_BYTES=548055 FILES=70 MISSING=0      ← 反例还原后
```

说明：`tests/e2e/dashboard/_port-payload.js` 因反例临时改写再还原，**内容哈希未变**（上表为全量 70 文件字节数/文件数；mtime 变更是本人操作痕迹，不是 r3 改动）。

### 1.2 `node --test`（全仓，裸命令）

```
$ node --test
ℹ tests 813
ℹ suites 0
ℹ pass 812
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 16036.6451
EXIT=0
```

### 1.3 `node --test`（r3 报告用的窄口径）

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 722
ℹ suites 0
ℹ pass 721
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14258.3198
EXIT=0
```

两个数字都对，差额有确定来源（见 ⑤ 观察项 O-1，不是「多轮追加」）。

### 1.4 端到端（PowerShell，避开 Git Bash 的 PATH 问题）

```
$ node node_modules/@playwright/test/cli.js test --workers=1
  ok 150 [chromium] › tests\e2e\smoke.spec.js:5:1 › m0-smoke-empty-shell (363ms)
  150 passed (2.2m)
EXIT=0
```

### 1.5 单文件体积

```
$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
SIZE_OVER_20000=0
```

### 1.6 四支校验器

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0

$ node tools/verify-readers.mjs
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:48)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=798
EXIT=0

$ node tools/verify-batch-table.mjs B04
PASS T5 状态与证据
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 98 / 未实现 214 / 待依赖 3
PASS BATCH-TABLE B04
EXIT=0
```

### 1.7 表格重生成（判定「是否工具产出、非手改」）

```
$ sha256sum artifacts/B04/rule-table.md
e18761eab1875cf1074a7a545ae6172b272f59c82850d02fd8595222e8fa40eb
$ node tools/export-batch-table.mjs B04
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
$ sha256sum artifacts/B04/rule-table.md
e18761eab1875cf1074a7a545ae6172b272f59c82850d02fd8595222e8fa40eb
IDENTICAL=yes
```

结论：`rule-table.md` 是导出器确定性产物，与 `fill.json` 一致，无手改痕迹。

### 1.8 目标用例（本人实跑）

```
$ node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/port-card-states.spec.js tests/e2e/dashboard/port-monitor.spec.js --workers=1
18 passed (11.6s)
```

其中含 `port-card-states.spec.js:68`「221/233 事件默认倒序…」与 `port-monitor.spec.js:123`「221/233 详情（真实服务）…」。

### 1.9 跨进程用例单跑

```
$ node --test tests/integration/crawl/ui-prefs-restart.test.js
✔ 282 退出再启动程序：分栏比例跨进程恢复（同一 data dir，两次独立进程） (1305.165ms)
ℹ tests 1 / pass 1 / fail 0 / duration_ms 6471.9881
EXIT=0
```

---

## ② E01 / E02 / E03 判定

### 2.1 E01（事件默认倒序）——**主张成立，但改法带出一条新缺陷**

主张成立的三条依据，均本人复核：

1. **断言落在真实渲染路径、≥2 条确定性事件、无兜底**：`tests/e2e/dashboard/port-card-states.spec.js:68-89` 先 `await expect(rows).toHaveCount(2)`（`:74`），再取两行 `port-card-event-time` 文本（`:80-82`），`expect(times[0]).toBeGreaterThan(times[1])`（`:85`）。全文无 `if (eventCount > 1)`、无 `else`、无空态替代。
2. **反例可复现、数字逐位一致**：按报告改法把 `_port-payload.js:70-71` 两条 `ts` 互换后单跑，得
   `Error: 首行必须严格晚于次行` / `Expected: > 22380` / `Received: 22360` / `at port-card-states.spec.js:85:34` / `1 failed`。
   与 `evidence/m3m4-srfix-r3-counterexample.txt` 的 22380/22360 完全一致，且该数值是**渲染出的 `HH:MM:SS` 换算秒**，证明比较吃的是真实 DOM 文本、不是常量。
3. **义务在两侧都有人接**：UI 侧由本用例承接；服务端排序由真实 DB 路径承接——`src/server/crawl/repository.js:309` `ORDER BY ts DESC, id DESC`，`tests/integration/crawl/port-observer.test.js:175/197` 用真实 sqlite 断言 `events[0].ts >= events[1].ts`；纯聚合层另有 `tests/unit/crawl/port-observer-query.test.js:272`。`port-monitor.spec.js:144-147` 写明了归属，不是两边各写一半。

**但**：r3 删掉整段 `if/else` 时，把 `else` 分支里唯一的「无事件→空态文案」断言一并删掉，且未在任何地方补回（详见 ③ FR2-E01）。这不是「倒序义务」的缺口，是**同一次删除带出的覆盖回退**，按最高要求 1 判阻断。

### 2.2 E02（seq 282 跨进程）——**主张成立**

- 用例确为跨进程：`tests/integration/crawl/ui-prefs-restart.test.js:30` `spawn(process.execPath, [MAIN])` 起真实服务，`:71` 第一次、`:92` 第二次，同一 `dataDir`（`:66` `mkdtempSync`）、不同空闲端口；`:56-63` `SIGTERM` ＋ 5s `SIGKILL` 兜底；`:88` 断言第一次进程真的结束；`:94` 断言 `second.child.pid !== firstPid`；`:96` 第二次 `GET` 读回 `'0.42'`。
- 排除假阳性：`:76` 先断言全新数据目录下为 `null`（排除默认值/硬编码），再 `PUT`；读回值只能来自磁盘 `ui_pref`（014）。
- 账目一致：`fill.json` seq 282 `plan` 写「重启由独立进程用例断言（ui-prefs-restart.test.js）」，`ev` 含 `ui-prefs-restart.test.js:65`、`task-routes.test.js:214`、`task-page.spec.js:24`，三条指针均实存（行号已核）；`status=已实现`。
- 表格由 `export-batch-table.mjs B04` 重生成且字节一致（1.7）。

结论：E02 关闭。**但**同一次改名遗留了三行死指针（见 ③ FR2-E02），属账目层缺陷，不在本项主张内，另行阻断。

### 2.3 E03（`_task-payload.js` 死导出）——**主张成立**

- `grep -rn "FIXTURE" src tests tools` → 0 命中（EXIT=1）。
- 文件现 148 行，末行 `}`；`NOW`（`:5`）/`HOUR`（`:6`）在 `:13/:14/:27/:45-48/:55/:92/:97` 仍被使用，删除未留死码。
- 未改名复活：文件现存 3 个导出 `taskList`（`:21`）、`taskDetail`（`:106`）、`installTaskRoutes`（`:112`），均有消费者（`task-page/task-scroll/task-identity/task-sup/task-split-ratio` 五个 spec）。
- 盲区登记属实：`tools/verify-readers.mjs` 只扫 `src/**/*.js`，tests 侧死导出机检不到，本轮靠人工 grep——与报告一致。

结论：E03 关闭。

---

## ③ 新缺陷

### M3M4-FR2-E01 · 删除 `if/else` 时把「无事件→空态」断言一并删掉，未在别处承接

- **现象**：r3 改前 `port-monitor.spec.js` 的 `else` 分支断言 `port-card-detail-events-empty` 可见（r1 报告 `:78` 已记录该分支原文）。r3 删除整段后，全仓再无任何用例断言该状态。
- **复现**：
  ```
  $ grep -rn "port-card-detail-events-empty" tests/
  （无输出，EXIT=1）
  $ grep -rn "本次运行暂无已记录事件" tests/
  （无输出，EXIT=1）
  ```
  而该状态是**真实可达**的：`src/web/dashboard/PortCardDetail.vue:53-55` 在 `filteredEvents.length === 0` 时渲染 `EVENT_EMPTY`（`src/web/dashboard/labels.js:146`「本次运行暂无已记录事件」），新起的服务 8 口 `events` 恒为 0（`evidence/m3m4-srfix-r3-probe.txt`）。
- **违反**：最高要求 1（规则落地须有可运行证据）——221/233 的「不追溯补造未采集事件」在空列表这一侧失去唯一断言；同时违反本轮的核查点「删掉的义务是否在别处真的承接」。
- **为何阻断**：不是风格问题。原断言是确定性的（真实服务必然 0 事件），删掉后「无事件时不得编造行、须显空态」没有任何测试能红；将来 `filteredEvents` 或空态分支被改坏，全绿不会报警。
- **最小修法**（择一，勿两处都写）：
  1. 在 `port-card-states.spec.js` 展开 7912（`_port-payload.js:48` `events: []`，确定性空），断言 `port-card-detail-events-empty` 可见且文案为 `EVENT_EMPTY`；或
  2. 在 `port-monitor.spec.js:123` 的真实服务用例末尾补回空态断言（该服务 0 事件，`events` 恒空）。
  并在报告里说明这条断言是「迁移」而非新增。

### M3M4-FR2-E02 · `fill.json` 三行证据指向已不存在的用例名（改名未回填）

- **现象**：`port-monitor.spec.js:123` 的用例已改名为「221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备」，但 `fill.json` 的 221（G-CAND-229）、225（G-CAND-233）、233（G-CAND-245）仍写旧名「221/233 详情：本次运行口径注明＋事件列表内部滚动＋HTTP 状态类别筛选（筛选只改呈现）」。
- **复现**：
  ```
  $ grep -o "221/233 详情[^」]*" artifacts/B04/fill.json | sort | uniq -c
        1 221/233 详情事件列表：本次运行范围、倒序直出、类别与出口观测行同列
        3 221/233 详情：本次运行口径注明＋事件列表内部滚动＋HTTP 状态类别筛选（筛选只改呈现）
  $ grep -rn "本次运行口径注明＋事件列表内部滚动" tests/
  （无输出，0 命中）
  ```
- **违反**：最高要求 1（「已实现」须附可运行证据）与 M 出口判据「交付登记须附可运行证据」；按第二段口径，这类行属「证据命令跑不通」。
- **为何阻断**：三行状态都是 `已实现`，其 e2e 证据名已解析不到；同时 r3 新建的倒序用例（`port-card-states.spec.js:68`）没有被任何账目行引用，E01 的关闭在权威账目里不可见。虽每行另有 unit/integration 证据，但「证据串里的用例名必须存在」是机检口径，不能靠人工记。
- **最小修法**：把 221/225/233 的 `ev` 改为现名（225 的「（详情在展开卡内直出）」后缀可保留）；在 233 的 `ev` 增加 `tests/e2e/dashboard/port-card-states.spec.js:68`「221/233 事件默认倒序…」；重跑 `node tools/export-batch-table.mjs B04` 与 `node tools/verify-batch-table.mjs B04`。
- **归属说明**：改名发生在 r2（本人 r1 已记录改名，但未查账目指针，属 r1 漏项），r3 只回填了 282。本轮按全量范围判定，不因「不是 r3 引入」而放过。

---

## ④ 五项逐条表态

1. **功能完整 —— 不满足**。E01 的倒序、E02 的跨进程、E03 的删除均成立且有实跑证据，gate 全绿；但 FR2-E01（空态断言无承接）与 FR2-E02（三行死指针）使 221/233 的证据链不完整、账目不可机检。
2. **模块化 —— 满足**。改动全在 `tests/`（4 个文件，最大 9979 B）与账目；未新增源文件/层；`SIZE_OVER_20000=0`；新用例独立成文件，职责单一。
3. **禁止补丁套补丁 —— 满足**。E01 是删掉永不执行的分支、把义务落到能执行的唯一夹具；E02 是新增独立进程用例而非在旧断言上加备注；E03 是删除而非改名保留。倒序义务只有一处 UI 权威断言，服务端排序由 DB 路径用例承接，不是双实现。
4. **禁止给不存在的东西加判定 —— 满足**。删除的是零消费者导出与恒假分支；未新增无调用方公开面；`verify-readers` 盲区如实登记未加空校验。附带指出：FR2-E01 是「该有的断言没了」，不是「给不存在的东西加判定」，两者不可混判。
5. **良好修改空间 —— 不满足**。同一个事实（`port-monitor.spec.js:123` 的用例名）在 `fill.json` 三处仍是旧值，改名时未同步，属「同一事实多处表示且已不一致」；修法只需改三行 `ev` ＋ 重生成表格，不牵涉产品代码。

---

## ⑤ 未验证项与观察项（分开登记）

### 未验证项（本轮未取证，不据此判 PASS/FAIL）

- U-1：未逐条点开 `evidence/m3m4-srfix-r3-e2e.txt` 的 150 条用例名核对（只核了末行 `150 passed (2.2m)` 与本人重跑一致）；单条通过与否以本人重跑为准。
- U-2：未核对 `proof.js` 截图产物的张数与内容（本轮义务不涉及截图）。
- U-3：未在 POSIX 环境复跑 `SIGTERM` 分支（Windows 下 `kill('SIGTERM')` 走 TerminateProcess，`signalCode` 可能为 null 而 `exitCode` 非 null；用例已用两者取或，不构成假证，但 POSIX 行为未实测）。

### 观察项（不阻断，建议下一轮一并处理）

- **O-1 · r3「计数口径说明」的归因是错的（数字本身没错）**。r3 称「上一轮 812 是多轮追加产物，含重复段」。实测：`evidence/m3m4-srfix-r2-node.txt` 只有 1 个 `ℹ tests 812`、1 个 `duration_ms`，是**单次运行**；810 条 `✔`、719 个唯一名，重复的 91 条来自 `artifacts/B03/snapshots/m01-closed/tests/**` ——裸 `node --test` 从仓库根扫描时会连带发现这份归档快照（12 个文件、静态计数正好 91），`722 + 91 = 813`，与两次实测逐位吻合。故：
  - 722 是**真实且更正确的口径**（113 个 `*.test.js`、声明 722 条，本人独立计数一致）；
  - 但「812 是追加产物」这一句不成立，应在报告中改正，避免以后用错误前提解释数字。
  - 建议后续 gate 固定写显式路径（或 `--test` 加排除），别让归档快照混进计数。
- **O-2 · `_port-payload.js` 的「同形」只在顶层成立**。顶层 21 键与 `buildPortView` 完全一致（实测 `ONLY_PAYLOAD=[] ONLY_PROD=[]`）；但事件对象只有 5 键（`ts/kind/reqKind/outcome/status`，7918 多 `error`），生产 `portEvents` 恒发 11 键（另有 `category/conflictWith/verified/exitIp/nodeRef`）。当前 `PortCardDetail.vue` 只读其中 `ts/kind/reqKind/outcome/status/error/exitIp`，故不掩盖缺陷；但文件头注释「形状逐字段对齐」言过其实。建议补齐事件键，或把注释改成「顶层同形，事件仅列被消费字段」。
- **O-3 · 新用例的循环对 n=2 是冗余**。`:86-88` 的 `for` 在 2 行时只有一次迭代，且 `times[1] <= times[0]` 已被 `:85` 的严格大于蕴含。留着无害，但按「不为以后可能写回退」可删。
- **O-4 · 本人反例操作的痕迹**。`_port-payload.js` 的 mtime 因临时改写而变，内容哈希与候选一致（548055/70）；报告此点以免主控误判「仓库被改」。

---

## 结论

r3 的三条主张在**功能层面**都成立：E01 的倒序断言真的执行且反例会红（本人复现数字逐位一致），E02 是真跨进程（两次 spawn、不同 PID、SIGTERM、同 data dir、null 对照），E03 是删除而非改名。gate 九项本人实跑全绿。

但本轮带出两条必须修的缺陷：删 `if/else` 时把「无事件→空态」断言一并删掉且无处承接（FR2-E01）；三行账目证据指向已不存在的用例名、新倒序用例未入账（FR2-E02）。两条都是「证据链」问题而非产品行为问题，修法各在 1—3 行内，但按最高要求 1 与 M 出口判据不能放过。

FINAL: FAIL/2
