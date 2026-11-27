# B04 M5 施工二审 FAIL/6 整改 r3

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**：超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

范围：只做二审 r1 的 E01—E05；E06 按派单不做（环境性 EPERM，主控已在本地跑绿）。
前两轮 6 条（r1 的 E01—E03、r2 的 B01—B03）**未触碰**：本轮未改 `createResults` 的导出形态、未改 `PAGE_SIZE`、未改 `sourceRank` 单一权威的收敛方式。

基线（派单给出）：`FILES=344 TOTAL_BYTES=2481854 MANIFEST_SHA256=acd3f4cf…729c`。
本轮终态：`FILES=347 TOTAL_BYTES=2504612 MANIFEST_SHA256=80ece86947df8fbceb3215133e8ace7c5587d80029fa13c60f1c23d4e2ac3b0b`。
差异恰为 3 个新增文件：`src/server/crawl/source-order.js`、`tests/integration/crawl/task-other-sources.test.js`、`tests/e2e/dashboard/task-other-sources.spec.js`。

---

## E01 · 331／332／338 任务三面缺统一「其他来源」组

**现象（二审反例）**：真实内存库写入 `storedSources=[Y,K,Q]` 后，`taskDetail` 返回
`sourceProgress=[Y,P,D]`、`lastRoundSources=[Y,P,D]`——K/Q 被丢弃；`TaskSourceProgress.vue:75-79`
按三来源过滤、`TaskLastRound.vue:6-29` 无其他来源分区、`TaskHistory.vue:31-45` 平铺真实来源无统一父组。

**改法（判定唯一、UI 只消费）**

| 位置 | 改法 |
|---|---|
| `src/server/crawl/source-order.js:1-23`（新） | 唯一权威：`MAIN_SOURCE_KEYS=['Y','P','D']`、`sourceRank`、`isMainSource`、`orderSourceKeys`。成果页与任务三面共用 |
| `src/server/crawl/results.js:32-38`、`:51` | 来源行带 `main: isMainSource(key)`；排序改用 `sourceRank`（删掉本文件内的 `REGISTERED_SOURCE_ORDER`） |
| `src/server/crawl/task-view.js:101-112`、`:134-136`、`:196-198` | `sourceKeys`＝三主来源 ∪ 快照来源 ∪ 统计来源；`sourceProgress`／`lastRoundSources`／历史快照统一投影 `{key, main, …}`，不再只映射 Y/P/D |
| `src/web/dashboard/TaskSourceProgress.vue:6`、`:41-46`、`:88-91`、`:118-119`、`:139-146` | 主卡 `v-for="s in mainSources"`，低频进 `<OtherSourcesGroup :items="otherItems">`；切任务重置 `otherOpen/otherExpanded` |
| `src/web/dashboard/TaskLastRound.vue:8`、`:32-37`、`:91-94`、`:115`、`:123-127`、`:136-137` | 同上；`opened` 只在主卡里找 |
| `src/web/dashboard/TaskHistory.vue:34`、`:47-54`、`:131-140`、`:155-166` | 每轮主来源逐源 + 低频统一父组；空态＝主来源与低频同时为空 |
| `src/web/dashboard/ResultsArtistGroups.vue:30`、`:46-47`、`:109-112` | 删掉本文件 `MAIN_SOURCES`，改读服务端 `main` 标记——与任务面同一判定 |

**红态（真实内存库，非 mock）** — `artifacts/B04/evidence/m5-r3-e01-before.txt`
```
✖ 331 当前任务进度：真实低频来源 K/Q 不得被丢弃，三主卡保持身份
✖ 332 最近一轮成果：低频来源归入统一其他来源组，不与三主卡混同
✖ 332 更早抓取历史：每轮来源投影带 main 标记，低频来源同样归入其他组
✖ 334 无真实低频时不给空条目：只有主来源的任务三面都只含 Y/P/D
actual: [ 'Y', 'P', 'D' ]   expected: [ 'Y', 'P', 'D', 'K', 'Q' ]
ℹ pass 0 / fail 4
```

**绿态** — `artifacts/B04/evidence/m5-r3-e01-after.txt`
```
✔ 331 … ✔ 332 … ✔ 332 … ✔ 334 …
ℹ tests 4 / pass 4 / fail 0
```
UI 面（真实服务 + 路由注入载荷）— `artifacts/B04/evidence/m5-r3-e01-ui.txt`
```
ok 1 … 334 只有主来源的任务：进度/最近一轮/历史三面都不渲染空的「其他来源」组
ok 2 … 331/332/333 低频来源 K/Q：三面都进统一父组、默认收起、三主卡身份不变
ok 3 … 336/337/338 低频子详情可同时展开；真正切换任务后新对象全部重置
3 passed
```

**影响文件:行**：`src/server/crawl/source-order.js:1-23`；`src/server/crawl/results.js:32-38,51`；
`src/server/crawl/task-view.js:5,101-112,134-136,196-198`；`TaskSourceProgress.vue:6,41-46,88-91,118-119,139-146`；
`TaskLastRound.vue:8,32-37,91-94,115,123-127,136-137`；`TaskHistory.vue:34,47-54,131-140,155-166`；
`ResultsArtistGroups.vue:30,46-47,109-112`；测试 `tests/integration/crawl/task-other-sources.test.js`、`tests/e2e/dashboard/task-other-sources.spec.js`。

---

## E02 · 354／355 拼音派生越界到别名与合法账号

**现象（二审反例）**：画师1 显示名 `Actual`、有效别名 `小明`、账号显示名 `星空猫`；画师2 显示名 `小明`。
`q=xiaoming` 期望 `[2]` 实得 `[1,2]`；`q=xkm` 期望 `[]` 实得 `[1]`；`artist-panel` 列表同样复现。
根因：`results.js:23-29` 把所有字段拍平成一个字符串数组，`search-match.js:78` 对每个字段都做拼音派生。

**改法（字段类别保留到匹配函数，不靠拼接后猜）**
- `src/server/crawl/results.js:16-24`：`fieldsOf` 返回 `{ texts, pinyinNames }`——`texts`＝显示名＋有效别名＋已有合法账号（UID/显示名）；`pinyinNames` 只放真实显示名。
- `src/server/search-match.js:75-85`：`matchesTerm(fields, term)` 对 `texts` 只做普通连续包含，对 `pinyinNames` 才做拼音/首字母派生。
- `src/server/artist-panel/query.js:75-76`：列表页拼音派生只对 `row.name`。
- **契约变更说明（有意为之）**：`matchesTerm` 的入参由「字符串数组」变为「类别对象」。调用点只有两处并已同步：`src/server/search-match.js:91`（`matchesTerms` 内部）与 `tests/unit/server/search-match.test.js`（辅助函数 `fields(texts, pinyinNames)`）。全仓 `grep "matchesTerm("` 无第三处，未新增公开面。

**红态** — `artifacts/B04/evidence/m5-r3-e02-before.txt`（探针 `m5-r3-e02-probe.mjs`：真实内存库 + 真实 HTTP 路由 + 真实 `listArtistPanel`）
```
surface=results     q=xiaoming      expected=[2]  actual=[1,2]  FAIL
surface=results     q=xm            expected=[2]  actual=[1,2]  FAIL
surface=results     q=xingkongmao   expected=[]   actual=[1]    FAIL
surface=results     q=xkm           expected=[]   actual=[1]    FAIL
surface=artist-panel q=xingkongmao  expected=[]   actual=[1]    FAIL
surface=artist-panel q=xkm          expected=[]   actual=[1]    FAIL
cases=6 fail=6
```

**绿态** — `artifacts/B04/evidence/m5-r3-e02-after.txt`
```
surface=results     q=xiaoming      expected=[2]  actual=[2]  OK
surface=results     q=xm            expected=[2]  actual=[2]  OK
surface=results     q=xingkongmao   expected=[]   actual=[]   OK
surface=results     q=xkm           expected=[]   actual=[]   OK
surface=artist-panel q=xingkongmao  expected=[]   actual=[]   OK
surface=artist-panel q=xkm          expected=[]   actual=[]   OK
cases=6 fail=0
```
单测同步新增 `tests/unit/server/search-match.test.js:31`「354/355 拼音派生只对真实中文显示名：别名与合法账号不派生（授权边界）」，该文件 8/8 绿。

**影响文件:行**：`src/server/crawl/results.js:16-24`；`src/server/search-match.js:75-85`；
`src/server/artist-panel/query.js:75-76`；`tests/unit/server/search-match.test.js:15,31-42`。

---

## E03 · 四条验收断言逃逸

四条都是**加固**（断言变严、分支必执行），不是放宽、不是跳过。

### (a) 334 父组未展开 → 「空组隐藏」不可达
- **改法**：`tests/e2e/dashboard/results-artist-groups.spec.js:78-85`——先点开第 0、3 个画师组，断言 `artist-group-body` 可见、`artist-source` 非 0，再断言 `other-sources` count=0。
- **红态**（注入「空组也渲染」：`OtherSourcesGroup.vue` `v-if="items.length > 0"` → `v-if="true"`）：
  `Expected: 0 / Received: 1`，`unexpected value "1"`（`artifacts/B04/evidence/m5-r3-e03-before.txt`）。
- **绿态**：`ok … 331/332/333/334 其他来源组…`（`m5-r3-e03-after.txt`）。

### (b) 418 无法区分 12px 与 14px 命中宽
- **改法**：`tests/e2e/dashboard/results-toast-region.spec.js:53-55`——断言滑块 `::before` 命中层的**实测声明值**为 `14px`（这是能区分 12/14 的判据），行为面再验 `dragBy(-6.2) > 0`、`dragBy(-10) === 0`（命中区确实超出可视 5px）。
- **红态**（`tokens.json` `toastThumbHitPx` 14→12）：`Expected: "14px" / Received: "12px"`。
- **绿态**：同一用例通过。

### (c) 247 只有 `cardCount===0` 才验空态
- **改法**：`tests/e2e/dashboard/port-monitor.spec.js:159-162`——删掉 `if (cardCount === 0)`，无条件断言 `port-card` count=0 且空态文案可见（二者互斥）。
- **红态**（空态分支旁注入一张假卡）：`Expected: 0 / Received: 1`。
- **绿态**：同一用例通过。

### (d) port-observer 夹具只有 1 条事件 → `>=2` 分支永不执行
- **改法**：`tests/unit/crawl/port-observer.test.js:106-108,114-115`——夹具补第二条同口事件（429），断言 `events.length === 2` 后无条件比较 `events[0].ts >= events[1].ts`。
- **红态**（夹具退回 1 条）：`actual: 1, expected: 2`。
- **绿态**：`ℹ tests 9 / pass 9 / fail 0`。

**还原证明**：四处注入全部还原，`cmp` 与注入前备份字节相同；重建产物文件名与大小与注入前一致（`index-CC_c36Gt.js 298.84 kB`、`index-Czin8n1l.css 752.35 kB`）。

**影响文件:行**：`tests/e2e/dashboard/results-artist-groups.spec.js:78-85`；`tests/e2e/dashboard/results-toast-region.spec.js:53-55`；
`tests/e2e/dashboard/port-monitor.spec.js:159-162`；`tests/unit/crawl/port-observer.test.js:106-115`。

---

## E04 · KPI 顺序存在两个活权威

**现象（二审实测）**：`results.js:125` 服务端固定序列；`BatchKpiCards.vue:29,45` 另持同一顺序并重排。
`kpiInput=["partialWorks","completeWorks","newPages"]` → `rendered=["newPages","completeWorks","partialWorks"]`。

**改法**：`src/web/dashboard/BatchKpiCards.vue:43-50` 删除 `KPI_ORDER` 与重排，`cards()` 直接 `this.kpis.map(...)`——按服务端到达顺序渲染；顺序唯一权威留在 `src/server/crawl/results.js:121-126`（`overview.kpis`）。

**红态**（把 `KPI_ORDER` + sort 注回 `cards()`）— `artifacts/B04/evidence/m5-r3-e04-before.txt`
```
Error: expect(received).toEqual(expected) // deep equality
  Array [
-   "partialWorks",
-   "completeWorks",
    "newPages",
+   "completeWorks",
+   "partialWorks",
  ]
1 failed / 8 passed
```

**绿态** — `artifacts/B04/evidence/m5-r3-e04-after.txt`：`9 passed`，其中
`ok … 431/435 三卡顺序唯一权威＝服务端下发序列：客户端按到达顺序渲染、不重排`。
零残留：`grep -rn "KPI_ORDER" src/` → 0 hits。

**影响文件:行**：`src/web/dashboard/BatchKpiCards.vue:43-50`；`tests/e2e/dashboard/results-kpi.spec.js:40-55`。

---

## E05 · 死字段与不可达回退

| 项 | 改法 | 证据（实际输出） |
|---|---|---|
| `ResultsPage.vue:97 pageSize: 20` 只有定义无读者 | 从 `emptyData()`（`ResultsPage.vue:93-103`）删除该键 | `grep -rn "pageSize" src/web/` → **0 hits** |
| `results.js:70` `sourceOptions ? … : REGISTERED_SOURCE_ORDER.map(…)` 回退 | 去掉可选性与回退，`sourceOptions` 改为必传并直接调用（`results.js:12`、`:67-69`）；删掉 `REGISTERED_SOURCE_ORDER` | 唯一生产构造点 `results-routes.js:61` 恒传该函数；签名与构造点一致，无默认值 |
| `results.js:24` `artistFacts` 空结果回退 | `fieldsOf` 直接 `const facts = artistFacts(artistId)`（`results.js:16-24`），不再 `?? {}` | 唯一生产构造点 `results-routes.js:40-52` 恒返回对象；`grep` 显示仅 `results.js:12,17` 与 `results-routes.js:40,61` 四处引用 |

未新增任何公开面来「消除」上述项，未编造调用方（第 4 项）。

**影响文件:行**：`src/web/dashboard/ResultsPage.vue:93-103`；`src/server/crawl/results.js:12,16-24,67-69`。

---

## E06 · 按派单不做

只读沙箱 `EPERM` 属环境问题，主控已在本地跑绿；本轮不重复实现。下面 gate 的完整输出即本地实跑结果。

---

## 附：证据表指针随本轮改动同步

本轮改动使测试文件行号整体位移，`artifacts/B04/m5-seq-table.md` 的 121 行指针随之漂移。
已按「测试列必须指向 `test(` 声明行、代码列必须指向真实声明行」重算并重生成（生成器 `artifacts/B04/gen-m5-seq-table.py`），
自检：`m5-check-loc.cjs` → `issues = 0`；`m5-check-symbol.cjs` → `zero-token-hit = 0`。
表头测试计数同步为 `node --test 864 例（863 pass / 1 skip / 0 fail）＋ playwright 213 passed`。

---

## Gate 实际输出

完整输出：`artifacts/B04/evidence/m5-r3-gate.txt`（含每条的完整命令与结果）。

| # | 命令 | 结果 |
|---|---|---|
| 1 | `node --test` | `tests 864 / pass 863 / fail 0 / skipped 1` |
| 2 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 3 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 4 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| 5 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=816` |
| 6 | 单文件体积（代码扩展名 >20000 B） | `code-ext count=0`（唯一超限为 `pinyin-table.json` 数据字典，非代码扩展名） |
| 7 | `node node_modules/vite/bin/vite.js build` | `✓ 579 modules`，`index-CC_c36Gt.js 298.84 kB` |
| 8 | `npx.cmd playwright test` | `213 passed (1.1m)` |

环境说明：Git Bash 下 `npm.cmd` / `npx.cmd` 因 cmd.exe 不继承 PATH 报 `'node' 不是内部或外部命令`，
故 build 用 `node node_modules/vite/bin/vite.js build`、e2e 在 PowerShell 下 `npx.cmd playwright test`；
两者与 `npm run build` / `npx playwright test` 是同一条命令链，不涉及代码或配置改动。

---

## 五项逐条表态

| 项 | 本轮自证 |
|---|---|
| 1 功能完整 | E01—E05 每条都有红→绿两段实际输出（文件已列），seq 331/332/334/336/337/338/340/350/351/353/354/355/361/418/431/435 等均有可运行证据；证据表 121 行 `in` 121、指针自检 0 问题 |
| 2 模块化 | 新增仅 1 个领域模块 `source-order.js`（24 行，无 UI 依赖，可单测）；依赖单向 server→web；代码扩展名 >20000 B count=0 |
| 3 禁止补丁套补丁 | 「主/其他」判定只在 `source-order.js` 一处，成果页与任务三面全部消费同一标记；未加兼容层、未覆写旧实现（`ResultsArtistGroups.vue` 的本地 `MAIN_SOURCES`、`task-view.js` 的 `SOURCE_KEYS` 是删除而非并存） |
| 4 禁止给不存在的东西加判定 | E05 三个回退/死字段是删除；`matchesTerm` 契约变更同步了两处真实调用点，无新增无调用方公开面；E03 是收紧断言，不是新增产品分支 |
| 5 必须留下良好的修改空间 | 同一事实（谁是主来源、什么顺序）只表示一次；UI 不再各自过滤/排序，后续新增来源只改 `source-order.js` 的登记表 |

---

## 未做与边界

- E06 未做（派单明确不做，环境性）。
- 前两轮 6 条已关闭项未触碰。
- 观察项（O 系列）本轮未处理，仍挂在原报告。
- `artifacts/B04/fill.json`、`artifacts/acceptance/*.csv`、`ledger/`、`AGENTS.md`、`PLAYBOOK.md`、`HANDOFF.md` 均未修改。

M5 FIX R3 DONE closed=5/5 tests=864/863/0 size=count0
