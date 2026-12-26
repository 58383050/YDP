# CLOSING-32 · 行状态 / 改名历史 / 快速定位滑块 / 长名查看 / 社团混排 —— 执行席施工报告

执行席：CLOSING-32 执行席之一（10 条 seq：10、26、72、184、474、507、1005、1006、1007、1008）
工作目录：`D:\program files\tools\codeg-YDP`　未执行 git 提交。

判据 = 项目最高要求（五项，`AGENTS.md`「最高要求」）：功能完整 / 模块化（四子条＋单文件 ≤20000 B）/ 禁止补丁套补丁 / 禁止给不存在的东西加判定 / 留良好修改空间。文末逐条表态。

## 改动文件（本席实际写入）

| 文件 | 改动性质 |
|---|---|
| `src/web/artist-panel/FastScroll.vue` | 加 `dark` 计算属性与两套滑块/轨道底色变量（1007） |
| `src/web/artist-panel/ArtistRow.vue` | 名称可聚焦＋触摸长按的完整名气泡（507） |
| `src/web/artist-panel/RowStatus.vue` | `open` 收成一条权威映射：错误无目标如实提示、null id 专属提示（1006/1008） |
| `src/web/shell/routes.js` | **仅注释**：把「notification 不登记」的理由改成已核实的 B04 卡 target=null（1006） |
| `src/server/identity/names.js` | 改名落带时间的审计事件＋名称历史读面 `nameHistory`（26/72） |
| `src/server/identity/routes.js` | 证伪/撤销两个人工入口（72） |
| `src/server/identity/societies.js` | 社团出现条件的唯一谓词 `appearsInPanel`（474） |
| `tests/unit/b03/{10,26,72,184,474,507,1005,1006,1007,1008}-*.test.mjs` | 新增 10 个用例文件 |
| `artifacts/closing-32/red-ui-rows.log` | 红态实录 |

未改动：`panel-model.js`、`ExceptionFilterBar.vue`、`src/web/shell/store.js`、`ArtistPanel.vue`、`PanelList.vue`、`tokens.json`（所需键已存在：`rowState.*`、`fastScroll.thumb.dark/darkHover`、`colors.dark.surface`）、`src/server/identity/repository.js`（名称历史无需新列）。

## 逐 seq 交付

| seq | 规则ID | 实现位置（文件:行） | 用例文件 | 红态摘要 | 绿态命令 + 结果 |
|---|---|---|---|---|---|
| 10 | G-CAND-14 | `src/server/platform/profile.js:10`（P→`/users/<uid>`）、`:12`（Y/D 注入形态）、`:55`（反解）、`:91`（`isAccountHomepage` 同一判定）；读面 `src/server/identity/account-homepage.js:16` | `tests/unit/b03/10-homepage-locate.test.mjs` | 无红态：本 seq 缺段是「逐来源证据」，实现已在位；取证型用例，如实登记（`red-ui-rows.log` 同条） | `node --test tests/unit/b03/10-homepage-locate.test.mjs` → tests 3 / pass 3 / fail 0 |
| 26 | G-CAND-31 | `src/server/identity/names.js:9`（`RENAME_EVENT` 唯一出处）、`:74-83`（改名同时落旧名审计，`addEvent` 在 `:79`）、`:152`（`nameHistory` 读面带持久 `at`）；悬停保持 `:132`（只有名称） | `tests/unit/b03/26-rename-timeline.test.mjs` | `SyntaxError: … does not provide an export named 'nameHistory'` → tests 1 / pass 0 / fail 1 | `node --test tests/unit/b03/26-rename-timeline.test.mjs` → tests 4 / pass 4 / fail 0 |
| 72 | G-CAND-78 | `src/server/identity/routes.js:88`（falsify）、`:93`（restore）、`:103`（`aliasDecision`，存在性复用 `account-guard.js#requireName`）；领域函数 `names.js:112/122` 不变；证伪状态只有一处事实（返回行 `is_falsified`） | `tests/unit/b03/72-alias-entry.test.mjs` | 路由不存在：`actual: 404 expected: 200`（×2）＋`actual: 'not_found' expected: 'name_not_found'` → tests 3 / pass 0 / fail 3 | `node --test tests/unit/b03/72-alias-entry.test.mjs` → tests 3 / pass 3 / fail 0 |
| 184 | G-CAND-192 | 已有 tooltip 三行 `src/web/artist-panel/SourceButtons.vue:40-44`、视图模型 `:179-189`；贯通证据＝`ReviewWorkbench.vue:190-200`（按 issue 先查 `GET /api/accounts/faults/:issue`）＋`src/server/account-health/routes.js:156` | `tests/unit/b03/184-account-fault-tooltip.test.mjs` | 首轮 `TypeError: … reading 'theme'`（用例缺 `$vuetify` 注入）；次轮 `actual: 500 expected: 200`，体 `{"error":"accountOf is not a function"}`（m3Fixture 未注入，main.js:108 才注入）→ 修用例装配后 tests 2 / pass 2 | `node --test tests/unit/b03/184-account-fault-tooltip.test.mjs` → tests 2 / pass 2 / fail 0 |
| 474 | G-CAND-495 | `src/server/identity/societies.js:86`（`appearsInPanel` 唯一谓词）、`:90-96`（`listForPanel`）；混排 `src/web/artist-panel/panel-model.js:78`；社团类型标识 `ArtistRow.vue:28` | `tests/unit/b03/474-society-mixed-list.test.mjs` | `SyntaxError: … does not provide an export named 'appearsInPanel'` → tests 1 / pass 0 / fail 1 | `node --test tests/unit/b03/474-society-mixed-list.test.mjs` → tests 3 / pass 3 / fail 0 |
| 507 | G-CAND-528 | `ArtistRow.vue:33`（`tabindex="0"`）、`:39-43`（focus/blur/touch）、`:54-60`（`artist-name-full` 气泡）、`:101`（[选择] 500ms）、`:150`（`showFullName`）、`:156-166`（长按入口/出口）、`:254`（气泡样式） | `tests/unit/b03/507-long-name-reveal.test.mjs` | `tabindex actual: undefined`；气泡 0≠1；`TypeError: vm.startLongPress is not a function` → tests 5 / pass 2 / fail 3 | `node --test tests/unit/b03/507-long-name-reveal.test.mjs` → tests 5 / pass 5 / fail 0 |
| 1005 | G-CAND-127 | 异常优先 `ArtistRow.vue:127-132`（已有，本席只补证）；只消费变量 `ArtistRow.vue:208`（异常）/`:211`（扫描）/`:206`（普通行透明）；明暗下发 `ArtistPanel.vue:227-228`；取值 `tokens.json:37-42` | `tests/unit/b03/1005-row-state.test.mjs` | 首轮用例自身断言写错（`:class` 三键恒在、值为 false）→ 修正后 tests 5 / pass 5；产品侧无红（异常优先已实现） | `node --test tests/unit/b03/1005-row-state.test.mjs` → tests 5 / pass 5 / fail 0 |
| 1006 | G-CAND-128 | `RowStatus.vue:54-70`（`open` 单一映射：错误→如实提示、非错误→S04 同一 taskId）；`src/web/shell/routes.js:41-44`（不登记幽灵目标，注释写明依据） | `tests/unit/b03/1006-error-button-f13.test.mjs` | 用例先绿（现有回退行为正确）；根因断言把缺段钉死：`cards.js:77-80` 的 B04 卡 `target === null`、`entryActionOf(card) === null` | `node --test tests/unit/b03/1006-error-button-f13.test.mjs` → tests 4 / pass 4 / fail 0 ｜**状态：部分闭合**（①状态直显 ③深色可读已闭合；②「进入与 F13 同报错一致的既有处理区」未闭合，根因见下节） |
| 1007 | G-CAND-129 | `FastScroll.vue:57`（`dark` 读 `$vuetify.theme.dark`）、`:85`（轨道底色＝`colors.*.surface`）、`:86-87`（两套滑块 token）、`:162/172/179`（样式只消费变量） | `tests/unit/b03/1007-fast-scroll-dark.test.mjs` | 暗色仍取浅色：`actual '#D0D9E6' expected '#434B55'`；`dark` 计算属性缺失 `TypeError … reading 'call'`；`.fast-track` 无 `background: var(--fs-track-bg)` → tests 5 / pass 2 / fail 3 | `node --test tests/unit/b03/1007-fast-scroll-dark.test.mjs` → tests 5 / pass 5 / fail 0 |
| 1008 | G-CAND-130 | `RowStatus.vue:61`（`openTarget('task', task.id)`，非错误唯一映射）、`:65`（null id 专属提示「任务尚未建立，暂不可进入详情」） | `tests/unit/b03/1008-task-target.test.mjs` | `actual: '任务详情暂不可用' expected: '任务尚未建立，暂不可进入详情'`；多候选 null 那条提示不符 → tests 4 / pass 2 / fail 2 | `node --test tests/unit/b03/1008-task-target.test.mjs` → tests 4 / pass 4 / fail 0 |

十文件合跑：`node --test tests/unit/b03/{10,26,72,184,474,507,1005,1006,1007,1008}-*.test.mjs`
→ **tests 38 / pass 38 / fail 0**。

## 待依赖复核（seq 1008 → G-CAND-130）

- 依赖项：**B04 已收口**（`AGENTS.md` §7：B04 账目 315 行＝259 已实现 / 50 待依赖 / 6 未实现，全量二审 r5 `PASS/0`，收口记录 `artifacts/B04/m6-stage1-closeout.md`）。
- 依赖点：`#/dashboard/task/:id` 目标由 B04 M4 在 `src/web/shell/routes.js:42` 注册；`parseHash` 精确形态在 `routes.js:20-21`。
- 复核结论：`openTarget('task', 2)` → `#/dashboard/task/2`，`parseHash` 得 `{page:'dashboard', view:'task', taskId:2}`，与 `tests/integration/crawl/629-panel-crawl-facts.test.mjs:70` 同一形态断言一致；`openTarget('task', null)` → `null`（不产生 `#/dashboard/task/null`）。
- 因此 1008 的「排队未建任务」分支是**依赖已到位后的真实分支**，不是待依赖欠账：本席已把它落成专属提示并有用例。

## 未闭合 / 需上级裁决

### 闭合状态一览

- **已闭合（9 条）**：10、26、72、184、474、507、1005、1007、1008。
- **部分闭合（1 条）**：1006——①所有真实状态在主行直显（含错误文字为可聚焦按钮）已闭合；③深色可读已闭合；②「错误文字进入与 F13 右侧同报错完全一致的处理区」**未闭合**（根因见下）。不标整行已实现。

### 1006 → G-CAND-128 ②「错误文字进入与 F13 右侧同报错完全一致的处理区」——**未闭合，根因如下**

1. F13 侧没有可定位的单一记录：`src/server/notifications/cards.js:77-80`（N11「原件未要求处理入口的卡 target 为 null」）给 B04「抓取失败」卡 `target: null`，`src/web/shell/notification-targets.js#entryActionOf` 因此返回 `null` → 该卡在通知栏不可点击。
2. 行侧没有 F13 报错标识：`src/server/crawl/artist-panel-read.js:44-49` 的行任务形状是 `{id, queueId, state}`，`id` 是 `crawl_task.id`，不含 `acct:` / review item 标识。
3. 按 G-CAND-128 原文的失效分支（「无法获得可验证的处理路由……必要时反馈『该报错已更新/暂不可处理』，不跳错页」），现状行为正确：错误文字是键盘可聚焦按钮，点击只给行内提示「该报错暂不可处理」，hash 不变、不发写请求。
4. **本席没有假注册目标**：派单第二轮明确要求「若确认 F13 抓取失败卡没有可定位的单一记录，如实写未闭合＋根因，不要假注册空目标」。`openTarget('notification', …)`（从未注册的幽灵目标）已从 `RowStatus.open` 删除，只保留一条权威映射。
5. 闭合条件（交上级裁决）：需要 F13 为抓取失败建立单一可定位记录（例如卡片携带 `crawl_task` 标识并注册对应目标），或原裁定「抓取失败无需处理入口」继续保持——两者都不是本席可单方面决定的产品语义。

### 26 的「悬停显示改名时间」——**按原件不改，理由如下**

派单要求「在 ArtistRow 悬停别名列表里给出『曾用名（时间）』」，落地时受两条硬约束阻止，已改为「时间走持久审计 + 名称历史读面」：

1. 原件 G-CAND-31 原文：「**悬停仅显示已知其他名称，不断言悬停展示每次改名的时间/证据**」——把时间塞进悬停超出该条限定的展示范围。
2. 既有验收已把该语义钉死：`tests/e2e/artist-panel/row-state.spec.js:259` 断言 `title` 不含「改名时间」；`tests/integration/identity/names.test.js:96` 用 `deepEqual` 锁定 `hoverNames` 返回形状（只两个键），该文件不在本席可改范围。
3. 落地替代：改名时间作为 `identity_event(kind='artist_renamed', detail=旧名, at=时间)` 持久落库（`names.js:74-83`），经 `nameHistory` 与证伪/撤销入口的响应体读回（`routes.js:103-108`），不新建表、不建第二套历史、不由前端补时间。
4. 证伪状态也不在历史读面重复表示：它只有 `artist_name.is_falsified` 一处事实，由证伪/撤销返回行与悬停/检索排除直接消费（首版曾把它塞进 `nameHistory`，被 `verify-readers` 判为 ZERO_READER 零消费者字段，已按第 4 项删掉）。

### 跨席冲突（曾出现，已复测转绿）

`tests/integration/identity/schema-negative.test.js:204`（R2C-04「src/web 公开面与死字段收窄」）曾为红，命中文件全部是**另一执行席**在 `tests/unit/b03/` 新建的用例（`188/190/194/196/513`、`_artist-panel-harness.mjs`，命中 `scroll:` / `.scroll` 形态）。本席 10 个用例文件对该正则 0 命中。最新复测：identity 三目录 **172 / 172 / 0**，该条已绿。

## 复验命令与结果（本席执行）

```
node --test tests/unit/b03/10-homepage-locate.test.mjs … 1008-task-target.test.mjs   → tests 38 / pass 38 / fail 0
node --test --test-concurrency=1 "tests/unit/identity/*.test.js" "tests/integration/identity/*.test.js" "tests/integration/identity/*.test.mjs"
                                                                                    → tests 172 / pass 172 / fail 0（R2C-03 曾因本席新增码复写转红，改用 `requireName` 后转绿；R2C-04 的跨席命中已由对方修复，复测已绿）
node --test tests/unit/b03/72-alias-entry.test.mjs tests/integration/identity/schema-negative.test.js
                                                                                    → 11 / pass 11 / fail 0（R2C-03 转绿；R2C-04 经对方修复后也转绿）
node --test --test-concurrency=1 "tests/unit/web/*.test.js" "tests/unit/web/*.test.mjs" "tests/unit/b05/*.test.mjs"
                                                                                    → tests 322 / pass 322 / fail 0
node tools/verify-readers.mjs                                                        → PASS ZERO-READER keys=2129（ZERO_READER 0）
node tools/verify-batch-plan.mjs                                                     → PASS V1–V7
node tools/verify-schedule.mjs                                                       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03                                                → PASS BATCH-TABLE B03
单文件体积机检（src,tests 的 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）→ over20k_count=0
```

改动文件体积：`ArtistRow.vue 9997 B`、`RowStatus.vue 4163 B`、`FastScroll.vue 7453 B`、`identity/routes.js 3911 B`、`identity/names.js 7281 B`、`identity/societies.js 5987 B`、`shell/routes.js 3379 B`（均 <20000 B）。

## 第 2—5 项逐条表态

**第 2 项 模块化（四子条＋单文件上限）**

- *依赖接口不依赖实现*：新增依赖只有既有公开面——`names.js` 用 `repo.listNames/listEvents/addEvent`（仓储导出）、`routes.js` 用 `requireName`（`account-guard.js` 唯一守卫）、`societies.js` 用 `repo.listSocieties()`、`FastScroll` 用 `tokens` 与 `$vuetify.theme.dark`（与 `SourceButtons.vue:126-128` 同一既有范式）。没有深引用对方内部路径或字段；`artist-panel` 不 import `identity` 内部实现（面板经 `society.listForPanel` 注入）。
- *单一职责*：`FastScroll` 只承载「右缘定位轨道的几何＋配色」，移走该问题则轨道渲染/拖动/浮窗/配色全部失效；`nameHistory` 只回答「这位画师的历史名称及其持久改名时间」，移走则 26/72 的时间读回一起失效；`appearsInPanel` 只回答「社团是否出现在画师列表」；`RowStatus.open` 只回答「一条状态文字的点击去向」，移走则状态点击反馈一起失效。没有出现「还…还…顺手…」的输出集合。
- *组合优先于继承*：未新增任何 `extends`；依赖一律函数注入（`loadSfc/loadB03Sfc` 按名注入、`createIdentityRoutes({repo})`）。
- *状态纪律*：未新增模块级/全局可变状态。`ArtistRow` 新增的 `nameFocus/longPressReveal/longPressTimer` 都是组件实例数据（随实例销毁，`beforeDestroy` 清计时器），不属「全局/模块级可变状态」；`names.js` 的 `RENAME_EVENT` 是 `const` 常量。
- *单文件上限*：改动文件最大 9997 B，全仓源码扩展名 `>20000 B` count=0（实测命令见上）。

**第 3 项 禁止补丁套补丁**

- 改名的「旧名转曾用名」仍由 `repository.setCurrentName` 唯一实现，本席只补一条审计事件（`addEvent` 是既有唯一事件写入面），没有第二套历史表、没有覆写或兼容层。
- 证伪/撤销仍只有 `names.js#falsifyAlias/restoreAlias` 两个权威实现；新路由只做解包与调用，存在性判定复用 `requireName`（未复写 `name_not_found`，实测 R2C-03 转绿）。
- 错误/进度点击只有一条映射（`RowStatus.open`），删掉了从未注册的 `notification` 目标调用，而不是给它加兼容分支。
- 滑块配色只有 `tokens.json` 一处表示，组件两套取值都是变量。

**第 4 项 禁止给不存在的东西加判定、校验**

- 未注册假目标：`openTarget('notification', …)` 调用被删除（该 kind 从来不存在），`TARGETS` 未新增任何未实现的目标。
- 未重复校验上层不变量：`appearsInPanel` 只判 `status === 'confirmed'`，证据要求由唯一建档入口 `createSociety` 的 `requireEvidence` 强制，读面不重判；`--fs-*` 变量不在组件内再校验 token 是否存在。
- 未写不可达分支：`RowStatus.open` 的三种提示分别对应三种真实可达情形（错误无目标 / 非错误且 id 为 null / 非错误且路由未注册）。
- 未为「以后可能」写回退：`ArtistRow` 的完整名气泡只在两种真实输入下显示，没有额外兜底路径。
- 未放无调用方的公开面：`nameHistory` 有两个路由调用方；`appearsInPanel` 被 `listForPanel` 使用；`showFullName` 被模板使用。

**第 5 项 留下良好的修改空间**

- 一个事实一处表示：滑块两套配色只在 `tokens.json`；改名时间只在 `identity_event.at`；「哪些任务状态算错误」只在 `RowStatus.vue#ERROR_STATES`；社团出现条件只在 `appearsInPanel`。
- 小改动不牵涉面广：新增暗色配色未改父组件（组件内读主题，与既有范式一致）；新增完整名气泡只在 `ArtistRow` 内闭合；证伪/撤销未触碰绑定、检索、归档等其它路径。
- 未改并行席位的文件（`panel-model.js`、`ExceptionFilterBar.vue`、`store.js`、`ArtistPanel.vue`、`PanelList.vue`），因此后续若要给 507 的气泡换位置或给 1007 传 prop，都是局部改动。
