# B04 M5 施工一审 r5（r4 FAIL/2 整改 r4 后全文重审）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m5-srfix-r4.md`（声称 M5R4-E01／E02 2/2 关闭）。整改产新字节，r4 判定作废，范围全文。
只读约束：本轮未改 `src/`、`tests/`、`fill.json`、`ledger/`；临时脚本与临时 e2e 配置只写 `D:/tmp/`。

---

## 0 候选核对（前后各一次）

```text
FILES=349  TOTAL_BYTES=2511654  MANIFEST_SHA256=ec1c0796fd7d27531bfd12bc4b7b197111cfb54d0424250351455692f7b36bcd
```

审核开始、结束两次逐字节一致，与派单基线一致；审核期间未产生 `src/`、`tests/` 变化。

相对 r4 基线（347 / 2504612）增量 `+2 文件 / +7042 B`，与作者自述吻合。按 mtime 复核本轮实际触碰面共 7 个文件：

```text
03:10 src/web/dashboard/TaskHistory.vue
03:10 tests/e2e/dashboard/task-other-sources.spec.js
03:13 src/web/dashboard/TaskLastRound.vue
03:13 src/web/dashboard/TaskSourceProgress.vue
03:13 src/web/dashboard/other-sources-state.js      （新）
03:13 src/web/shell/store.js
03:13 tests/unit/web/other-sources-state.test.js    （新）
```

`src/server/**` 本轮零改动（最后修改 02:07），r4 已实的服务端证据（E01 三面投影、E02 拼音边界、E03 port-observer、E04 服务端序列、E05 构造点）仍按原样成立。

---

## A · 两条阻断复核

### M5R4-E01 · 339 父组开合跨对象继承

| 核什么 | 实测 | 结论 |
|---|---|---|
| 复跑上一轮自造反例（两任务都有真实 K/Q） | `npx playwright test --config=D:/tmp/r4e2e/playwright.config.mjs` → **`2 passed`**；`data-open after switch = 1`（进度面）、`lastRound data-open after switch = 1`（最近一轮面） | 关闭 |
| 无低频来源时父组本身仍隐藏（334，判定不得退化成永远 true） | `OtherSourcesGroup.vue:9` `v-if="items.length > 0"` 未改；`task-other-sources.spec.js:17`（三面都不渲染空组）、`:90`／`:113`（切到无低频任务后 `other-sources` count=0）全绿 | 同时成立 |
| 判定不能是「永远展开」 | 会话值默认 `false`（`store.js:40`），首入任务仍收起：`task-other-sources.spec.js:42-44`、`:104` 验 `data-open='0'`；单测 `other-sources-state.test.js:11-17` 验默认收起 | 成立 |
| 实现：状态不放在会被卸载的组件里 | `TasksPage` 切任务先 `detail=null` → `TaskDetail` 整棵子树重建；父组值改存 `store.js:39-40` `taskUi.otherOpen={progress,lastRound}`，唯一写入口 `store.js:204-207 setTaskOtherOpen` | 成立 |
| 判定只写一处 | `other-sources-state.js:17-49` 工厂：`otherOpen` 计算属性（读写 store）、`toggleOther`、`toggleOtherItem`、`applyOtherSourcesSwitch`（只清子详情，不改父组）；`TaskSourceProgress.vue:115-119`、`TaskLastRound.vue:120-127` 只调 `applyOtherSourcesSwitch()` | 成立 |
| 子详情按 G352 重置 | `other-sources-state.js:11-13 otherDetailsAfterSwitch`；单测 `:33-46` 验数组/对象两型清空、父组值不变；e2e `:96`／`:120` 验切回后 `other-source-detail` count=0 | 成立 |
| 三面语义一致 | 进度／最近一轮共用同一工厂；历史面轮次在切换时整体收起（327），父组键随轮次集合消失，只复用同一 `otherDetailsAfterSwitch` 清子详情（339 [4] 保留 G340—G344 历史局部 Locked） | 成立（措辞见 O-11） |

取值语义核对：r4 建议式 `otherOpen = otherOpen && 新对象有低频` 会在新对象无低频时改写用户设定，与 339 [3]「按 G348 直接隐藏整组」不符——隐藏是渲染层 `v-if`，不应反写开合值。作者改为「切换一律不改写父组值」，与派单「新对象无低频来源也保持」一致，**采纳其做法**。

**M5R4-E01 关闭。**

### M5R4-E02 · 对照表六行补全任务面/授权边界证据

逐行打开文件核对 `文件:行`（不是只看自检）：

| seq | 现登记（代码） | 现登记（证据） | 核验 |
|---|---|---|---|
| 331 | `results.js:29-31`；`task-view.js:101-112`；`TaskSourceProgress.vue:41-47` | `results-artist-groups.spec.js:72`；`task-other-sources.test.js:35`；`task-other-sources.spec.js:34` | 行 29 `sourceKeys = new Set(participated)`、101-112 `sourceKeys`/`sourceProgress`、41-47 `<OtherSourcesGroup>`；三个用例标题均含 331 → 成果页＋任务面齐 |
| 332 | `ResultsArtistGroups.vue:46-52`；`task-view.js:134-144`；`TaskLastRound.vue:32-38` | `results-artist-groups.spec.js:72`；`task-other-sources.test.js:45/54`；`task-other-sources.spec.js:34` | 134-144 `lastRoundSources` 带 `main`；32-38 OSG；`:54` 覆盖历史面投影 → 成果页＋任务面（含历史投影）齐 |
| 338 | `ResultsPage.vue:113`；`TaskSourceProgress.vue:118`；`other-sources-state.js:44-46` | `results-artist-groups.spec.js:109`；`task-other-sources.spec.js:66` | 118 实为 `this.applyOtherSourcesSwitch()`；44-46 为唯一清空判定 → 成果页＋任务面齐 |
| 339 | `ResultsPage.vue:348-350`；`other-sources-state.js:23-32`；`store.js:40`；`store.js:205-207` | `results-artist-groups.spec.js:126`；`task-other-sources.spec.js:66`；`task-other-sources.spec.js:99` | 348-350 `toggleOther`；23-32 `otherOpen` 读写；40 会话值；205-207 写入口 → 成果页＋任务两面齐 |
| 354 | `search-match.js:62-70`；`results.js:16-24`；`search-match.js:75-85`；`artist-panel/query.js:74-77`；`pinyin-table.json` | `search-match.test.js:44/70/31`；`results-routes.test.js:78` | 16-24 `fieldsOf`、75-85 `matchesTerm` 只对 `pinyinNames`、74-77 列表页只对 `row.name` → 成果页＋画师列表面齐 |
| 355 | `search-match.js:22-60`；`search-match.js:75-85`；`artist-panel/query.js:74-77` | `search-match.test.js:50/56/31`；`results-routes.test.js:78` | 同上；`matchesTerm` 为逐字段判定的真实落点 |

行号校验自跑（同一支脚本）：

```text
rows parsed = 121
loc with line numbers = 325      （r4：302）
issues = 0
status = {"in":121}
duplicate seq = []
loc-with-note checked = 167  zero-token-hit = 0
```

额外核对本轮 `store.js` 增长对其它行的影响：`store.js:48`＝`allSources`、`:50`＝`expanded`、`:45-52`＝`resultsUi`（行 366／359／378 仍正确），未因新增 9 行而漂移。

**M5R4-E02 关闭。**

---

## B · 整改是否引入新缺陷／弱化断言

| 项 | 实测 | 判定 |
|---|---|---|
| 334 是否因继承复发（无低频仍显示空组） | OSG `v-if="items.length > 0"` 未动；`task-other-sources.spec.js:17`（三面 count=0）、`:90`／`:113`（切到无低频任务后 count=0）全绿；父组值保留但不渲染 | 未复发 |
| 是否退化成「永远 true」 | 默认值 `false`；首入断言 `data-open='0'`（spec:42-44、:104）；单测默认收起 | 未退化 |
| 两面是否串用 | `taskUi.otherOpen` 按面各持一份；单测 `:19-31` 验「progress 开 → lastRound 仍收起」；spec:104 验 lastRound 首入收起 | 未串用 |
| 断言数 | `expect 1344→1354`、`poll 19→19`、`assert 3521→3538`、测试文件 `179→180`（+1 单测） | 只增不减 |
| skip | `test.skip/describe.skip/it.skip = 0`；`node --test` 的 1 skip 仍是环境条件跳过 | 未新增 |
| Truthy | 仍只有 `results-kpi.spec.js:129` 一处前置守卫（后接三条具体值断言） | 未放宽 |
| 新增公开面 | `other-sources-state.js` 2 个导出均有 importer；`store.js` 新增 `setTaskOtherOpen` 有唯一调用链（mixin setter）；导入扫描 `exports=187 zero-importers=0` | 无死面 |
| 历史面是否被顺手改坏 | `TaskHistory.vue` 仅把子详情清空改为 `otherDetailsAfterSwitch`，轮次多开/单收/汇总未动；`task-other-sources.spec.js:60-63` 仍验历史低频组 count=1、默认收起 | 未回归 |

---

## C · 全文复判

### C-1 · 121 行对照表

`in=121 / partial 0 / out 0`；`loc=325 / issues=0 / zero-token-hit=0`。六行已按 A 表核对；其余行仅因 `store.js` 行号平移，抽查 366/359/378 均指向真实字段。

### C-2 · 抽验 16 条（331—340 全 10 条 ＋ 6 条跨面）

| seq | 义务段 | 实现 / 证据 | 判定 |
|---|---|---|---|
| 331 | 低频来源不被丢弃、不硬编码 Y/P/D | `results.js:29-31`、`task-view.js:101-112`、`TaskSourceProgress.vue:41-47`；`task-other-sources.test.js:35` | 成立 |
| 332 | 统一独立其他来源组、三主卡身份不变 | `task-view.js:134-144`、`TaskLastRound.vue:32-38`；`task-other-sources.test.js:45/54` | 成立 |
| 333 | 有低频默认收起 | `OtherSourcesGroup.vue:12`；spec:42-44 验 `data-open=0`、body hidden、count=2 | 成立 |
| 334 | 无低频整组隐藏 | `OtherSourcesGroup.vue:9`；spec:78-85（先展开父层再验 count=0）、spec:17 三面 | 成立 |
| 335 | 逐源纵向一行 | `OtherSourcesGroup.vue:24-40,85-88`；spec:94-105 坐标断言 | 成立 |
| 336 | 多低频详情同时展开 | `OtherSourcesGroup.vue:36`；spec:74-76 两项同开 | 成立 |
| 337 | 再点只收自身、可重开 | spec:77-81；`other-sources-state.js:38-42` 按 key 增删 | 成立 |
| 338 | 切对象后子详情重置 | `other-sources-state.js:11-13,44-46`；spec:96、:120 验 detail count=0；单测 :33-46 | 成立 |
| 339 | 父组开合跨对象继承 | `store.js:39-40,204-207`、`other-sources-state.js:23-32`；`D:/tmp/r4e2e` 两面 `data-open=1`；spec:94、:118 | 成立 |
| 340 | 按正式登记稳定顺序 | `source-order.js:8-11`、`results.js:67-69`；`results-routes.test.js:126-128` 精确 `['Y','P','D']` | 成立 |
| 350 | 显示名/合法账号/有效别名可搜 | `results-routes.test.js:55`；r4 探针 `星空→[1]`、`uid→[1]`（服务端本轮未改） | 成立 |
| 354 | 拼音只对真实中文显示名 | `results.js:16-24`、`search-match.js:75-85`；`search-match.test.js:31`；r4 探针 14/14 | 成立 |
| 355 | 全拼＋逐字首字母 | `search-match.js:62-69`；`search-match.test.js:44/50` | 成立 |
| 365 | 来源 OR × 文本 AND | `results.js:94-105`；`results-routes.test.js:100` | 成立 |
| 418 | 命中宽 14px | `NewArtistToasts.vue:245-252`＋`tokens.json:70`；spec:53-55 计算值断言 | 成立 |
| 450 | 窗口内只换值不重启 | `BatchKpiCards.vue:63-84`；spec:96-139 | 成立 |

### C-3 · 空转断言

`skip=0`；`toBeTruthy=1`（前置守卫）；本轮新增 spec 4 例与单测 5 例均为无条件断言；`other-sources-state.test.js:42-46` 两个分支（数组/对象）各被真实调用。二审点名的 `port-monitor.spec.js:160` 条件跳过与 `port-observer.test.js:110` 单事件分支在 r4 已收紧，本轮未回退。

### C-4 · 未知不写 0

本轮改动只涉开合状态，未触碰数值投影；`task-view.js`／`results.js` 仍 `?? null`，UI `metricText`/`fieldText` 对 `null` 显示未知。

### C-5 · 无消费者公开面

`targets=52 exports=187 zero-importers=0`（r4：185/0；+2＝`createOtherSourcesState`、`otherDetailsAfterSwitch`）。`verify-readers` `PASS ZERO-READER keys=825`（816→825 为新增状态模块返回字面量的 9 个键，全部有真实消费者）。

### C-6 · 20 KB

代码扩展名 >20000 B：**count=0**；全文件 >20000 B 仅 `pinyin-table.json` 266981 B（静态数据表，二审已定口径）。

### C-7 · 三项「唯一落点」

| 事实 | 落点 | 判定 |
|---|---|---|
| 来源顺序 | `source-order.js:8-11` 唯一定义；`results.js`／`task-view.js` 全部消费；路由无 `ORDER BY` | 单一定义（组合式内联重复仍见 O-02） |
| KPI 顺序 | 成果页 `results.js:121-126` 唯一；客户端不重排（`BatchKpiCards.vue:43-50`） | 成立（任务面另一统计范围序列见 O-04） |
| 分页条数 | `results.js:10` `PAGE_SIZE=20` 唯一生产定义；e2e 夹具自足常量 | 成立 |
| （新增）任务面父组开合 | `store.js:39-40` 会话值＋`other-sources-state.js:23-32` 唯一读写；`grep otherOpen src/` 无第二处任务面写入 | 成立 |

---

## D · 五项逐条表态 ＋ gate 实跑

| 项 | 判断 | 依据 |
|---|---|---|
| 1 功能完整 | **成立** | E01 两面反例由红转绿（`2 passed`，`data-open=1`）；E02 六行证据补齐并逐行核到真实行；121 行 `in=121`；`node --test` 869 例 0 fail；e2e 214 passed |
| 2 模块化 | **成立** | 新增 `other-sources-state.js` 49 行纯状态模块（无 Vue/DOM 依赖，单测直调）；依赖单向 web→shell；代码扩展名 >20 KB count=0 |
| 3 禁止补丁套补丁 | **成立** | 任务面父组开合只有 `store` 一处值＋`other-sources-state.js` 一处判定；两个组件内的 `otherOpen/otherExpanded/toggle*` 是删除而非并存；历史面只复用 `otherDetailsAfterSwitch` |
| 4 不给不存在的东西加判定 | **成立** | 未加 `sources.some(!main)` 强制收起分支；`setTaskOtherOpen` 有唯一调用链；`otherDetailsAfterSwitch` 两分支各有真实调用（数组/对象）；无零消费者导出 |
| 5 修改空间／单一表示 | **成立（有保留）** | 父组开合不再由两个组件各写一份；同一事实只存一处。残留 `results.js` 三处内联比较器（O-02）、`task-state.js` 第二份 Y/P/D 列表（O-01）仍为观察项，不构成第二权威 |

### Gate 实跑（本机，非沙箱）

| # | 命令 | 实际输出 |
|---|---|---|
| 1 | `node --test` | `tests 869 / pass 868 / fail 0 / skipped 1`（11258 ms） |
| 2 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 3 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 4 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`（已实现 106 / 未实现 205 / 待依赖 4） |
| 5 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=825` |
| 6 | 体积扫描（12 个代码扩展名） | `code_over20000=0`；全文件 `all_over20000=1`＝`pinyin-table.json` 266981 B |
| 7 | `npm.cmd run build` | `✓ 580 modules transformed`，`index-D4Ke0dVK.js 299.01 kB`，`built in 13.76s` |
| 8 | `npx.cmd playwright test` | **`214 passed (1.1m)`**，exit 0（r4 的 dashboard-shell 抖动本轮未复现） |
| 9 | 任务面 e2e 单跑 | `4 passed`：334／331-333／336-339／339 最近一轮 |
| 10 | r4 自造反例复跑 | `2 passed`：进度面与最近一轮面 `data-open=1` |

---

## 阻断清单

**0 条。**

---

## 观察项（不计数、不阻断）

1. **O-01**（承 r4）`task-state.js:8 SOURCE_PRIORITY=['Y','P','D']` 是主来源登记序的第二份表示（异常自动展开优先级）。当前不重排渲染列表，不构成第二权威；可改为遍历服务端已排序的 `sources` 取首个 `hasAnomaly`。
2. **O-02**（承 r4）`results.js:32/51/69` 三处内联 `sourceRank(...) || localeCompare`，未复用 `source-order.js:19-23 orderSourceKeys`；`:51` 缺 tie-break，当前被 SQL `ORDER BY artist_id, source` 掩盖。
3. **O-03**（承 r4）`results.js:73/117` 载荷 `pageSize` 无前端读者。
4. **O-04**（承 r4）KPI 序列两份（`results.js:121-126` 批次、`task-view.js:148-152` 轮次），统计范围不同、二审已明确不混算。
5. **O-05**（承 r4）注释滞后：`TaskSourceProgress.vue:67` 仍写「Y/P/D 三条」；`TaskLastRound.vue:69` 载荷形状；`OtherSourcesGroup.vue:2`「成果页画师组内实例」。
6. **O-06**（承 r4）`dashboard-shell.spec.js:42`（274 滚动记忆）上轮偶发，本轮全量未复现；建议加 `expect.poll` 稳定化。
7. **O-07**（承 r4）`pinyin-table.json` 266981 B：静态数据表，非代码扩展名。
8. **O-08**（承 r4）`artist-panel/query.js:71-72` 注释称「平台名已在 searchArtists 命中」，实际 `searchArtists` 只查 `artist_name`（账号显示名不在内）。
9. **O-09**（承 r4）e2e 夹具 `_task-payload.js:31-32` 本地复制 `MAIN_SOURCES`（自足夹具必要重复）。
10. **O-10**（承 r4）`results.js:51 participated` 排序缺 tie-break（随 O-02 一并修）。
11. **O-11**（新）`other-sources-state.js:1` 注释称「任务三面共用」，实际历史面的父组仍是组件内 `otherOpenRounds`（按轮次持有）＋自有 `toggleOther/toggleOtherItem`；339/338 的**切换判定**确为单点（`applyOtherSourcesSwitch`／`otherDetailsAfterSwitch`），只是历史面的状态形状不同（轮次键）。建议注释改为「进度／最近一轮共用工厂，历史面复用子详情清空判定」，避免下轮误判为「三面同一实现」。
12. **O-12**（新）对照表 336/337 仍只登记成果页宿主状态（`ResultsPage.vue:352/353-358`），任务面现由 `other-sources-state.js:38-42` 提供同一交互；下轮重生成时可补该行与 `task-other-sources.spec.js:66`（不影响本轮结论：渲染义务由共享 `OtherSourcesGroup.vue:36` 覆盖）。
13. **O-13**（新）`otherDetailsAfterSwitch(previous)` 只用参数判类型（数组→`[]`，否则→`{}`），不读内容；命名易被误解为「按内容裁剪」，可改名 `emptyOtherDetails(previous)`。

---

## 结论

- 候选两次复算一致（`349 / 2511654 / ec1c0796…6bcd`），审核期间未改候选；改动面 7 文件与服务端零改动均与整改报告一致。
- M5R4-E01 关闭：两面自造反例 `data-open=1`；334 的隐藏义务同时成立；默认收起、两面独立均有断言；切换判定单点（`other-sources-state.js`＋`store.js`）。
- M5R4-E02 关闭：六行同时含成果页与任务面/画师列表面证据，逐行核到真实声明/使用行；`loc 325 / issues 0 / in=121`。
- 未发现新缺陷或断言弱化：`expect 1354 / assert 3538 / skip 0`，`exports 187 / zero-importers 0`。
- Gate 全绿：`node --test` 869/868/0/1；四支校验器 PASS；代码扩展名 >20 KB count=0；build 580 modules；e2e 214 passed。

五项同时成立，阻断 0 条。

FINAL: PASS/0
