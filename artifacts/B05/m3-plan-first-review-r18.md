M3_PLAN_FIRST_REVIEW: FAIL/2 · INCREMENTAL（v17 → v18）

# M3 施工方案 · 一审 r18（增量：v17 → v18）

- 对象：`artifacts/B05/m3-plan.md`，439 行 / 63774 B / SHA-256 前 16 位 `5fc02db4ee2e8f98`，标题「# B05 M3 施工方案（薄规格）v18」——与派单一致。
- 判据：项目最高要求五项（`AGENTS.md`「最高要求」原文）。
- 对照：r17 报告（`FAIL/3`）＋ 现仓库代码（`src/server/waterfall/{snapshot,view,routes}.js`、`src/web/waterfall/WaterfallPage.vue`）＋ 既有测试（`tests/integration/waterfall/routes.test.js`）。
- 只读声明：本轮未修改 `src/`、`tests/`、`ledger/` 与方案文件；复核方案 SHA 前后一致。

## §1 逐项判定

### 1.1 r17 B-1（`total` 出料）——形式改净，事实不成立

形式项逐条核对：

- **§4.2 登记**：新增 `src/server/waterfall/snapshot.js` 行（L133），体积基数「5269 → ≈5300 B」与实读 `wc -c` 5269 B 一致，增量约 31 B 与「加一行 `total: snapshot.total,`」相符。§4.2 标题同步为「增量（15 个）」，表内 15 行（`main.js`…`LogsModal.vue`），§4.1 仍 15 个新建。→ 成立。
- **唯一来源**：`head()`（`snapshot.js:20—32`）是三个出口（`freeze` 首屏、`seek` 跳页、`refresh` 重建）唯一的载荷装配点（`snapshot.js:57`、`:75`、`view.js:51`）；`total` 加在此处即单一来源。全文无「用 `pageCount × 40` 反算」的残留（grep `反算`／`pageCount × 40` 无命中）。→ 成立。
- **§3 行 5 与 §5.2 同口径**：§3 L62 写「`snapshot.js` 的 `head()` 出料 `total`（提示比对唯一来源，v18 B-1）」；§5.2 L233 写「拿 `total`（由 `head()` 出料，见 §4.2 `snapshot.js`）」。→ 成立。
- **零读者**：消费方 `frozenTotal` 在 §4.1 L134、§5.2 L233／L234、§6 L362 均有写读点（init 初始化、刷新更新、探针比对）。→ 成立。
- **事实不成立（阻断 B-1）**：`total` 是**冻结快照**的字段——`snapshot.total = sortedCards.length` 只在 `freeze()` 时写一次（`snapshot.js:48`），`seek()` 返回的是同一 `documents.get(viewId)` 的 `head()`（`snapshot.js:65—76`），`view.js:56—58` 原样透传。同一 `viewId`／`version` 下 `total` 恒定；而 `frozenTotal` 又在 `init`／刷新成功时取同一值（§4.1 L134）。方案自己在 §5.2 L234 写明「跳页与加载更多不清——它们读的是同一冻结快照、`total` 未变」，探针正是同一冻结快照的 seek，于是 `total !== frozenTotal` **恒为假**，「有内容更新」永不出现。
- **两条单测的证明力**：「空集合 0 vs 1—40」「41 vs 79」只能证明 `pageCount` 有损、不能代替 `total`（算术命题成立），不能证明该 `total` 能观测到新发布（见观察 O-01）。

### 1.2 r17 B-2（探针端点）——按要求改净，但改法与 B-1 的目的互斥

- 端点已改：§5.2 L233、§4.1 L134、§6 L362 均为 `GET /api/waterfall/page?viewId=<当前>&version=<当前>&page=1`；全文无 `GET /api/waterfall?page=1` 残留（grep `api/waterfall?page` 无命中）。→ 成立。
- 「同一文档、不新建、不淘汰配额」属实：`seek()` 只读 `documents.get(viewId)`，不调 `freeze`（`snapshot.js:65—69`），不触碰 `MAX_DOCUMENTS`（`:58`）。→ 成立。
- 「409＝视图已换代，不置提示」与路由一致：`routes.js:65` 对 `!result.ok` 回 409，`seek` 仅在文档缺失或版本不符时返回 `stale_view`（`snapshot.js:67—69`）。→ 成立。
- 该端点确实含 `total`：`seek` 返回 `{ ok: true, ...head(...) }`（`snapshot.js:75`），`head()` 增字段后即出料。→ 成立。
- **但与 B-1 互斥（阻断 B-1）**：正因为「同一文档」，返回的 `total` 就是冻结值；B-2 的修法（不新建文档）恰好取消了唯一能读到新总量的路径。r17 的 B-1 与 B-2 在 v18 里互相抵消：一个要求可比的实时总量，另一个要求不许新建快照。

### 1.3 r17 B-3（清除写点）——闭合

- §5.2 L234：只在**主动刷新成功提交**时置 `false`（`init` 首屏初值 `false` 并写 `frozenTotal`）；跳页与加载更多不清，理由为「同一冻结快照、`total` 未变」；并明写禁止在 `applyView` 统一清。§4.1 L134 同口径。→ 成立。
- §6 L362 断言：「跳页/加载更多后提示仍在，主动刷新成功后消失」，与 L234 一致；三向（变化出现／未变不出现／刷新后消失）齐。→ 成立。
- `frozenTotal` 更新点收敛为 `init`＋刷新成功（L134），与 v17 的「init／跳页／刷新」相比去掉了跳页（同一快照、值不变，去掉正确）；客户端只有这一份总量，`pageCount` 是服务端派生显示值，不构成第二份表示。→ 成立。

### 1.4 本轮引入的新问题

- **既有载荷键集断言未登记（阻断 B-2）**：`tests/integration/waterfall/routes.test.js:79—82` 用 `Object.keys(head.json).sort()` 精确比对 GET `/api/waterfall` 的键集，现为 `['anchor','items','page','pageCount','pageCountConfirmed','pageCountKnown','pageSize','totalKnown','version','viewId']`。`head()` 增 `total` 后该断言必失败；方案全文无 `routes.test.js`／键集更新的任何交代（grep 无命中）。

### 1.5 增量完备性（v17 → v18）

- 修订史 L7 声明的三处改动均在位：B-1（`head()` 增 `total`＋§4.2 归属＋§3 行 5）、B-2（探针改 `/api/waterfall/page`＋409 语义）、B-3（清除规则＋§6 断言）。
- 未发现声明之外的功能面新增：无新文件、无新 `store` 键、无新事件名。
- 增量资格成立；但 B-1 的「事实」与 B-2 的连带测试影响不成立（见 §2）。

### 1.6 新面与零读者

- `snapshot.js` 是既有文件新增一行增量，不是新文件；`total` 的唯一消费方是 `WaterfallPage.frozenTotal`，不构成零读者字段。
- 但该字段目前服务于一个**恒假比较**（B-1）；若按修法改用实时总量端点而不再需要 `head().total`，则 §4.2 L133 这一行须一并删除，不能留下无人读的载荷字段（最高要求第 4 项）。

## §2 阻断（2）

### B-1（seq 115）探针读的是冻结快照的 `total`，同一文档内恒定，提示永不出现

- **位置**：§5.2 L233（探针端点与比对）、§5.2 L234（清除规则与理由）、§4.1 L134、§4.2 L133、§6 L362。
- **事实**：`snapshot.total` 只在 `freeze()` 写一次（`snapshot.js:48`），此后 `seek()` 只从 `documents.get(viewId)` 取同一快照并 `head()`（`snapshot.js:65—76`），`view.js:56—58` 原样透传；`head()` 新增的 `total` 即 `snapshot.total`。同一 `viewId`／`version` 下它不随新发布变化；唯一改它的 `refresh` 同时把 `frozenTotal` 更新并清提示（L234）。方案自己在 L234 写「跳页与加载更多不清——它们读的是同一冻结快照、`total` 未变」，而探针就是同一快照的 seek——`total !== frozenTotal` 恒为假。
- **为何阻断**：seq 115 第一条断言「真实变化（`total` 不等）时提示出现」不可满足；`updateHint = true` 成为不可达分支（最高要求第 4 项）；第三条「刷新后消失」虽可满足但无意义（从未出现）。r17 的 B-1 与 B-2 在 v18 互相抵消：一个要可比的实时总量，另一个禁止新建快照。
- **修法方向**：新增**只读的实时总量**读取面，不建文档、不改任何快照：在 `view.js` 加 `count({ strict })`＝`sortedCards(currentBlacklist()).length`（与 `buildView:48—51` 同一取数口径、同 `strict`），由既有 `routes.js` 暴露 `GET /api/waterfall/count?strict=…`，登记到 §4.2（`view.js` 增量）与 §4.1（`routes.js` 是新建文件，加一条路由）并写明唯一消费方＝`WaterfallPage` 的探针。随后二选一并写死：
  - **A**：保留 `head().total` 供 `frozenTotal` 在 `init`／刷新时初始化（此时与实时值同刻相等），探针改走 `count`；`routes.test.js` 键集随之更新（见 B-2）。
  - **B**：删掉 `head().total`（§4.2 L133 整行移除），`frozenTotal` 也由 `count` 初始化；B-2 的键集问题自动消失。
  不得改用「每次 `GET /api/waterfall` 新建文档拿新 total」——那会回到 r17 B-2 的淘汰问题，属旁路。

### B-2（gate）`head()` 增 `total` 会打破既有载荷键集断言，方案未登记

- **位置**：§4.2 L133（`snapshot.js` 增 `total`）与 `tests/integration/waterfall/routes.test.js:79—82`。
- **事实**：该用例用 `Object.keys(head.json).sort()` 精确比对 GET `/api/waterfall` 的键集，现为 `['anchor','items','page','pageCount','pageCountConfirmed','pageCountKnown','pageSize','totalKnown','version','viewId']`；`head()` 增 `total` 后数组多一项，`assert.deepEqual` 必失败。方案全文未提 `routes.test.js`、未提键集更新（grep 无命中），也未在 §4.2 之外的验证清单里登记。
- **为何阻断**：施工按方案落地即 `node --test` 1 fail，第一段收口条件「gate 全绿」不成立；若施工方自行改测试，属未计划的验证面变更。
- **修法方向**：若采用 B-1 的 A 案，在该断言加 `total` 并在其后加 `assert.equal(head.json.total, 45)`（45 张种子数据的已知总量），同时保留 `pageCount === 2` 的既有断言；若采用 B 案（不动 `head`），在 §4.2 明写「不改 `head()`、不改该键集断言」，本条即关闭。

## §3 观察（3，均不阻断）

- **O-01（两条单测的证明边界）**：两条用例证明的是「`pageCount` 不能代替 `total`」，不能证明「`total` 能观测到新发布」。建议再加一条守卫：同一 `viewId`／`version` 连续两次 `seek`，`total` 相同——它正好把 B-1 的缺陷钉成测试，也能防止后续修法回退到冻结值。
- **O-02（行号精度，v17 遗留）**：§4.2 L133 写 `snapshot.js:20—31`，实际 `head()` 为 `20—32`；§5.2 L233 写 `store.js:190—199`，实际 `onCrawlChanged` 为 `198—201`（含注释从 190 起算）。不影响施工，建议顺手校正。
- **O-03（§2 L35 未区分实时/冻结）**：状态表只写「比对 `total` 后置位」，未说这个 `total` 是实时还是冻结；与 L233／L234 合读才暴露矛盾。建议在状态表直接写「实时总量」或删掉该行的触发描述，只留「由 `crawlRevision` 触发」。

## §4 五项逐条表态

1. **功能完整**：**不成立**。seq 115 的提示机制读到的是冻结总量，`total !== frozenTotal` 恒假，第一条断言不可满足（B-1）；`head()` 增字段会打破既有键集断言，方案未登记（B-2）。B-3 已闭合，其余 seq 本轮无改动。
2. **模块化**：**成立**。`snapshot.js` 作为既有文件登记进 §4.2，体积基数与实读一致；无新文件、无新 `store` 键、无新事件名；`frozenTotal` 不出组件。若按修法新增 `count`，须把 `view.js`（增量）与 `routes.js`（新建，加一条路由）一并登记，仍保持单向依赖。
3. **禁止补丁套补丁**：**成立**。方案没有为 seq 115 造第二实现；但修法不得用「每次新建文档拿新 total」绕开 B-2 的淘汰问题，那是把 r17 的缺陷挪个位置——修法里须写死禁止。
4. **禁止给不存在的东西加判定**：**不成立**。`total !== frozenTotal` 在同一快照内恒假，`updateHint = true` 是不可达分支；`frozenTotal` 与探针同源，比较不携带任何信息。
5. **必须留下良好的修改空间**：**成立**。清除规则单一（只在刷新成功置 `false`）、`frozenTotal` 单字段、五处引用同口径；改探针时需同步 §2／§3／§4.1／§4.2／§5.2／§6，但都是同一规则的引用，不是多处实现。
