# CLOSING-32 · 画师侧栏异常筛选组（16 行）执行报告

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现（不深引用内部路径/字段）；单一职责（移走该问题则全部输出一起失效）；组合优先于继承（不得新增 `extends`，用函数注入/事件/组合根装配）；状态纪律（模块级可变状态必须代码内 `@state-holder` 登记）。单文件上限 20000 B，超限只能按功能边界拆分。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验上层不变量，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0. 改动文件

| 文件 | 性质 | 字节 |
|---|---|---|
| `src/web/artist-panel/panel-model.js` | 改：新增 `openTodoSeq` / `newExceptionArtistIds` / 浮层生命周期四个纯函数；L02=B 排序；`nextExceptionTarget` 锚点语义 | 8880 |
| `src/web/artist-panel/exception-feed.js` | 新：异常待办读面状态机（请求序号、失败保持、成功替换、真实清零退出） | 2929 |
| `src/web/artist-panel/ArtistPanel.vue` | 改：读面委托、失败/加载态下发、相邻定位 watcher、浮层纯函数接线 | 17705 |
| `src/web/artist-panel/ExceptionFilterBar.vue` | 改：`error`/`loaded` 两态 + 三档文案 | 2134 |
| `tests/unit/b03/*.test.mjs` | 新：16 个 seq 用例（55 tests） | — |
| `tests/unit/b03/_artist-panel-harness.mjs` | 新：ArtistPanel 夹具（按名注入依赖，不渲染） | — |

`ExceptionNewNotice.vue` 曾按初版派单新建，复核原件 D017 后**已删除**（左侧不得另弹新增提示）；`PanelHeader.vue` 未改（入口本就无计数）。

## 1. 逐行结论

| seq | 规则ID | 实现位置（真实 文件:行） | 用例文件 | 红态输出摘要 | 绿态命令+结果 |
|---|---|---|---|---|---|
| 186 | G-CAND-194 | `src/web/artist-panel/ArtistPanel.vue:260-268`（只有当前查看画师退出真实集合才定位）；`panel-model.js:178-193`（锚点：viewing 在 before 用其位置，否则用刚离开的那一行；无相邻成员返回 undefined） | `tests/unit/b03/186-exception-next-target.test.mjs` | 模型语义在旧实现上已满足（4 tests 绿）；**组件接线缺口**＝等长成员替换不触发定位，由 190 用例红→绿证明（同一实现） | `node --test ... 186-*.test.mjs` → 4/4 pass |
| 187 | G-CAND-195 | `ExceptionFilterBar.vue:8,29-36`（三档文案）；`ArtistPanel.vue:26-32`（`:error`/`:loaded` 下发） | `tests/unit/b03/187-exception-count-error.test.mjs` | 旧 `ExceptionFilterBar` 无 `error`/`loaded`：3 条断言失败（失败态显示 `0`、首次未返回显示 `0`） | 6/6 pass |
| 188 | G-CAND-196 | `panel-model.js:78-89`（`openTodoSeq`）、`:101-138`（异常模式 L02=B 排序）；`exception-feed.js:57-68`（成功读取后实时替换） | `tests/unit/b03/188-exception-insert-notice.test.mjs` | 实施前 `openTodoSeq` 不存在 → `SyntaxError: does not provide an export named 'openTodoSeq'`（文件级红） | 3/3 pass |
| 190 | G-CAND-198 | `ArtistPanel.vue:260-268`（左侧独立前进，不写 `viewingArtistId`、不碰浮层） | `tests/unit/b03/190-left-right-independent.test.mjs` | 3 条全红：旧 watcher 在 `next.length === before.length` 时直接 return（等长替换不前进）；且长度变化即移动（不看当前画师是否退出） | 3/3 pass |
| 191 | G-CAND-199 | `panel-model.js:140-146`（`newExceptionArtistIds`＝两版真实集合差集） | `tests/unit/b03/191-new-artist-count.test.mjs` | 缺导出（文件级红） | 5/5 pass |
| 192 | G-CAND-200 | `exception-feed.js:37-55`（请求序号/失败保持）、`:57-68`（成功且归零才退出）；`ArtistPanel.vue:365-370`（`leaveException`） | `tests/unit/b03/192-auto-exit-on-empty.test.mjs` | 3 条红：非 ok 用 `{ items: [] }` 覆盖真实集合；无请求序号；`fetchOpenItems` 不返回 promise | 4/4 pass |
| 193 | G-CAND-201 | `panel-model.js:101-138`（排序只随最近新建待办前移）；`exception-feed.js:57-68`（不产生任何左侧提示） | `tests/unit/b03/193-existing-artist-no-notice.test.mjs` | 缺 `openTodoSeq`/`newExceptionArtistIds` 导出（文件级红） | 2/2 pass |
| 194 | G-CAND-202 | `ArtistPanel.vue:260-268` + `panel-model.js:178-193` | `tests/unit/b03/194-locate-adjacent.test.mjs` | 3 条红：末位/中间相邻前进均无接线 | 3/3 pass |
| 195 | G-CAND-203 | 左侧义务＝不出现提示（`ArtistPanel.vue` / `ExceptionFilterBar.vue` / `PanelList.vue` 均无 `新增 N` 与 `ExceptionNewNotice`）；口径＝`panel-model.js:140-146` | `tests/unit/b03/195-click-locate-new.test.mjs` | 缺 `newExceptionArtistIds`；初版左侧组件存在时「无提示」断言失败（见 `red-artist-panel.log` 195 行 ENOENT） | 2/2 pass |
| 196 | G-CAND-204 | `exception-feed.js:57-68`（失败/迟到不进入退出分支）+ `ArtistPanel.vue:365-370`（一次性 3 秒说明复用既有 `showExceptionNotice`） | `tests/unit/b03/196-background-clear-exit-notice.test.mjs` | 1 条红：迟到响应（序号落后）仍会清零并提示 | 3/3 pass |
| 513 | G-CAND-534 | `ArtistPanel.vue:449-452`（`viewAdded` 按稳定 ID 定位、失败如实置 `addedMiss`）；`PanelList.vue:16-19`（回执＋「查看画师」＋不可定位提示，既有实现） | `tests/unit/b03/513-add-artist-keep-scroll.test.mjs` | 实现无需改动（既有逻辑已满足「不自动滚动、点击才定位、筛选不清」）；初版用例因夹具未观察 props 而失败，修正夹具后直接绿 | 4/4 pass |
| 469 | G-CAND-490 | `panel-model.js:154-163`；`ArtistPanel.vue:393-415`（`toggleOther` / `onDocumentDown`） | `tests/unit/b03/469-popover-toggle-outside.test.mjs` | 缺 `popoverAfterToggle`/`popoverClosesOnDown` 导出（文件级红） | 4/4 pass |
| 470 | G-CAND-491 | `panel-model.js:148-152`（`popoverEntry` 只认可见结果集）+ `store.js` 单值 `panelPopover`（既有） | `tests/unit/b03/470-popover-single-open.test.mjs` | 既有逻辑已满足（实现前即通过）；本轮只把开关分支下沉为纯函数并补接线断言 | 2/2 pass |
| 471 | G-CAND-492 | `panel-model.js:165-168`；`ArtistPanel.vue:416-430`（`reanchor` 用真实 rect 与 `scrollerRect()`） | `tests/unit/b03/471-popover-anchor-scroll.test.mjs` | 缺 `anchorInsideBody`（文件级红） | 3/3 pass |
| 500 | G-CAND-521 | `panel-model.js:170-173`；`ArtistPanel.vue:247-256`（`popoverRow` watcher：来源为空即关闭） | `tests/unit/b03/500-popover-live-refresh.test.mjs` | 缺 `popoverAfterRefresh`（文件级红） | 3/3 pass |
| 501 | G-CAND-522 | `panel-model.js:148-152`；`ArtistPanel.vue:247-256`（离开结果集→关闭；仍可见→重定位） | `tests/unit/b03/501-popover-follow-filter.test.mjs` | 既有 watcher 已满足；红态为初版夹具缺 `$refs.list`/`popoverTrigger`（`this.$refs.list.measure is not a function`），修正后绿 | 2/2 pass |

绿态命令（本组 16 个文件，实际运行）：

```
node --test --test-concurrency=1 "tests/unit/b03/18*.test.mjs" "tests/unit/b03/19*.test.mjs" \
  "tests/unit/b03/513-*.test.mjs" "tests/unit/b03/469-*.test.mjs" "tests/unit/b03/470-*.test.mjs" \
  "tests/unit/b03/471-*.test.mjs" "tests/unit/b03/500-*.test.mjs" "tests/unit/b03/501-*.test.mjs"
→ tests 55 / pass 55 / fail 0（artifacts/closing-32/green-artist-panel.log）
```

红态原始输出：`artifacts/closing-32/red-artist-panel.log`（实施前 tests 47 / pass 24 / fail 23）。

## 2. 未闭合与部分闭合（如实记）

| seq | 已闭合部分 | 未闭合部分与根因 |
|---|---|---|
| 188 | 左侧：成功读取后实时插入集合、L02=B 排序、不强制滚动/不抢焦点、无任何左侧新增提示 | **右侧通知栏承载「新增 N 位待确认画师」未闭合**。根因＝B08 通知域未提供该卡片（`src/server/notifications/cards.js:66-68` 只按 open 事项逐条出卡，无「本批新进入不同画师」聚合卡），且不在本派单文件范围 |
| 191 | 计数口径＝`newExceptionArtistIds`（不同画师差集：既有画师新增不计、同画师多待办算 1、同 subject 追加 404 历史不计） | 同上：该数字的**展示**由右侧通知栏承载，未接入 |
| 195 | 左侧不出现该提示；名单口径（本批不同新增画师）可用 | 右侧通知卡片上的「点击→列本批名单→选定才定位」未闭合，根因同上（B08 未提供卡片与点击面） |

> [!IMPORTANT]
> `newExceptionArtistIds` 当前只有用例调用方，生产侧调用方属右侧通知域（未接入）。按派单要求保留该导出与用例作为 191 的口径证据；审核席若要按第 4 项判「无调用方公开面」，可与 188/195 的右侧缺口合并处理，删或接入二者择一。

## 3. 待依赖复核（5 行）

依赖已闭合依据：

- B02 seq 76 已实现（其他来源入口只在有真实低频来源时出现）。
- `src/server/http/routes.js:185`：`otherSourceKeys: priority.availableSources` —— 浮层来源来自服务端真实来源集合，不前端编造。
- B04/B08 已收口（`ledger/SCHEDULE.md`）。

| seq | 规则ID | 结论 | 证据 |
|---|---|---|---|
| 469 | G-CAND-490 | 既有逻辑满足，未重写；开关/外部点击判定下沉为 `popoverAfterToggle` / `popoverClosesOnDown` | `panel-model.js:154-163`；`ArtistPanel.vue:393-415`；`469-popover-toggle-outside.test.mjs` 4/4 |
| 470 | G-CAND-491 | 既有单开（store 单值）满足；浮层只认可见结果集 | `panel-model.js:148-152`；`470-popover-single-open.test.mjs` 2/2 |
| 471 | G-CAND-492 | 既有 `reanchor` 满足（真实 rect + 真实列表视口）；判定下沉为 `anchorInsideBody` | `panel-model.js:165-168`；`ArtistPanel.vue:416-430`；3/3 |
| 500 | G-CAND-521 | 既有 watcher 满足「来源全消失即关闭」；判定下沉为 `popoverAfterRefresh` | `panel-model.js:170-173`；`ArtistPanel.vue:247-256`；3/3 |
| 501 | G-CAND-522 | 既有 watcher 满足「仍在结果则跟随、离开则关闭」，不按下标/名称改投 | `ArtistPanel.vue:247-256`；2/2 |

## 4. 已知限制与观察项

1. **L02=B 排序键**：`/api/review/items` 读面（`src/server/attribution/repository.js:139`）只返回 `id/kind/subjectKey/status/evidence/note`，无 `createdAt`。`openTodoSeq` 按派单要求先取 `item.createdAt ?? item.created_at`，两者皆无时取 `item.id`（INTEGER PRIMARY KEY 单调递增，越新越大，与时间同向），不编造服务端没有的字段。若后续读面补 `createdAt`，该函数自动改用它，无需改调用方。
2. **未跑浏览器 e2e**：`tests/e2e/artist-panel/exception-filter.spec.js` 本轮未运行（主控统一门禁）。已按源码核对两处会被本次改动影响的位置：①`exception-count` 文案新增「读取中…」态，e2e 的 `toHaveText` 会自动等待到成功态；②193 反例正则 `/新增\s*\d+\s*位画师/` 与左侧现状（无该文案）一致。
3. **回归范围**：`tests/unit/web/*.test.*` 301/301 pass（含 `525-artist-draft-restore.test.js` —— 该用例按源码切片执行 `leaveException`，本轮已把 `feed` 调用移出该方法以免污染其契约）。全仓门禁由主控统一运行，本报告不宣称全仓结果。
4. **单文件体积**：`src`+`tests` 中 `.js/.mjs/.vue/.css` 等 `>20000 B` 计数＝0（实测）。`ArtistPanel.vue` 在加入读面逻辑后曾达 21374 B，已按功能边界把「异常待办读面状态机」拆到 `exception-feed.js`（现 17705 B / 2929 B），未压缩代码、未调阈值。

## 5. 第 2—5 项逐条表态

- **第 2 项 模块化**：依赖单向——`ArtistPanel.vue → exception-feed.js → panel-model.js`，`panel-model.js` 不 import 任何 UI/网络；消费方只用导出函数签名，不读对方内部字段（`exceptionState` 是唯一的状态映射点，读写都回到组件 data，不另存第二份）。单一职责——`exception-feed.js` 只承载「异常待办读面」（移走它则请求序号/失败保持/清零退出全部失效），`ExceptionFilterBar.vue` 只承载计数文案，`panel-model.js` 只承载派生纯函数。组合优先——未新增 `extends`，全部函数注入。状态纪律——未新增模块级可变状态；`readSeq`/定时器都在 `createExceptionFeed` 闭包内（随组件生命周期），`store.js` 既有 `@state-holder` 未改动。体积：全部文件 ≤20000 B（实测 count=0）。
- **第 3 项 禁止补丁套补丁**：异常集合归属只有 `matchedSubjects` 一处匹配、集合只有 `exceptionIdSet` 一处派生、L02=B 只有 `sortRows` 一处排序、读取应用只有 `feed.apply` 一处；浮层开关/可见性各只有一处判定，未留旧分支、未加兼容层（旧 `exceptionOrder` 长度分支与 `{ items: [] }` 兜底已删除）。
- **第 4 项 不加多余判定**：未新增无调用方公开面（`applyOpenItems`/`locateNew` 等薄包装已删除；`readOpenItems` 是 `fetchItems` 默认实现，真实调用）。未重复校验上层不变量（`/api/review/items` 已保证 `status=open`，前端不再过滤 status）。未写不可达分支（失败/迟到/空集合三条路径各有用例）。唯一保留的待接入导出 `newExceptionArtistIds` 已在 §2 明示，供右侧通知域接入或按裁定删除。
- **第 5 项 修改空间**：文案只在 `ExceptionFilterBar.label` 一处；排序键只在 `openTodoSeq` 一处；相邻定位只在 `nextExceptionTarget` 一处；浮层可见性只在 `popoverEntry` + `reanchor` 两处（分别对应「成员是否还在结果」与「是否还在视口」，不是同一事实的两份表示）。新增读面逻辑独立成 2.9 KB 模块，后续改读取/清零策略只动该文件。
