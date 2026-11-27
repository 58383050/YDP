M3_PLAN_FIRST_REVIEW: FAIL/3

# B05 M3 施工方案 · 一审 r6（复审 v6）

审核对象：`artifacts/B05/m3-plan.md`（v6，345 行）
上一轮：`artifacts/B05/m3-plan-first-review-r5.md`（按用户裁定为残缺报告，不作有效结论；其中「E2 部分闭合」「模板条件与 §6 113 互斥」两条已被 v6 采纳）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文）
日期：2026-11-16　判据回原件与现存代码，不以方案自洽代替。

---

## §1 三件事逐项判定

### 1.1 `seekRequest` 增 `viewId`、版本换代与早退一律清请求

| 判定项 | 结论 | 依据 |
|---|---|---|
| 与 `pendingPage` 重放路径是否冲突 | **不冲突** | 重放发生在 `watch pendingPage` 归零之后，此时 `WaterfallPage.vue:178` 的 `if (this.pendingPage !== null) return;` 已放行；`latest-wins` 覆盖写入不会与守卫争用同一字段。 |
| 与 seq 115「旧快照跳页失效」是否一致 | **部分一致** | **已覆盖**：跳页**已发出**后发生刷新——`seekTo` 在 `WaterfallPage.vue:190` 的 `this.wf.version !== ownerVersion` 处早退，v6 §5.2 L187 明确「清 `seekRequest` 并提示」，与原件 seq 115「过期异步响应不覆盖新视图」一致。**未覆盖**：跳页**排队中**（`pendingPage !== null`，请求尚未发出）时发生刷新——`seekRequest.viewId` 记的是**浏览文档身份**，而刷新**不换文档**：`snapshot.js:42` `docId = existing ? existing.viewId : …`、`:46` `version = (existing?.version ?? 0) + 1`、`routes.js:80` 刷新沿用 `body.viewId`。因此 `seekRequest.viewId === this.wf.viewId`，L184 的身份校验放行；`watch pendingPage` 归零后按 L186 重放，`seekTo` 以**新版本**重新取 `ownerVersion`，不再早退，旧意图在新快照上执行。原件 seq 115 明文：「等待中的旧快照跳页必须失效或被取消」。 |
| 提示语义 | 一致 | 「视图已更新，本次跳转已取消」对已发出与排队两条路径都成立；不新增阻塞弹窗，符合 seq 115「非阻塞提示」。 |
| 修法 | 需补 | `seekRequest` 身份须含**版本**而非仅文档：`{target, seq, viewId, version}`，watch 与重放前同时校 `viewId` 与 `version`；或在刷新成功换代处（`applyView` 写入新 `version` 的同一处）统一清 `seekRequest`。二者择一，不得只校 `viewId`。 |

### 1.2 模板 `:22` 改 `pageCount === null || page < pageCount`、`:27` 去 `pageCountKnown`

| 判定项 | 结论 | 依据 |
|---|---|---|
| 与 seq 112（逻辑页语义） | **一致** | 40 张/页由服务端 `paging.PAGE_SIZE` 与 `snapshot.head()` 决定，模板条件不参与分页计算；`page < pageCount` 只在已知末页时收口，不改变「被筛除项不占页号」。 |
| 与 seq 113（末页不足照常显示） | **一致** | 末页 `page === pageCount` 时 `:22` 为假、`:27` 由 `items.length` 判定，末页不足 40 照常渲染；无容量设置入口。 |
| 实际行为变化 | **无变化（在现协议下）** | `pageCountKnown` 恒为 `true`（见 1.3），故 `:22` 的 `pageCount === null ||` 与 `:27` 去 `pageCountKnown` 均与旧条件等价；`WaterfallPage.vue:7—9` 的 `state === 'loading'` 守卫已排除首屏闪烁。 |
| 内部一致性 | **不一致（见 §2 B2）** | 若 `pageCount === null` 成立，`:22` 恒真 → 「加载更多」按钮渲染且 `:27` 的 `v-else-if` 永不命中；此时空结果会显示「加载更多」而非无结果态，与 §6 114「空结果显示无结果态」互斥。该冲突只在 `null` 分支内成立，而该分支不可达。 |

### 1.3 `pageCountKnown=false` 是否可达（独立复核）

**结论：不可达。** 证据链如下（命令均可复跑）：

1. 生产写入点唯一：`grep -rn "pageCountKnown" src/ tests/` 共 8 处——`src/server/waterfall/snapshot.js:28`（透传）、`:51`（**唯一赋值，恒 `true`**）；`src/web/waterfall/WaterfallPage.vue:22/27/70/155/177`（客户端读取与组件初值）；`tests/integration/waterfall/routes.test.js:81`（只断言键存在）。**没有任何一处写 `false`**。
2. 快照创建点唯一：`snapshot.js:38—58` 的 `freeze()` 是唯一 `snapshot` 对象构造处，`:51` 硬编码 `pageCountKnown: true`；`head()`（`:22—31`）只做字段搬运，`:28` 透传的就是这个恒真值。
3. 调用链唯一：`routes.js` 三个端点（`/api/waterfall`、`/api/waterfall/page`、`/api/waterfall/refresh`）全部经 `view.buildView`／`view.seekPage`；`view.js:51` 是 `store.freeze` 的唯一调用点，`view.js` 自身不构造分页字段（`grep -n "pageCount" src/server/waterfall/view.js` 无命中）。
4. 刷新不产生未知：`snapshot.js:46` `version = (existing?.version ?? 0) + 1`，`total`／`pageCount` 均由 `sortedCards.length` 现算（`:48—50`），不存在「总数未知」分支。

**对 v6 修订史的影响**：v6 称「`pageCountKnown=false` 可由 `snapshot.js:28` 透传到达（O-03 不成立）」——该结论为**误判**。`snapshot.js:28` 透传的是 `snapshot.pageCountKnown`，而该字段唯一赋值点 `:51` 恒为 `true`；透传路径不产生 `false`，只搬运 `true`。

**由此判定的死分支（最高要求 4）**：`store.waterfallUi.pageCount: number|null` 的 `null` 分支、`applyView` 的 `pageCountKnown===false → null` 映射（§4.2 L122）、模板 `:22` 的 `pageCount === null ||` 子句、`resolveTarget` 的 `unknown` 分支（§5.2）、§5.2 不变量「`pageCount===null` 时不把数字改成估算值」、§6 113 的「`pageCount===null` 时加载更多入口仍按…判断」——六处全部落在不可达分支上，须删除或改为由真实载荷可触发的条件。

### 1.4 全案可交施工性

| 检查项 | 结论 | 依据 |
|---|---|---|
| 41 条断言齐全 | **是** | `sed -n '262,308p' … \| grep -c '^| [0-9]'` = **41**；§1 分组 14＋16＋5＋2＋1＋3 = 41，两组一致，无漏条（85、106—118、128、130、456—464、521、991—1003、1012、1014）。 |
| 13 个新建文件有消费方 | **是（1 处标注不准）** | `TopBar.vue`←`App.vue`；`TopBarActions`／`TopBarInfo`／`PageInput`←`TopBar`；`topbar-model`／`page-input-model`←组件与单测；`theme-state`←`theme.js`/`TopBar`/`SourceButtons`；`hotkeys`←侧栏/`PageInput`/`SettingsDialog`；`exit-flow`←`TopBar`；`http/routes.js`←`main.js`；`ExitConfirmDialog`／`SettingsDialog`←`TopBar`。唯 `lifecycle/routes.js` 的「消费方」写作 `exit-flow.js`——实际 import 方是 `http/routes.js`，`exit-flow` 只是 HTTP 调用方（观察 O-04）。 |
| 7 个增量文件有消费方 | **是** | `main.js`（进程入口）、`App.vue`（宿主）、`store.js`（全消费方）、`theme.js`（启动读主题）、`tokens.json`（主题/顶栏取值）、`WaterfallPage.vue`（本页）、`SourceButtons.vue`（侧栏），均有既有调用点。 |
| `depends` 覆盖未交付段 | **是** | 4 行：456/458（下载目标面）→`@B06`；109（下载任务检查点）→`@B06`；85（预览键激活）→`@B05/M4`；461/463（开主页）→`@B12`。M3 范围内其余 seq（106、107、108、110—118、128、130、521、457/459/460/462/464）均为本批交付，无遗漏。 |

---

## §2 阻断（3）

### B1｜排队中的跳页跨刷新重放，违反 seq 115「等待中的旧快照跳页必须失效或被取消」

**方案原文位置**：§5.2 L165（`seekRequest: {target, seq, viewId}`）、L183—186（身份校验＝只比 `viewId`；`pendingPage !== null` 时排队、归零重放）。

**原件义务原文（seq 115 / G-CAND-122）**：「用户明确刷新后建立的新快照作为新的G121目标所属版本；等待中的旧快照跳页必须失效或被取消，避免过期异步响应覆盖新视图。」

**现存代码事实**：`src/server/waterfall/snapshot.js:42` 刷新复用 `existing.viewId`（`docId = existing ? existing.viewId : …`）、`:46` 只递增 `version`；`src/server/waterfall/routes.js:80` 刷新把客户端 `viewId` 原样传回。即**刷新前后 `viewId` 不变、`version` 变**。

**后果**：`loadMore` 在途时用户提交跳页 → `seekRequest={target, seq, viewId}` 排队；此时用户点刷新 → 新版本建立，但 `viewId` 未变 → `watch pendingPage` 归零后的身份校验（只比 `viewId`）放行 → 重放 `seekTo` → `seekTo` 以新版本取 `ownerVersion`、不再早退 → 旧意图在新快照上执行。原件明文要求该请求「失效或被取消」，v6 的 L187 只覆盖了「已发出后早退」一条路径，排队路径漏掉。

**判据**：最高要求 1（seq 115 的义务段在该路径下不成立，且无断言覆盖）＋最高要求 5（`seekRequest` 的「视图身份」只含文档、不含版本，与 §5.2 L192「旧快照在途跳页失效」两处表示不一致）。

**修法要求**：`seekRequest` 记 `{target, seq, viewId, version}`，watch 与重放前同时校验两字段；或在 `applyView` 写入新 `version` 的同一处统一清 `seekRequest`（单点清理，不新增第二个清理位置）。§6 115 行须补一条断言：「排队中刷新 → 跳页取消并提示，不在新视图上执行」。

### B2｜`pageCountKnown=false` 不可达，`null` 分支整体为死分支；§6 113 断言不可运行

**方案原文位置**：§4.2 L122（`applyView` 映射 `pageCountKnown===false → null`；模板 `:22` 加 `pageCount === null ||`）；§5.2 L164（`pageCount: number|null`）、L169、L174（`resolveTarget` 的 `unknown`）、L194（`pageCount===null` 不变量）；§6 L271（113 断言）。

**现存代码事实**：见 §1.3 的四步证据链——生产侧唯一赋值 `snapshot.js:51` 恒 `true`，`head()` 只透传，`view.js:51` 是唯一 `freeze` 调用点，`routes.js` 三端点全部经 `view`。`grep -rn "pageCountKnown" src/ tests/` 无任何 `false` 写入，测试只断言键存在。

**后果**：六处 `null` 分支（§1.3 末段列举）永不执行；§6 113 的「`pageCount===null` 时加载更多入口仍按 seq 112 的合法已加载判断」在本仓无载荷可触发，属不可运行的断言。另在 `null` 模型内部，`:22` 的 `pageCount === null ||` 恒真会让「加载更多」抢占 `:27` 的空态，与 §6 114「空结果显示无结果态」互斥。

**判据**：最高要求 4（不写不可达分支、不为「以后可能」写回退）＋最高要求 1（断言不可运行即无证据）。用户本轮已定：不可达即判阻断。

**修法要求**：二选一并删净另一侧——① **按现协议收敛**：`pageCount: number`（非空），删 `applyView` 映射、模板 `pageCount === null ||` 子句、`resolveTarget` 的 `unknown` 分支、§5.2 两条 `null` 不变量、§6 113 的 `null` 断言；② **若确要保留未知态**，须先由服务端产出 `pageCountKnown:false`（M1 改动，不属 M3），并补一条能产出该载荷的用例；M3 不得先写消费端死分支等它。同时修正 v6 修订史中「可由 `snapshot.js:28` 透传到达」的误判。

### B3｜§2 状态归属表写「`PageInput` 只读」，与 §5.2「`PageInput` 只写 `seekRequest`」矛盾

**方案原文位置**：§2 L34——「当前页 / 页数 / 跳页意图 ｜ `store.js` 的既有 `waterfallUi` 段 ｜ **`TopBarInfo`/`PageInput` 只读；写入方唯一**」；§5.2 L183——「**`PageInput` 只写 `seekRequest = {target, seq:++n, viewId: …}`**」。

**后果**：§2 被本方案自己声明为「最高要求 5 的机检口径」，施工方按 §2 实现会禁止 `PageInput` 写入 `seekRequest`，跳页通道即不存在；按 §5.2 实现又与 §2 冲突。「写入方唯一」在 `seekRequest` 上也不成立——`PageInput` 写、`WaterfallPage` 清，是两个写入点（分属不同键，但同一行事实）。§2 L41 的补充段也未写 `seekRequest` 的写入方。

**判据**：最高要求 5（同一事实在两处不同表示）＋最高要求 1（按 §2 实现则 seq 111 的跳页无法落地）。

**修法要求**：§2 该行改为按字段分列——`page`/`pageCount` 由 `WaterfallPage` 经 `setWaterfallView` 单写；`seekRequest` 由 `PageInput` 写、`WaterfallPage` 清；`TopBarInfo` 只读。与 §4.2 L119／L122、§5.2 L183 三处措辞对齐。

---

## §3 观察

| 编号 | 观察 | 建议 |
|---|---|---|
| O-01 | `canCommit(kind, seekRequest)`（§5.2 L177）只给签名不给规则。若实现为「`seekRequest !== null` 即拒绝」，则 L189 的 `latest-wins`（再次提交覆盖并 `seq+1`）不可达，两句互斥。 | 写明 `canCommit` 只判草稿合法性（`kind`），在途/排队由 `seekRequest` 自身覆盖语义承担；或删去该形参。 |
| O-02 | §4.1 L84 写「导出 `createRoutes(deps)`」，与注 A L90 的 `createRoutes(services, hooks)` 不一致（同一文件两处签名）。 | 改为 `createRoutes(services, hooks)`。 |
| O-03 | §3 行 7 写「签名见 §4.1 注 B」，但注 B 现在给的是 `createRoutes(services, { getServer })` 调用，`createLifecycleRoutes` 自身的形参已无处可查。 | 注 B 补一行 `createLifecycleRoutes({ getServer }) -> Route[]`。 |
| O-04 | §4.1 表把 `lifecycle/routes.js` 的消费方写成 `exit-flow.js`；实际 import 方是 `http/routes.js`，`exit-flow` 只是 HTTP 调用方。 | 消费方改 `http/routes.js`，另注「HTTP 调用方 `exit-flow.js`」。 |
| O-05 | §5.4 伪代码第 1 步「保存合法抓取/下载任务检查点」与正文「不另造 `checkpoint` 格式」之间无衔接句，施工方可能新造格式（触最高要求 3）。 | 第 1 步加括注「＝既有 `queue.recover()` 载体与 `ui_pref` 写入点，不新建格式」。 |
| O-06 | `store.waterfallUi.pageCount` 的初值未写（组件现值 `WaterfallPage.vue:68` 为 `0`）。B2 收敛为非空后，须写明初值 `0`，否则首屏 `page < pageCount` 判定依赖 `undefined`。 | 随 B2 一并写死初值。 |
| O-07 | 正向：E1 的 18 字段与 `main.js:279—320` 逐一对应、`isManaged`/`createConnectionState` 自导入已写；E4 的 §6 L267、§5.4 L226、§7.1 L316 三处对齐；41 行齐全；`depends` 4 行覆盖全部未交付段。 | 保持。 |

---

## §4 五项逐条表态

1. **功能完整——不成立。** B1 使 seq 115 的「等待中旧快照跳页失效」在排队路径上不成立且无断言；B2 使 §6 113 的 `null` 断言无载荷可运行（断言不可运行＝无证据）。其余 39 条断言与原件义务对得上，41 行无漏条。
2. **模块化——本条无阻断。** `main.js` 19923 B、距 20 KB 仅 77 B，下沉段实测 2371 B，净减约 1.8—1.9 KB；13 新建 + 7 增量均有消费方，`http/routes.js` 是装配唯一处、`main.js` 仍是唯一组合根，未引入第二组合根或超限文件。
3. **禁止补丁套补丁——未发现。** v6 两处改动均为在同一契约上的收敛（`seekRequest` 加身份字段、模板条件替换），未新增覆写层、旁路或兼容垫片；`getExecutors` 已删、`pageCountKnown` 局部字段已删，方向是减法。
4. **禁止给不存在的东西加判定——违反。** B2：`pageCountKnown=false` 在本仓不可达（`snapshot.js:51` 恒 `true`），却写了六处 `null` 分支与一条不可运行断言，属「为不存在的状态加判定」。`getExecutors` 的删除与 `preview` 不开 `resolveKey` 分支两处方向正确。
5. **必须留下良好的修改空间——不成立。** B3：§2 状态归属表与 §5.2 对 `PageInput` 的写权限描述相反，同一事实两处表示；B1：`seekRequest` 的「视图身份」只含文档不含版本，与 §5.2 L192 的失效口径不一致，同一失效条件两处不同判据。

**结论**：`FAIL/3`——B1（排队跳页跨刷新重放）、B2（`pageCountKnown=false` 不可达、六处死分支与不可运行断言）、B3（§2 与 §5.2 写权限矛盾）。三项修完并各自补上对应断言后可进 r7；本轮不构成放行，不写「可交施工」。

**审核边界**：只读文档审核，未修改 `src/`、`tests/`、`ledger/` 与方案文件，未提交，未使用 `--no-verify`，未运行 gate（文档轮不要求）；未引用旧工程、旧补丁链或 tag `pre-redo-2026-11-03`；判定均回原件义务与现存代码（`snapshot.js:28/42/46/51`、`routes.js:76—83`、`view.js:51`、`WaterfallPage.vue:7—9/22/27/68/70/155/178/190`、`store.js:259—264`），未以方案自洽代替核对。
