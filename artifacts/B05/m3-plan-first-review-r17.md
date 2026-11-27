M3_PLAN_FIRST_REVIEW: FAIL/3 · INCREMENTAL（v16 → v17）

# M3 施工方案 · 一审 r17（增量：v16 → v17）

- 对象：`artifacts/B05/m3-plan.md`，437 行 / 61858 B / SHA-256 前 16 位 `890564ff61ccc86e`，标题「# B05 M3 施工方案（薄规格）v17」——与派单一致。
- 判据：项目最高要求五项（`AGENTS.md`「最高要求」原文）。
- 对照：r16 报告（全量，`FAIL/2`）＋ 规则原件（`ledger/rules.jsonl`、`_intake/extracted/R275_D018/02_现行规则原件_已修正/`）＋ 现仓库代码（`src/server/waterfall/*`、`src/web/waterfall/WaterfallPage.vue`、`src/web/shell/store.js`）。
- 只读声明：本轮未修改 `src/`、`tests/`、`ledger/` 与方案文件；复核 SHA 前后一致。

## §1 逐项判定

### 1.1 r16 B-1（seq 114「显示明确的正在准备状态」）——机制闭合，三处一致缺一处

- §5.2 L204—207：`PageInput` 的 pending 文本由 `wf.seekRequest !== null` 派生（computed，不新增状态），文案「正在准备第 {target} 页」标 `[选择]` 并给理由（原件只要求「明确的正在准备状态」与「标为待跳转」，未定文案）；`seekRequest` 清空即同帧消失；同段明写等待期草稿与画面页码均不变、二者仍是各自唯一来源。
- §6 L359：断言含「提交等待期间草稿数字不被改写」「输入框旁显示「正在准备第 N 页」（由 `seekRequest` 派生，槽清空即同帧消失）」「成功后数字与画面同帧更新」。
- 唯一状态持有者核对：`seekRequest` 的唯一写入方仍是 `PageInput`（§2 L34、§5.2 L202 事件契约），`clearSeekRequest()` 仍是唯一清点（§4.2 L130），`pendingPage` 未被复用（§4.1 L133 末句「局部 `pendingPage` 与其守卫保持不变」）。→ 无第二状态持有者。
- 一致性缺口：§4.1 L84 的 `PageInput.vue` 职责行仍只写「页码输入框：草稿态、↑↓/←→、Enter、Esc/失焦」，未列 pending 展示。契约与断言足以施工，故不阻断，列观察 O-01。

### 1.2 r16 B-2（seq 115「非阻塞提示有内容更新」）——未闭合

逐项核对（对应派单第 (2) 条）：

| 检查项 | 结果 |
|---|---|
| 订阅既有 `onCrawlChanged`（`store.js:198—201`；方案写作 190—199，范围略宽） | 成立：§5.2 L232、§4.1 L133 |
| `beforeDestroy` 退订 | 成立：同两处（`onCrawlChanged` 返回退订函数，`store.js:200`） |
| 比对载荷 `total` | **不成立**：载荷无 `total`（阻断 B-1） |
| `frozenTotal` 与 `items` 同批更新 | **不成立**：文字有、数据源无（B-1） |
| 仅真实不等才置 `updateHint` | 成立：L232「仅在真实不等时」 |
| 复用既有状态文本构件 | 成立：`waterfall-page__state`（`WaterfallPage.vue:13—15`） |
| 不新建轮询／第二推送通道 | 成立：无 `setInterval`、无第二 `EventSource`；但每事件一次 GET 引入副作用（B-2） |
| §2 标注为局部态、不进 `store` | 成立：§2 L35 |
| §6 三向断言（变化时出现／未变时不出现／刷新后消失） | 文本齐（L360），第三向无清除写点（B-3） |

### 1.3 O-01／O-02／O-03

- **O-01 全屏**：§4.1 L82 `TopBarActions.vue` 职责补「含整页全屏的进入/退出与 `fullscreenchange`/`fullscreenerror` 反馈」；§6 L352 补「系统主动退出（Esc/浏览器 UI）与窗口焦点变化后，按钮态与实际 `document.fullscreenElement` 一致」；§5.3 L252 保留「拒绝/不支持/Esc 退出要如实反馈」。→ 闭合。残余：监听解绑未写，列观察 O-03。
- **O-02 seq 117**：§6 L362 已补「有轻量提示且 `page`/画面不变」。→ 断言闭合；渲染位与文案仍无落点（观察 O-02）。
- **O-03 `applyView` 口径**：§6 L358「`applyView` 后 `pageCount` 恒为已确证正整数（协议保证；首屏提交前为 `0` 哨兵）」与 §4.2 L130「该 0 仅表示「首屏尚未提交」，`applyView` 后恒为正整数」、§5.2 L183 接口注释三处同口径。→ 闭合。

### 1.4 `total`／`frozenTotal` 是否构成「总量」的第二处表示

- `pageCount` 由服务端 `pageCountOf(total)` 派生（`paging.js`），客户端只消费不重算（§4.1 L133 明写「直接取 `payload.pageCount`」）。`total` 是上游事实，由 `pageCount` 反推有损：`total` 0 与 1—40 同为 `pageCount` 1，41 与 79 同为 2，故 `frozenTotal` 不能用 `pageCount × 40` 代替。
- 结论：**不构成重复表示**，前提是 `total` 真实出料并登记唯一消费方（仅 seq 115 比对）。现状 `total` 不出料，问题不是「重复表示」而是「表示不存在」（见 B-1）。
- 附：若按 B-1 的修法把 `total` 加进 `head()`，须在 §4.2 登记 `snapshot.js`／`view.js` 增量并写明唯一消费方，否则成零读者字段（最高要求第 4 项）。

### 1.5 增量完备性（v16 → v17）

- 修订史 L7 声明的改动逐处核对在位：§2 L35（新行「有内容更新」提示）、§4.1 L82（全屏职责）、§4.1 L133（`WaterfallPage.vue` 增订阅与 `frozenTotal`）、§5.2 L204—207（pending 派生）、§5.2 L232（更新提示不变量）、§6 L352/L358/L359/L360/L362（107/113/114/115/117）。
- 未发现声明之外的功能面新增：无新文件、无新 `store` 键、无新端点、无新事件名。增量资格成立。
- 但两处引用与现仓库不符：`total`「`snapshot.js:48` 随载荷出料」不实（B-1）；`/api/waterfall?page=1` 的 `page` 不被该端点读取，且该 GET 会新建浏览文档（B-2）。增量内容不成立。

### 1.6 新面与零读者

- `updateHint`／`frozenTotal` 是 `WaterfallPage` 局部字段：唯一写点（订阅回调）、唯一读点（模板状态位），无公开面；未进 `store`、未新增事件名。
- 但 `frozenTotal` 无初值来源（B-1）、`updateHint` 无清除写点（B-3）——「有置真、无置假」会落成常显，与 §2 L35「不常显」相反。

## §2 阻断（3）

### B-1（seq 115）比对字段 `total` 不在任何载荷里，`frozenTotal` 无初值来源

- **位置**：§5.2 L232「拿 `total`（`snapshot.js:48` 随载荷出料）与本地 `frozenTotal`（最近一次 `init`／跳页／刷新载荷的 `total`）比对」；§2 L35；§4.1 L133；§6 L360。
- **事实**：`snapshot.js:48` 的 `total: sortedCards.length` 写在 `freeze()` 内部的 `snapshot` 对象上；对外载荷由 `head()`（`snapshot.js:20—32`）组装，字段只有 `viewId/version/page/pageSize/pageCount/totalKnown/pageCountKnown/pageCountConfirmed/items`，**不含 `total`**；`view.js:48—53` 的 `buildView` 只做 `{ ...result, anchor }`，`routes.js:44—53` 的 GET 直接返回它；`seek()` 同样只展开 `head()`（`snapshot.js:65—76`）。全仓 `grep total` 在 `view.js`／`WaterfallPage.vue` 均无命中。
- **为何阻断**：seq 115 三条断言（变化时出现／未变时不出现／刷新后消失）全部以 `total` 为判据；施工方只能二选一——改服务端协议（`snapshot.js`／`view.js` 不在 §4.1 十五个新建、也不在 §4.2 十四个增量之内，等于计划外改动）或自造替代（`pageCount` 有损：0 与 1—40 同得 1，41 与 79 同得 2，「真实变化」判不出来）。这正是 r16 B-2「无触发源」的同一缺陷，只是从「没有触发」变成「有触发、没有可比的数据」。
- **修法方向**：把 `total` 加进 `head()` 的返回（与 `pageCount` 同源出料），并在 §4.2 增列 `snapshot.js`／`view.js` 的增量与单测（含「空集合 0 与 1—40 不混同」「41 与 79 不混同」两条）；`frozenTotal` 的初始化句同步落到 §4.1 L133「与 `items` 同批更新」处。

### B-2（seq 115）探针 GET 会新建浏览文档并触发 8 份淘汰，最终打掉本页自己的 `viewId`

- **位置**：§5.2 L232「每次触发取一次 `/api/waterfall?page=1…`（同当前筛选/严格参数）」。
- **事实**：`routes.js:3` 明写 GET `/api/waterfall`＝「首次加载建立冻结视图」；该端点只读 `strict`／`anchorWorkId`（`routes.js:48—51`），**不读 `page`**；`view.js:51` 以 `{ viewId }`（缺省 `null`）调 `store.freeze`；`snapshot.js:39—58` 中 `viewId == null` 即新建 `wf-N` 文档并 `documents.set` 到队尾，`MAX_DOCUMENTS = 8`（`:14`），`size > 8` 时删除队首（`:58`，即最旧文档）。本页文档建于 `init`，只有主动刷新会把它移到队尾。
- **为何阻断**：每次 `crawl-changed` 建一份新文档；连续 8 次后，本页 `viewId` 成为最旧并被淘汰，此后 `/api/waterfall/page` 与 `POST /api/waterfall/refresh` 对该 `viewId` 一律 `stale_view`（`snapshot.js:67—69`；`routes.js:65` 映射 409），seq 111 的跳页与 seq 115 的主动刷新同时失效。方案把会改状态的端点当只读探针用，且 `?page=1` 是无效参数，说明对端点语义的引用不实。
- **修法方向**：探针改用既有 `GET /api/waterfall/page?viewId&version&page=1`（同一文档、不新建、不淘汰；版本不符的 409 视为「视图已换代」，不置提示），并删掉 `?page=1` 的错误引用；B-1 的 `total` 随之从 `head()` 出料即可同时服务两条端点。若坚持新建文档，须写明配额与淘汰策略，但那会与「不新建第二通道」「不重排」冲突，不建议。

### B-3（seq 115）`updateHint` 只有置真写点，没有清除写点

- **位置**：§6 L360「提示为 `WaterfallPage` 局部态，主动刷新成功后消失」；§5.2 L232、§4.1 L133 只有「仅在真实不等时置 `updateHint = true`」。
- **事实**：全文 `updateHint` 仅 L35／L133／L232 三处，均为置真；`applyView`（`WaterfallPage.vue:146`）是 `init`／跳页／刷新三路共用的唯一提交点，方案未写在该点（或 `refreshView` 成功分支）置假，也未回答「跳页/加载更多是否清提示」。
- **为何阻断**：seq 115 第三条断言「刷新后消失」无落点；施工方须自行发明清除时机，若漏写则提示常显，直接违反 §2 L35「不常显」。这属于「断言有、写点无」，与 r16 B-1 同类。
- **修法方向**：在 §4.1 L133 的「`frozenTotal` 与 `items` 同批更新」句后补一句明确清除规则——推荐「仅刷新成功提交时置 `false`（跳页/加载更多不清）」，并说明理由（跳页读的仍是同一冻结快照，`total` 未变，提示仍为真）；若选在 `applyView` 统一清，须同步改 §6 断言，不得两处不一致。

## §3 观察（4，均不阻断）

- **O-01（§4.1 L84 与 v17 B-1 未同步）**：`PageInput.vue` 职责行仍是「页码输入框：草稿态、↑↓/←→、Enter、Esc/失焦」，pending 展示只写在 §5.2 L204—207 与 §6 L359。契约足以施工，但派单要求的「§5.2／§4.1／§6 三处一致」差这一处；建议补「＋ 由 `seekRequest` 派生的 pending 文本（不新增状态）」。
- **O-02（seq 117 的「轻量提示」仍无落点）**：§6 L362 已补「有轻量提示」，但 §4.1 L84 与 §5.2 均未指定渲染位与文案，也未标 `[选择]`——与 v17 处理 seq 114 的方式不一致。建议按同一手法给 `PageInput` 一个由解析结果派生的提示位，并把文案标 `[选择]` 写明理由（原件只要求「轻量提示」）。
- **O-03（全屏监听生命周期未写）**：§4.1 L82 写了 `fullscreenchange`／`fullscreenerror` 反馈，未写 `beforeDestroy` 解绑。`TopBarActions` 随 `TopBar` 常驻，风险低；若后续把顶栏做成可卸载（如 `@B12` 视图），会留悬挂监听。
- **O-04（连续 `crawl-changed` 无合并）**：§5.2 L232 写「每次触发取一次」，爬取高峰会连发 GET；B-2 修复为同文档探针后无淘汰风险，但仍建议「在途时只记一个脏标记、完成后补比一次」，避免请求随事件数线性增长。此为建议，不构成对 seq 115 的追加义务。

## §4 五项逐条表态

1. **功能完整**：**不成立**。seq 114 的 pending 落点已补齐且可运行；seq 115 仍三处不成立——比对字段 `total` 不在载荷（B-1）、探针会淘汰本页 `viewId` 并破坏 seq 111/115（B-2）、「刷新后消失」无清除写点（B-3）。其余 seq 本轮无改动，r16 全量表的覆盖结论继续有效（其中 114 已由本轮闭合）。
2. **模块化**：**现状成立，修法需补登记**。本轮无新文件、无新 `store` 键、无新端点；`WaterfallPage` 经既有 `onCrawlChanged` 订阅，未跨层直连服务端实现；`updateHint`／`frozenTotal` 不出组件。但 B-1 的修法要动 `snapshot.js`／`view.js`，这两个文件不在 §4.1／§4.2 任一清单，须补归属与单测，否则「唯一归属」缺位。
3. **禁止补丁套补丁**：**成立（附风险）**。方案未给 seq 115 造第二实现；但按现文字施工，`total` 取不到时最省事的做法是用 `pageCount` 反算总量，那就是同一事实的第二处表示。B-1 的修法必须把 `total` 落成唯一来源，不允许客户端反算。
4. **禁止给不存在的东西加判定**：**不成立**。`frozenTotal` 判定的是载荷里不存在的字段（B-1）；探针把「首次加载建立文档」的 GET 当只读用（B-2）。两处都属对不存在的语义加判定。
5. **必须留下良好的修改空间**：**不成立**。`updateHint` 的清除时机未定（B-3），会让「刷新成功」与提示状态隐式耦合；补齐一句显式清除规则后，本轮新增的两个局部字段本身是合格的小改动（单组件、单写点）。
