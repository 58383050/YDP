# B04 M5 施工一审 r4（二审 FAIL/6 整改 r3 后全文重审）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m5-srfix-r3.md` 声称关闭 E01—E05。整改产新字节，r3 PASS 作废，本轮范围全文。
只读约束：本轮未改 `src/`、`tests/`、`fill.json`、`ledger/`；临时脚本与临时 e2e 配置只写 `D:/tmp/`。

---

## 0 候选核对（前后各一次）

审核开始、结束各独立复算一次：

```text
FILES=347  TOTAL_BYTES=2504612  MANIFEST_SHA256=80ece86947df8fbceb3215133e8ace7c5587d80029fa13c60f1c23d4e2ac3b0b
```

两次逐字节一致，与派单基线一致；审核期间未产生任何 `src/`、`tests/` 变化。

相对 r3 基线（344 / 2481854）增量 `+3 文件 / +22758 B`，与作者自述的三个新文件吻合：`src/server/crawl/source-order.js`、`tests/integration/crawl/task-other-sources.test.js`、`tests/e2e/dashboard/task-other-sources.spec.js`。

按 mtime 复核本轮实际触碰面共 27 个文件（24 改 + 3 新），其中 `tokens.json`、`NewArtistToasts.vue`、`PortMonitorPage.vue`、`_port-payload.js`、`BatchKpiCards.vue` 是 E03/E04 红态注入后还原的文件，逐项核对无注入残留（`toastThumbHitPx=14`、`::before width: var(--toast-thumb-hit)`、`_port-payload.js` `other: []`、`grep KPI_ORDER src/` 0 命中）。

---

## 1 A · 二审五条实质阻断复核（判据＝代码 + 实跑）

### E01 · 331／332／338 任务三面接入统一「其他来源」组

| 核什么 | 实测 | 结论 |
|---|---|---|
| 服务端三面都带 main 标记、低频来源不丢 | 自建真内存库探针（`D:/tmp/m5-r4-e01.mjs`，真 `createTaskView`，库中真实存 Y/K/Q，另造一轮含 K 的历史快照）：`sourceProgress=[["Y",true],["P",true],["D",true],["K",false],["Q",false]]`、`lastRound=[同]`、`history=[["Y",true],["K",false]]`，`K.checked=1` 保留 | 成立 |
| 三面 UI 不再二次过滤 | `TaskSourceProgress.vue:88-90`、`TaskLastRound.vue:91-93`、`TaskHistory.vue:131-139` 一律 `filter((s) => s.main)`／`!s.main`，读服务端标记；全仓 `grep "'Y', 'P'\|MAIN_SOURCES\|SOURCE_KEYS"` 仅剩 `source-order.js:5` 与 `task-state.js:8`（后者见 O-01） | 成立 |
| 判定权威只有一处 | `isMainSource`／`sourceRank`／`orderSourceKeys` 定义于 `source-order.js:5-23`，消费点 `results.js:7,32,38,51,69`、`task-view.js:5,101-105,112,136,196-198`；无第二份白名单 | 成立 |
| 三个面缺一个即未关闭 | 进度／最近一轮／历史三面均已渲染（`task-other-sources.spec.js:17/34/66` 三条全绿，见 E 段 39 passed） | 成立 |

**E01 本体关闭。** 但同一组接入在任务切换时把父组一并重置，违反 338 自身援引的 339——见阻断 **M5R4-E01**。

### E02 · 354／355 拼音派生授权边界

自造探针（`D:/tmp/m5-r4-e02.mjs`：真内存库 + 真 HTTP 成果路由 + 真 `listArtistPanel`；画师1 显示名 `Actual`、有效别名 `小明`、账号 `uid-actual/星空猫`；画师2 显示名 `小明`）：

```text
OK results  q="xiaoming"     expected=[2] actual=[2]
OK results  q="xm"           expected=[2] actual=[2]
OK results  q="xingkongmao"  expected=[]  actual=[]
OK results  q="xkm"          expected=[]  actual=[]
OK results  q="ming"         expected=[2] actual=[2]
OK results  q="星空"          expected=[1] actual=[1]   # 合法账号显示名，普通包含允许
OK results  q="uid"          expected=[1] actual=[1]   # 合法账号 UID，普通包含允许
OK results  q="小明 星空"     expected=[1] actual=[1]   # 多词 AND 可跨同一画师不同字段
OK results  q="uid xiaoming" expected=[]  actual=[]    # 跨对象不拼接
OK panel    q="xiaoming"     expected=[2] actual=[2]
OK panel    q="xingkongmao"  expected=[]  actual=[]
OK panel    q="xkm"          expected=[]  actual=[]
OK panel    q="星空"          expected=[]  actual=[]    # searchArtists 只查 artist_name（既有语义）
cases=14 fail=0
```

实现面：`results.js:16-24` `fieldsOf` 返回 `{texts, pinyinNames}`，`pinyinNames` 只放 `facts.name`；`search-match.js:75-85` `matchesTerm` 仅对 `pinyinNames` 派生；`query.js:74-77` 列表面只对 `row.name` 派生。别名/账号无拼音路径。**关闭。**

（自造期望中有两条首轮写错——`小明 xiaoming` 应命中画师2（两词都落在同一显示名）、`星空` 在列表面本就不命中（`searchArtists` 只读 `artist_name`）；已按原件语义修正期望后复跑，不构成产品缺陷，见 O-08。）

### E03 · 四处断言逃逸

| 处 | 现断言 | 能否区分反例 |
|---|---|---|
| 334 空组 | `results-artist-groups.spec.js:78-85`：先点开第 0、3 组 → 断言 `artist-group-body` 可见、`artist-source` 非 0 → 再断言 `other-sources` count=0 | 能。父层已展开，若 `OtherSourcesGroup` 去掉 `v-if` 空组会渲染 1 个，count 断言必红 |
| 418 12px/14px | `results-toast-region.spec.js:53-55`：断言滑块 `::before` 的 `getComputedStyle(...).width === '14px'`；行为面再验 `dragBy(-6.2)>0`、`dragBy(-10)===0` | 能。`NewArtistToasts.vue:245-252` `width: var(--toast-thumb-hit)`，token 14→12 时计算值即 `12px`，断言必红 |
| 247 卡数 | `port-monitor.spec.js:157-163`：删除 `if (cardCount === 0)`，无条件断言 `port-card` count=0 且空态文案可见（二者互斥，`PortMonitorPage.vue:27-30` 同一 `v-if/v-else`） | 能。假卡出现则 count≠0 或空态消失 |
| port-observer 事件数 | `port-observer.test.js:97-118`：夹具补第二条同口事件，先 `events.length === 2` 再无条件下标比较 | 能。独立探针 `D:/tmp/m5-r4-e03-observer.mjs` 实测 `events=2 ts=[1700000004000,1700000002000] distinctTs=2`——时间戳确实不同，倒序比较非空转 |

四处均为**收紧**（无条件执行、具体值判定），非放宽、非 skip。**关闭。**

### E04 · KPI 顺序两处活权威

| 核什么 | 实测 | 结论 |
|---|---|---|
| `KPI_ORDER` 一类常量 0 命中 | `grep -rn "KPI_ORDER\|kpiOrder\|KPI_KEYS" src/` → 0（`tests/` 仅 1 处注释） | 成立 |
| 客户端不再重排 | `BatchKpiCards.vue:43-50` `cards()` 直接 `this.kpis.map(...)`，无 sort | 成立 |
| 顺序改动只需改一处 | 成果页三卡顺序唯一来源 `results.js:121-126`；客户端按到达顺序渲染 | 成立（任务面另有一份不同统计范围的序列，见 O-04） |
| 三卡顺序断言仍绿 | `results-kpi.spec.js:40-55` 反向注入 `[partialWorks, completeWorks, newPages]` 后断言渲染顺序＝到达顺序；全套 39 passed 内通过 | 成立 |

**关闭。**

### E05 · 死字段与不可达回退

| 项 | 实测 | 结论 |
|---|---|---|
| `ResultsPage.vue` `pageSize:20` | `grep -rn pageSize src/web/` → 0；`emptyData()`（`:93-103`）已无该键 | 关闭 |
| `sourceOptions` 可选回退 | `results.js:12` 签名必填，`:67-69` 直接 `sourceOptions()`；无默认值、无 `REGISTERED_SOURCE_ORDER` | 关闭 |
| `artistFacts` 空结果回退 | `results.js:17` 直接 `artistFacts(artistId)`，无 `?? {}`；唯一构造点 `results-routes.js:40-52` 恒返回对象 | 关闭 |
| 是否新增公开面换取删除 | 新增模块 4 个导出全部有真实 importer（导入扫描 `exports=185 zero-importers=0`），无新死面 | 成立 |

**关闭。** 服务端载荷仍回 `pageSize` 但无前端读者，见 O-03。

---

## 2 B · 整改是否引入新缺陷／弱化断言

对比基准说明：`D:/tmp/b04-m5-review-r4.md` 是 r4 **派单原文**（4777 B，无断言清单），不能作 r3 断言基线；r3 候选字节已不可得（只有哈希）。因此以二审 r1 记录在案的 r2 基线（AST：`expect=1304 / poll=19 / assert=3497`）作下界，用同一仓库同法计数当前值。

```text
files=179  expect=1344  poll=19  assert=3521  skip=0  toBeTruthy=1
```

| 项 | 判定 |
|---|---|
| 断言数量 | 只增不减：`expect` 1304→1344、`assert` 3497→3521；测试文件 177→179（+2，与新增两个测试文件一致） |
| 是否放宽为 Truthy | 唯一 `toBeTruthy` 仍在 `results-kpi.spec.js:129`，是 `on.t` 解引用前的存在性守卫，后接 `assign2.t-on.t<150`、`off.t-on.t<200`、`toHaveText('12,347 页')` 三条具体值断言；与二审判读一致 |
| 是否新增 skip | `test.skip/describe.skip/it.skip` = 0；`node --test` 的 1 skip 是 `port-qualification.test.js:208` 环境条件跳过（既有，如实保留） |
| 是否删测试 | 无；`results-routes.test.js` 仍 6 用例 37 断言，`task-other-sources.test.js` 4 用例 |
| 是否改夹具迁就实现 | E03 四处均为收紧；E01/E02 夹具为新增真库/真路由用例，未替换既有断言 |

未发现整改引入的断言弱化或新缺陷；**但发现整改引入一处功能回归（E01 段 339），见阻断清单。**

---

## 3 C · 全文复判

### C-1 · 121 行对照表结构

```text
rows parsed = 121
loc with line numbers = 302
issues = 0
status = {"in":121}
duplicate seq = []
loc-with-note checked = 154  zero-token-hit = 0
```

结构、行号、`test(` 声明行校验均通过；`in=121` 形式上成立。**但内容与义务段不一致，见阻断 M5R4-E02。**

### C-2 · 抽验 19 条（331—340 全 10 条 + 9 条跨面）

| seq | 义务段（摘要） | 实现 / 证据 | 判定 |
|---|---|---|---|
| 331 | 低频来源不被丢弃、不硬编码 Y/P/D | `source-order.js:5`；`results.js:29-31`；`task-view.js:101-112`；`task-other-sources.test.js:35` | 成立（表未登记任务面，见 E02） |
| 332 | 统一独立「其他来源」组、保留三主卡身份 | `OtherSourcesGroup.vue:9-44`；三面 `main` 分流；`task-other-sources.spec.js:34` | 成立（同上） |
| 333 | 有低频默认收起 | `OtherSourcesGroup.vue:12`；spec:42-44 验 `data-open=0`、body hidden、count=2 | 成立 |
| 334 | 无低频整组隐藏 | `OtherSourcesGroup.vue:9`；spec:78-85 先展开父层再验 count=0 | 成立 |
| 335 | 逐源纵向一行 | `OtherSourcesGroup.vue:85-88`；spec:94-105 坐标断言 | 成立 |
| 336 | 多低频详情可同时展开 | `OtherSourcesGroup.vue:36`；spec:74-76 两项同时开；任务面 spec:73-76 | 成立 |
| 337 | 再点只收自身、可重开 | spec:77-81；三面 `toggleOtherItem` 按 key 操作 | 成立 |
| 338 | 切画师/任务后子详情重置 | `ResultsPage.vue:113,353-358`；`TaskSourceProgress.vue:118-119`；spec:83-94 | 子详情成立；**父组继承子句未实现（339），见 M5R4-E01** |
| 339 | 父组开合跨对象继承（新对象仍有真实低频才继承） | 成果页 `ResultsPage.vue:349-351`＋store `otherOpen` 单值；任务面 `TaskSourceProgress.vue:118`、`TaskLastRound.vue:126` 无条件 `otherOpen=false` | **不成立（任务面）→ M5R4-E01** |
| 340 | 按正式登记稳定顺序 | `source-order.js:8-11`；`results.js:67-69`；`results-routes.test.js:126-128` 精确 `['Y','P','D']` | 成立 |
| 350 | 显示名/合法账号/有效别名可搜 | `results-routes.test.js:55`；E02 探针 `星空→[1]`、`uid→[1]` | 成立 |
| 354 | 拼音只对真实中文显示名 | `results.js:22`；`search-match.js:82-84`；`search-match.test.js:31`；E02 探针 14/14 | 成立（表未登记边界实现，见 E02） |
| 355 | 全拼＋逐字首字母 | `search-match.js:62-69`；`search-match.test.js:44/50` | 成立 |
| 365 | 来源 OR × 文本 AND | `results.js:94-105`；`results-routes.test.js:100` | 成立 |
| 418 | 命中宽 14px | `NewArtistToasts.vue:245-252`＋`tokens.json:70`；spec:53-55 计算值断言 | 成立 |
| 419 | 最短 32px、不溢出 | `NewArtistToasts.vue:161`；spec:60 起 | 成立 |
| 436 | 窄屏纵排三行、零间隔两横线 | `BatchKpiCards.vue:133-139`；`results-kpi.spec.js:58` | 成立 |
| 438 | 宽屏 1:1:1 等宽紧贴 | `BatchKpiCards.vue:124-131`；spec:20-37 | 成立 |
| 450 | 窗口内只换值不重启 | `BatchKpiCards.vue:63-84`；spec:96-139 实测 `assign2-on<150`、`off-on<200` | 成立 |

### C-3 · 空转断言扫描

`test.skip/describe.skip/it.skip=0`；`toBeTruthy=1`（前置守卫，见 B 段）；二审点名的 `port-monitor.spec.js:160` 条件跳过已删除；`port-observer.test.js:110` 的 `>=2` 分支已由 2 条事件真实执行（ts 4000/2000）。其余条件断言（`port-pool-switch`、`page-facts-*` 等）属固定循环互斥结果或夹具分支，非空转。

### C-4 · 未知不写 0

新增投影一律 `?? null`：`task-view.js:113-114,137-143`、`results.js:39-45,53-57`；历史快照字段原样透传；UI `metricText`/`fieldText` 对 `null` 显示「未知」。未发现以 0 代替未知。

### C-5 · 无消费者公开面

导入扫描：`targets=51 exports=185 zero-importers=0`（r3 为 181，新增 `source-order.js` 4 个导出全部有 importer）。`verify-readers` `PASS ZERO-READER keys=816`（819→816 是 r2 去导出的三条路由键，非覆盖损失）。

### C-6 · 20 KB

代码扩展名 >20000 B：**count=0**（PowerShell 全量扫描，见 E 段）。全文件 >20000 B 仅 1 件：`src/server/pinyin-table.json` 266981 B，静态「汉字→读音」数据表（`search-match.js:10` `JSON.parse` 加载，无逻辑执行），按二审已定口径不违反。

---

## 4 D · 三项「唯一落点」复核

| 事实 | 落点 | 判定 |
|---|---|---|
| 来源顺序 | `source-order.js:8-11` `sourceRank` 唯一定义；`orderSourceKeys:19-23` 组合；`results.js` 三处、`task-view.js` 两处均调用 `sourceRank`，SQL 无 `ORDER BY CASE`（`results-routes.js` 全文件 `ORDER BY` 0） | 单一定义成立；组合表达式在 `results.js:32/51/69` 内联三份，未复用 `orderSourceKeys` → O-02 |
| KPI 顺序 | 成果页 `results.js:121-126`（唯一）；客户端 `BatchKpiCards.vue` 不重排 | 单面唯一成立；任务面 `task-view.js:148-152` 是不同统计范围（轮次汇总）的另一条序列 → O-04 |
| 分页条数 | `results.js:10` `PAGE_SIZE=20` 唯一生产定义；e2e `_results-payload.js:9` 是自足夹具常量（e2e 不得 import 产品模块） | 成立 |

---

## 5 E · 五项逐条表态 + 自己实跑 gate

### 五项表态

| 项 | 判断 | 依据 |
|---|---|---|
| 1 功能完整 | **不成立** | 338/339 父组跨任务继承未落地（实测 2 条反例）；121 行对照表未登记整改新增实现/证据（5 行 `in` 与义务段不符） |
| 2 模块化 | 成立 | 新增 `source-order.js` 24 行纯领域模块、无 UI 依赖；依赖单向 server→web；代码扩展名 >20 KB count=0；`node --test` 864 例 0 fail |
| 3 禁止补丁套补丁 | 成立 | 主/其他判定与登记顺序只在 `source-order.js` 一处；成果页与任务三面消费同一 `main` 标记；删除而非并存旧白名单 |
| 4 不为不存在的东西加判定 | 成立 | E05 三项均为删除；`matchesTerm` 契约变更同步两处真实调用；无新增零消费者导出（185/0） |
| 5 修改空间／单一表示 | **基本成立，有保留** | 来源顺序判定与 KPI 客户端重排已收敛；残留 `results.js` 三处内联比较器（O-02）、`task-state.js` 第二份 Y/P/D 列表（O-01）——不构成第二权威，记观察项 |

### Gate 实跑（本机，非沙箱）

| # | 命令 | 实际输出 |
|---|---|---|
| 1 | `node --test` | `tests 864 / pass 863 / fail 0 / skipped 1`（11495 ms） |
| 2 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 3 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 4 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`（统计：已实现 106 / 未实现 205 / 待依赖 4） |
| 5 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=816` |
| 6 | 体积扫描（12 个代码扩展名） | 超限 **0 件**；全文件超限 1 件＝`pinyin-table.json` |
| 7 | `npm.cmd run build` | `✓ 579 modules transformed`，`index-CC_c36Gt.js 298.84 kB`，`built in 13.95s` |
| 8 | `npx.cmd playwright test` | 首轮 `212 passed / 1 failed`（`dashboard-shell.spec.js:54` 滚动恢复，与本批无关）→ 单文件复跑 `7 passed` → 全量复跑 **`213 passed (1.1m)`** |
| 9 | 本轮相关 5 spec | `39 passed (15.8s)`（task-other-sources / artist-groups / toast-region / port-monitor / results-kpi） |
| 10 | 定向单测 | `task-other-sources + search-match + port-observer`：`tests 21 / pass 21 / fail 0` |

首轮 e2e 的 1 条失败属 `dashboard-shell.spec.js`（274 端口监控滚动记忆）时序抖动，单文件与全量复跑均绿，判为环境抖动（O-06），不据此签 gate 失败。

---

## 6 阻断清单（2 条）

### M5R4-E01 · 338／339「父组跨任务继承」在任务面未实现（功能回归，实测判错）

**原件义务**（`D:/tmp/b04-m5-seq-original.md:105-113`，seq 339 G-CAND-353）：
> 用户已主动将「其他来源」父级总分组展开时，若改选另一个真实画师/任务且新任务仍存在至少一种……低频来源，则该**父级总分组继续保持展开**。
> 如果父级在切换前原本收起，则仍保持收起……如果新画师没有任何真实、已正式验收的低频来源记录，则按 G348 直接隐藏整个其他来源内容分组。

seq 338 正文 [3] 亦明写：「跨画师切换其他来源父级分组按 G353 继承，子详情依 G352 重置」。
339 [4] 列出的局部 Locked 是「主来源子详情／异常优先／原来源继承」「Y/P/D 来源卡继承」「端口监控」——**均不覆盖「其他来源」父组本身**，故 339 对任务三面生效。

**实现现状**：

- `src/web/dashboard/TaskSourceProgress.vue:115-120`：`taskId()` 中 `this.otherOpen = false; this.otherExpanded = [];`——**无条件**收起。
- `src/web/dashboard/TaskLastRound.vue:120-128`：同一写法，注释「低频来源父组与子详情全部重置（不跨对象继承）」与 338 [3]／339 相反。
- `TaskHistory.vue:104-109`：历史轮次随 327「切任务全部收起」，父组无处可见，不另计。

**实测反例**（`D:/tmp/r4e2e/e01-339.spec.js`，真服务 + 路由注入；造任务 3 与任务 9 **都**有真实 K/Q）：

```text
在任务 3 展开「其他来源」父组（data-open=1）
→ 切到同样有 2 个低频来源的任务 9
data-open after switch = 0          ← 339 要求 1
lastRound data-open after switch = 0 ← 339 要求 1
2 failed
```

两条反例分别覆盖「当前任务进度」与「最近一轮成果」两面；两面代码同一写法，缺一即未关闭。

**为什么现有测试没抓住**：`task-other-sources.spec.js:83-94` 只走「有低频 → 无低频任务 1 → 回到有低频」，中间任务无低频时按 339 [3] 本应收起，故该用例在错误实现下也绿；未覆盖「两个都有低频的任务之间切换」。

**修法方向**（不代替作者决策）：`otherOpen = this.otherOpen && this.sources.some((s) => !s.main)`，`otherExpanded` 仍清空；两面各加一条「两任务均有低频」的继承断言。

### M5R4-E02 · 121 行对照表未登记整改新增实现与证据，5 行 `in` 与义务段不符

`artifacts/B04/m5-seq-table.md` 声称「每行均给 `文件:行` 与 `测试文件:行 + 用例名`」，但 E01/E02 新增的实现与测试一行未进表：

| 行 | 现登记 | 缺什么 |
|---|---|---|
| 331 | `results.js:29-31` ＋ `results-artist-groups.spec.js:72` | 缺 `task-view.js:101-112`、`TaskSourceProgress.vue:41-47`、`task-other-sources.test.js:35`、`task-other-sources.spec.js:34` |
| 332 | `ResultsArtistGroups.vue:46-52` ＋ 同上 | 缺 `task-view.js:134-144`、`TaskLastRound.vue:32-38`、`task-other-sources.test.js:45/54` |
| 338 | `ResultsPage.vue:113` ＋ 同上 | 缺 `TaskSourceProgress.vue:118-119`、`task-other-sources.spec.js:66` |
| 339 | `ResultsPage.vue:349-351` ＋ `results-artist-groups.spec.js:126` | 缺任务面两处（且当前实现为反例，见 M5R4-E01） |
| 354/355 | `search-match.js:62-70`、`:22-60` ＋ `search-match.test.js:44/50/56` | 缺授权边界实现 `results.js:16-24`、`search-match.js:75-85` 与新用例 `search-match.test.js:31` |

这五行在表中标 `in`，但所引证据只覆盖义务段的一半（成果页/旧派生函数），按最高要求 1「落地有可运行证据」不成立。生成器 `gen-m5-seq-table.py` 的映射未随本轮改动更新，`m5-check-loc.cjs`／`m5-check-symbol.cjs` 只验行号与符号、不验义务覆盖，故两个自检仍报 0 issue。

**修法方向**：更新生成器映射并重生成上述五行，再跑两支自检；不改产品代码。

---

## 7 观察项（不计数、不阻断）

1. **O-01** `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY = ['Y','P','D']` 是主来源登记序的第二份表示（用于异常自动展开优先级）。当前不构成第二权威（不重排渲染列表），但载荷本身已按服务端顺序到达，可改为遍历 `sources` 取首个 `hasAnomaly`，删掉该常量。
2. **O-02** `results.js:32/51/69` 三处内联 `sourceRank(...) || localeCompare`，未复用 `source-order.js:19-23` 的 `orderSourceKeys`；`:51` 缺 tie-break。实测当前不可观测（`listParticipation` 按 `ORDER BY artist_id, source`，K/Q/S 自然同序），但四处表达式重复，改一处易漏三处。
3. **O-03** 服务端载荷 `results.js:73/117` 仍回 `pageSize`，`src/web` 无读者；属数据字段而非公开函数面，删除为一行改动，不阻断。
4. **O-04** 服务端 KPI 序列两份：`results.js:121-126`（批次）与 `task-view.js:148-152`（轮次汇总）。统计范围不同、二审已明确不混算；若 323 配置调整顺序需改两处，建议提为共享键表。
5. **O-05** 注释滞后：`TaskSourceProgress.vue:67`「Y/P/D 三条」、`OtherSourcesGroup.vue:2`「成果页画师组内实例」（现已 5 处消费）、`TaskLastRound.vue:69` 载荷形状。措辞问题，不阻断。
6. **O-06** `dashboard-shell.spec.js:42`（274 滚动记忆）首轮全量 e2e 偶发失败（`restored=0`），单文件 7/7、全量复跑 213/213；建议加 `expect.poll` 等稳定化，与本批无因果关系。
7. **O-07** `pinyin-table.json` 266981 B：静态数据表，非代码扩展名，按二审口径不违反 20 KB。
8. **O-08** `artist-panel/query.js:71-72` 注释称「有效别名/平台名已在 searchArtists 普通文本包含里命中」，但 `searchArtists`（`identity/repository.js:123-133`）只查 `artist_name`，账号显示名不在其中（实测 `星空→[]`）。既有语义，注释不准确；若产品要求账号名可搜需另立规则，本轮不改。
9. **O-09** e2e 夹具 `_task-payload.js:31-32` 本地复制 `MAIN_SOURCES`：e2e 不得 import 产品模块，属自足夹具的必要重复；与产品判定同值时无风险。
10. **O-10** `results.js:51` `participated` 排序缺 tie-break（r3 O-14 遗留），当前被 SQL 顺序掩盖；随 O-02 一并修。

---

## 8 结论

- 候选两次复算一致（`347 / 2504612 / 80ece869…3b0b`），审核期间未改候选。
- 二审 E01—E05 中：E02／E03／E04／E05 真关闭（独立探针与实跑）；E01 的接入与单一判定成立，但同组接入在任务切换时违反 338／339 的父组继承，实测两条反例均红。
- 未发现断言弱化或测试删除（expect 1304→1344、assert 3497→3521、skip 0）。
- 121 行表结构自检全绿，但五行 `in` 的证据未覆盖整改新增的任务面/授权边界实现。
- Gate 全绿：`node --test` 864/863/0/1；四支校验器 PASS；代码扩展名 >20 KB count=0；build 579 modules；e2e 213 passed（首轮 1 条无关抖动，复跑全绿）。

五项最高要求未同时成立（第 1 项不成立，第 5 项有保留）。阻断 2 条。

FINAL: FAIL/2
