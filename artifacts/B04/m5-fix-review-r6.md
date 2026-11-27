# B04 M5 施工一审 r6（二审 r2 FAIL/3 → 整改 r5 后全文重审）

> 判据 = 项目最高要求（五项原文照抄，缺一不可）：
> 1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
>
> 功能完整与第 2—5 项并列。审核 PASS 需五项同时成立。

本轮性质：接原一审席 `workbuddy-intl2` r6 起跑后额度耗尽（零产出）的交接，**从 r6 起审**，不是复核 r5。二审 r2 判 `FAIL/3`，作者整改 r5（`artifacts/B04/m5-srfix-r5.md`）产新字节，r5 PASS 作废，范围全文。前几轮一审报告只作线索，一切以原件与磁盘为准。

---

## 候选核对

审核开始、结束各独立复算一次（`node D:/tmp/hashtree.cjs`，范围 `src`+`tests`）：

```text
开始：FILES=349 TOTAL_BYTES=2522225 MANIFEST_SHA256=64f848a3d6ae799153a942cf9649d0b20a7da9ad74440c69b509d59b929cfb10
结束：FILES=349 TOTAL_BYTES=2522225 MANIFEST_SHA256=64f848a3d6ae799153a942cf9649d0b20a7da9ad74440c69b509d59b929cfb10
```

与任务书新基线一致，且与 `m5-srfix-r5.md:6` 自述一致。本轮只读；临时脚本只写 `D:/tmp/`（`r6-repro.mjs`、`r6-b03.mjs`、`r6-scan.mjs`、`r6-exports.py`）。

对照表独立统计（`artifacts/B04/m5-seq-table.md`）：

```text
rows=121  unique_seq=121  duplicate=[]  status={in:121}  最小 331 / 最大 455
```

---

## A. 三条是否真关闭

### A-1 · R2-B01（progress 面局部单开 + 低频 UID 状态）→ **关闭**

**回原件核义务（`02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`，非二审转述）**

- G-CAND-306[0]：「当『当前任务及来源进度』主分组已由用户展开，手动点击Y/P/D等任一真实来源的次级详情时，同一时刻**最多只允许展开一个次级来源**；原有来源（包括原项目合法的其他来源）也服从相同单开约束。」——义务确实覆盖低频来源，不是只限 Y/P/D。
- G-CAND-306[1]：Y 展开后点 P → P 开、Y 收；点 D → D 开、P 收。
- G-CAND-350[2]：「G304—G312当前任务来源进度的Y/P/D单来源详情……继续有效」——局部 Locked 优先，progress 面不受 G350[0] 多开覆盖。
- G-CAND-304[0]：「每个来源有自己的原有进度、候选/待处理、UID状态、可信错误和查询信息，不能缩减原有字段或虚构来源。来源不局限于Y/P/D，其他原始合法来源也需保留可查」——低频来源必须有 UID 状态字段位置。

**单开落点**

- `src/web/dashboard/TaskSourceProgress.vue:86` 只有**一个** `expandedKey`；主来源标题 `:18-19` 与低频条目 `:47` 共用同一 `toggle`（`:150-152` → `task-state.js:68-70 toggleSource`）。
- `:114-117 otherExpanded` 由该单键派生（仅当键属于低频项时给 `[key]`），不是第二套状态机；`OtherSourcesGroup` 接口未变（仍收 `expanded: Array`），通用组没有被分叉。
- 跨任务 `:129-131 → task-state.js:85-91 progressSourceAfterTaskSwitch`：先把前值归一化为仅主来源，再交给既有 `sourceAfterTaskSwitch`（异常优先→同类继承→全收起）；G352 低频子详情不继承，异常优先级没有第二份实现。

**自造调用（真实浏览器，独立于仓库测试）**

`node D:/tmp/r6-repro.mjs`（真服务 + 真 Chrome，只拦截三处只读出口）：

```text
B01 open-count (step, total, own, prev)=
 [["entry(anomalyY)",1,1],
  ["clickK",1,1,0],
  ["clickP",1,1,0],
  ["clickQ",1,1,0]]
```

`total`＝当前同时展开的次级来源数（Y/P/D 三个 body + 低频 detail），点 Y→K→P→Q 全程恒为 **1**；`prev` 列证明点新必收旧（K 收起 Y、P 收起 K、Q 收起 P）。首次进入 Y 因可信异常自动展开（G304[2]）也仍是 1。

**低频 UID 状态**

- `TaskSourceProgress.vue:103-110`：detail 在 `SOURCE_FIELDS` 之后追加 `{ key: 'uidStates', label: SOURCE_UID_STATES, text: uidText(s.uidStates) }`；`:158-161 uidText` 无真实项返回 `SOURCE_STATE_UNKNOWN`（`labels.js:229`＝「当前未知」），不以 0 代。
- 同一脚本实测 K 详情文本：

```text
B01 lowfreq detail has UID label = true
"实际检查 3 筛选后保留 1 当前游标 当前未知 本轮边界 当前未知 候选总数 当前未知
 已处理 当前未知 完成数 当前未知 来源可用状态 当前未知 可证实原因 当前未知
 证据 当前未知 核对时间 当前未知 逐 UID 访问状态 当前未知"
```

字段集与主来源同源（`fieldKeys` 即 `SOURCE_FIELDS`），UID 位置在末尾且值为「当前未知」，不是空白、不是 0。

**错误期望已改回局部单开**

- `tests/e2e/dashboard/task-other-sources.spec.js:80-116`：`rows.nth(1).click()` 后断言 `detailOf('K')` count 0、`Q` count 1；再点 Y 后低频 detail count 0；再点 Q 后 Y body count 0。
- 多开（G350/G351）**移到最近一轮面**新增用例 `:118-134`（K、Q 同时开→再点 K 只收 K→再点 K 重开），覆盖未减。
- `tests/unit/web/other-sources-state.test.js:51-68` 的多开断言只作用于 `lastRound`；progress 面只取 `createOtherGroupOpen`（`:11`）。
- `tests/unit/web/task-state.test.js:95-114`：`toggleSource('Y','K')='K'`、`('K','Q')='Q'`、`('Q','Q')=null`；`progressSourceAfterTaskSwitch('K', [main Y 异常, low K])='Y'`、无异常时 `null`。

**测试有效性（实现坏了会不会红）**：`m5-r5-e01a-before.txt` 是同一用例在改前的真实失败（`Expected: 0 / Received: 1`，`task-other-sources.spec.js:92`），`m5-r5-e01a-after.txt` 为改后通过；`m5-r5-e01b-before.txt` 是低频字段集缺 UID 的真实失败。删除 `expandedKey` 单键或删掉 `uidStates` 项，上述断言立即变红。判定：**关闭**。

### A-2 · R2-B02（seq 339 历史面父组跨对象继承）→ **关闭**

**回原件**：G-CAND-353[0]「用户已主动将『其他来源』父级总分组展开时，若改选另一个真实画师/任务且新任务仍存在至少一种……低频来源，则该**父级总分组继续保持展开**……不能保留旧画师的统计或来源项」；[1]「G352已经确定：切换画师后，所有低频来源子详情一律收起，本条仅继承父级……不继承内部子详情」。G-CAND-352[0] 子详情一律收起、不得沿用旧画师数值。

**落点**

- 父态从组件内复制改为会话态唯一表示：`src/web/shell/store.js:43 historyOtherOpen`（按轮次 ID 数组）、`:213-215 setTaskHistoryOtherOpen`；`TaskHistory.vue:99-102` 只做 computed 读面，`:162-164 toggleOther` 复用 `toggleHistoryRound`（同一开合规则）。
- `TaskHistory.vue:112-116` 的 `taskId` 观察器只清 `openRounds`（327 外层收起）与子详情（338），**不再清父态**。
- 子详情仍由 `other-sources-state.js:60-62 applyOtherSourcesSwitch` / `otherDetailsAfterSwitch` 清空；数据仍取新任务 `r.snapshot`（`:135-160`），无旧画师缓存。

**复跑二审反例（自造，值可区分）**

`node D:/tmp/r6-repro.mjs`：甲（任务 3）与乙（任务 1）共用 `roundId 8` 且各有真实 K，把甲 K 设为 11、乙 K 设为 22（二审原反例是 11/22，仓库夹具两侧同为 6，无法区分数据隔离）：

```text
B02 A: open= 1 detail= "实际检查 11"
B02 B: open= 1 childDetailCount= 0
B02 B after re-click: detail= "实际检查 22"
```

父组保持展开（`data-open=1`）、子详情清空（count 0）、重新点开后是乙的真实值 22——三条同时成立，数据隔离成立。

**测试有效性**：`tests/e2e/dashboard/task-other-sources.spec.js:160-184` 同形构造（任务 3 与任务 1 共用 roundId 8，两侧快照都含真实 K）；若父态回到组件内并在切换时清空，`:180` 的 `data-open=1` 立即变红。`m5-r5-e02-before.txt` 为改前真实失败（`Expected: "1" / Received: "0"`），`-after.txt` 通过。判定：**关闭**。

### A-3 · R2-B03（来源完整排序单一权威）→ **关闭**

**回原件**：G-CAND-354[0]「按正式登记的稳定来源顺序上下排列，不因新活动时间……自动重新排序……来源顺序必须取自正式可信的来源登记/配置」。

**落点**

- 完整比较只剩 `src/server/crawl/source-order.js:22-26 orderSourceKeys`（登记序 `sourceRank` → 来源键 `localeCompare`），来源键不限定单字符。
- `src/server/crawl/results.js` 三处全部改调：`:31` 组明细、`:51 participated` 摘要、`:68` 筛选候选；文件内 `import` 只剩 `orderSourceKeys, isMainSource`（`:7`），**无本地比较器、无 `localeCompare`**。
- 客户端无第二套：`grep -rn "sort(\|localeCompare" src/web/dashboard/Results*.vue src/server/crawl/results-routes.js` 为空；`ResultsArtistGroups.vue:26` 只 `join(' / ')` 呈现服务端序。

**真库独立复现**

`node D:/tmp/r6-b03.mjs`（内存真库 + 真仓储 SQL + 真 `createResultsServices` + 真 HTTP）：

```text
storedParticipation : ["K1","K_1"]      ← 仓储 BINARY 序
orderSourceKeys     : ["K_1","K1"]
sourceOptions       : ["Y","P","D","K_1","K1"]
groupSources        : ["K_1","K1"]
groupParticipated   : ["K_1","K1"]
summary==detail: true
```

四者同序；输入是仓储真实返回序（与 JS 比较相反），输出仍一致，说明顺序只能来自 `sourceOrderKeys`，不依赖仓储顺序。

**测试有效性**：`tests/integration/crawl/results-routes.test.js:131-155` 用真库 `source_adapter` 插 `K1/K_1` 并双参与，同时断言 `participated` 精确序、`sources` 与 `participated` 相等、`sourceOptions` 末两位相同。`:51` 缺次级比较时（稳定排序保留仓储序 `K1,K_1`）该用例必红——`m5-r5-e03-before.txt` 正是这条失败。判定：**关闭**。

---

## B. 整改是否引入新缺陷

| 核验项 | 独立结果 | 判定 |
|---|---|---|
| 337「再点只收自身」是否被单开破坏 | progress 面按 G306 单开、再点当前收起到零（`task-state.test.js:99`、e2e `:91-93`）；最近一轮面多开仍保留（e2e `:126-133`） | 未破坏 |
| 338「切对象清子详情」是否被父态改造破坏 | progress/最近一轮/历史三面均在 `taskId` 时清子详情（`TaskSourceProgress:129-131`、`TaskLastRound:126`、`TaskHistory:112-116`）；自造复现 childDetailCount=0 | 未破坏 |
| 断言数是否减少 | 全仓 AST：`files=180 expect=1373 assert=3544 skip=1`；skip 仍只有 `port-qualification.test.js:208`（改前既有）；相对 r2 基线（二审记 1354/3534）只增不减 | 未减少 |
| 是否新增 skip / 条件断言 | 条件 expect 仍只有 `task-scroll.spec.js:236`（固定三次循环，改前既有）；`toBeTruthy` 仍只有 `results-kpi.spec.js:129`（改前既有，后续仍有具体值断言） | 未新增 |
| 既有顺序断言是否仍绿 | `results-routes.test.js:128` 候选 `Y/P/D`、`:36` 画师序、`:144-154` K1/K_1 全绿；`results-artist-groups.spec.js` 顺序用例全绿 | 未改断言迁就实现 |
| 新增测试是否可红 | 306/338/339、304、339 历史、340 四组均有对应 before/after 证据；我另以独立脚本复跑 B01/B02/B03 全部可复现 | 可红 |

未发现「改夹具不跑分支」：`_task-payload.js` 的新增字段只加在真实渲染路径上（`olderRoundOther` 只给 roundId 8 追加 K，334 仍只验 round 9 与当前面），并且 339 用例真的点击到该分支。

---

## C. 全文复判（121 行 + 抽验 + 空转扫描 + 唯一落点）

**对照表机检**：121 行、121 唯一 seq、状态全 `in`。338 个 `文件:行` 锚点逐个存在性与行号范围校验，**1 处越界**：seq 361 的 `src/server/search-match.js:90-93`，该文件只有 92 行（`matchesTerms` 实际 90-92）→ 观察项 O-01。

**抽验 26 组 / 29 条 seq（含 331—340 全 10 条，本轮 336/337/338/339/340 都动过）**

| seq | 义务项 | 实际落点 | 独立判定 |
|---|---|---|---|
| 331 | 不硬编码仅 Y/P/D，低频单列 | `results.js:29-31`、`task-view.js:101-112`、`TSP:42-48` | 成立 |
| 332 | 低频统一进「其他来源」父组 | `ResultsArtistGroups.vue:46-52`、`task-view.js:134-144`、`TLR:32-38` | 成立 |
| 333 | 默认收起 | `OtherSourcesGroup.vue:12-22`；e2e `:42` | 成立 |
| 334 | 无低频整组不渲染 | `OtherSourcesGroup.vue:9`；e2e `:22/26/31` | 成立 |
| 335 | 一源一行纵排 | `OtherSourcesGroup.vue:24-40、85-88` | 成立 |
| 336 | 多开（无局部 Locked 面） | `other-sources-state.js:45-58`；e2e `:118-134`（progress 面按 306 单开，局部优先已写入义务项） | 成立 |
| 337 | 再点只收自身 | `other-sources-state.js:54-58`、`TSP:150-152` | 成立 |
| 338 | 切对象清子详情 | `TSP:129-131`、`TaskHistory:112-116`、`other-sources-state.js:60-62` | 成立 |
| 339 | 父组跨对象继承 | `store.js:40/43/208-210/213-215`、`other-sources-state.js:22-41`、`TaskHistory:99-102` | 成立（A-2 复现） |
| 340 | 登记稳定序、单一权威 | `source-order.js:22-26`、`results.js:31/51/68` | 成立（A-3 复现） |
| 341 | 总览先于分组 | `ResultsPage.vue:18`、`results.js:112-126` | 成立 |
| 343 | 默认只显摘要 | `ResultsArtistGroups.vue:28、101` | 成立 |
| 346 | 画师稳定序 | `results.js:89`、`results-routes.js:38` | 成立 |
| 347 | 只列真实参与、0 也保留 | `results.js:83、109`；集成 `:36` | 成立 |
| 350 | 显示名/账号/别名可搜 | `results.js:16-24`、`results-routes.js:40-51`；集成 `:55-76` | 成立 |
| 351 | 连续包含 | `search-match.js:75-85`；集成 `:72` | 成立 |
| 354 | 拼音只从显示名派生 | `results.js:16-24`、`search-match.js:75-85`、`query.js:74-77` | 成立 |
| 355 | 全拼 + 逐字首字母 | `search-match.js:22-60`；单测 `:50/56` | 成立 |
| 361 | 多词 AND 可跨字段 | `results.js:100-101`；集成 `:94` | 成立 |
| 362 | 候选只取已验收来源 | `results-routes.js:54-59`、`results.js:67-69` | 成立 |
| 365 | 来源 OR × 文本 AND | `results.js:94-98、100-101`；集成 `:119-125` | 成立 |
| 378 | 切内页保留来源选择 | `store.js:48-55`、`ResultsPage.vue:306` | 成立 |
| 383 | 后台新增不打断阅读 | `ResultsPage.vue:202-209`；集成 `:185` | 成立 |
| 417/418/419 | 滑块 5/8px、命中 14px、最短 32px | `NewArtistToasts.vue:230-253`、`tokens.json:68-71`；e2e `results-toast-region.spec.js:36` | 成立 |
| 436/438 | 窄屏三行、宽屏 1:1:1 | `BatchKpiCards.vue:125-140` | 成立 |
| 450 | 窗口内只换值不重启高亮 | `BatchKpiCards.vue:74-80`；e2e `:96` | 成立 |

**空转断言扫描**（AST，`D:/tmp/r6-scan.mjs`＋`D:/tmp/r6-assertscan.mjs`）：`conditional expect=1`（`task-scroll.spec.js:236` 固定三次循环）、`conditional assert=10`（`page-facts-pending:29`、`page-facts-recovery:79`、`port-pool:229`、`port-qualification:145`、`refresh:96`、`dependency-direction:88`、`port-pool-switch:20/21/25/26`，与二审 r2 的 10 处同址，M5 改动文件内 0 处）、`toBeTruthy=1`（`results-kpi.spec.js:129`，其后仍有具体值与时间断言）、`skip=1`（`port-qualification.test.js:208`）。均为改前既有，未见新增确定空转。

**未知不写 0**：`TSP.fieldText/uidText` → 「当前未知」；`TaskHistory.valText` → `TASK_UNKNOWN`；`kpiDisplay` → 「未知/待核实」；`results.js` 一律 `?? null`。实测 K 详情 11 个未知字段全为「当前未知」，未见 0。

**三项唯一落点**

| 事实 | 判断 |
|---|---|
| 来源分类（main/其他） | `isMainSource` 唯一；成果与任务三面共用 |
| 来源完整排序 | `orderSourceKeys` 唯一；`results.js` 三处调用、无本地比较器；真库反例一致 |
| 单开 vs 多开 | progress 面单键（G306 局部 Locked），其余面无局部 Locked 用 `createOtherSourcesState` 多开（G350/G351）；分叉有原件依据，不是两套并行实现 |
| 父组开合 | progress/lastRound 按面、历史按轮次；粒度不同（面 vs 轮次），非同一事实两份表示 |

**无调用方公开面**：本轮新增的 `createOtherGroupOpen`、`setTaskHistoryOtherOpen`、`progressSourceAfterTaskSwitch` 均有生产读者；但 `source-order.js:8 sourceRank` 在 `results.js` 改为调用 `orderSourceKeys` 后**已无任何 import 方**（src 与 tests 皆 0，唯一使用是同文件 `:24`）→ **R6-B01**。

---

## D. 五项逐条表态 + gate 实跑

本人实跑（非引用主控证据）：

```text
$ node --test
ℹ tests 871  ℹ pass 870  ℹ fail 0  ℹ skipped 1  ℹ todo 0        （exit 0）

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B04
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=827

$ Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 -and $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' }
count=0

$ npm.cmd run build
✓ 580 modules transformed.  ✓ built in 13.92s

$ npx.cmd playwright test
217 passed (1.1m)
```

| 最高要求 | 判断 | 依据 |
|---|---|---|
| 1 功能完整 | **成立** | R2-B01/B02/B03 三条真关闭，各有红→绿与本人独立复现；121 行 `in=121`；抽验 29 条 seq 无缺 |
| 2 模块化 | **成立** | 状态机在 `task-state.js`/`other-sources-state.js`，UI 只消费；`node --test` 单测直跑；代码扩展名 `count=0`，最大文件 `src/server/main.js` 19946 B |
| 3 禁止补丁套补丁 | **成立** | 来源序只剩 `orderSourceKeys`；单开只在 `toggleSource`+单键；父组开合只有 `createOtherGroupOpen`/会话态；无覆写、旁路、兼容层 |
| 4 不给不存在的东西加判定 | **不成立** | `sourceRank` 在失去全部外部消费者后仍 `export`，属无调用方公开面（R6-B01）；其余未见新增校验/不可达分支/回退 |
| 5 修改空间、同事实单一表示 | **成立** | 进度面展开态由两个结构收敛为一个单值；历史父态由组件内复制改为会话态唯一表示；来源序不再四处各写 |

---

## 阻断清单

### R6-B01 · `sourceRank` 已是零消费者导出（第 4 项）

`src/server/crawl/source-order.js:8`：

```js
export function sourceRank(key) {
```

全仓引用（`grep -rn "sourceRank" src tests`）：

```text
src/server/crawl/source-order.js:8:export function sourceRank(key) {
src/server/crawl/source-order.js:24:    (a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)),
```

`import { … } from './source-order.js'` 只有两处，均**不含** `sourceRank`：

```text
src/server/crawl/results.js:7:import { orderSourceKeys, isMainSource } from './source-order.js';
src/server/crawl/task-view.js:5:import { MAIN_SOURCE_KEYS, isMainSource, orderSourceKeys } from './source-order.js';
```

判定依据：整改前 `results.js` 自带比较器时 `sourceRank` 尚有外部消费者（二审 r2 的公开面表即记「`sourceRank` | results及来源排序模块」）；本轮把 `results.js:31/51/68` 全部改调 `orderSourceKeys` 后，`sourceRank` 只剩同文件内部调用，`export` 成了无调用方公开面。项目已有同类判例并按要求以「去 `export`、保留内部调用」收口（`artifacts/B04/m5-fix-review-r3.md:39-84`：`createResultsRoutes`、`PAGE_SIZE` 均以「外部 import 为 0」判阻断，修法是去 `export` 而非转出别名）。第 4 项原文「不放无调用方的公开面」按条款判，不能因它只是内部工具函数而降观察项。

修法（唯一解，不牵涉其他文件）：`source-order.js:8` 去掉 `export`，保留 `:24` 的内部调用；`orderSourceKeys` 保持唯一对外入口。改后须回一审（候选字节变更属内容层）。

---

## 观察项（不阻断）

1. **O-01** seq 361 代码锚点越界：`src/server/search-match.js:90-93`，该文件 92 行，`matchesTerms` 实际在 `:90-92`。义务与证据成立，仅行号多写一行。
2. **O-02** seq 430 锚点标签与行号不符：写 `ResultsPage.vue:17-18（rp__scroll）`，`rp__scroll` 在 `:16`，`:17-18` 是 `BatchKpiCards`。义务成立（总览随主页面滚走），仅标签错位。
3. **O-03** e2e 339 历史的载荷两侧 K 同为 `checked: 6`（`_task-payload.js:126` 共用同一段），用例本身无法区分「新画师数据」与「旧数据」。数据隔离我已用 11/22 独立复现（A-2），实现层面也不存在旧快照缓存；建议后续把两侧值分开，使该断言自证隔离。
4. **O-04** progress 面单键的残留态：若已展开的低频来源从 `sources` 中消失（同任务内数据变化，非切任务），`expandedKey` 仍保留该键，`otherExpanded` 变空；若该来源稍后重新出现，会未经点击自动展开。现有 seq 未规定此场景，本轮不作为缺陷，仅登记。
5. **O-05** 历史面父态按 `roundId` 持有，跨画师只在「同一 roundId 再次出现」时可观测继承（即二审 B02 的反例形态）；不同轮次之间不继承。二审以同一旧轮次为判据，故判关闭；若后续要求「切画师后新画师自己的轮次也默认展开父组」，需另行裁定，当前实现不覆盖。
6. **O-06** `verify-readers` 报 `TEST_ONLY createOtherSourcesState.methods.toggleOtherItem (src=0 tests=3)`：模板 `@toggle-item` 不在扫描范围（工具只读 `<script>`），属工具口径，非缺消费者。
7. **O-07** 按任务书实跑 `npx playwright test` 会重写 `artifacts/B03/screenshots/**`（proof 夹具落图），工作树因此出现大量截图改动；候选范围 `src`+`tests` 前后哈希一致，未受影响。
8. **O-08** 用例名「334 只有主来源的任务」在夹具改动后不再严格成立（任务 1 的 round 8 现含真实 K），但用例实际只验当前面与 round 9（均无低频），断言仍有效；标题措辞可后续校正。

---

## 结论

- 候选前后一致（`FILES=349 / TOTAL_BYTES=2522225 / 64f848a3…cfb10`），与整改报告自述一致。
- 二审 r2 三条阻断 **全部真关闭**：progress 面单开与低频 UID 字段落地且经独立复现；历史面父组继承、子详情清空、数据隔离经 11/22 复现；来源完整排序收敛为单一权威且真库四序一致。
- 整改未引入功能回退：337/338 未被破坏，断言只增不减、未新增 skip 或条件断言，既有顺序断言仍绿。
- 但整改同时使 `sourceRank` 变成零消费者导出，违反第 4 项「不放无调用方的公开面」，且与项目既有同类判例口径不一致。
- 五项最高要求尚未同时成立（第 4 项不成立）。

FINAL: FAIL/1
