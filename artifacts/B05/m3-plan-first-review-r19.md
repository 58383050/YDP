M3_PLAN_FIRST_REVIEW: FAIL/1 · INCREMENTAL（v18 → v19）

# M3 施工方案 · 一审 r19（增量：v18 → v19）

- 对象：`artifacts/B05/m3-plan.md`，441 行 / 65473 B / SHA-256 前 16 位 `7c145e5828af11e0`，标题「# B05 M3 施工方案（薄规格）v19」——与派单一致。
- 判据：项目最高要求五项（`AGENTS.md`「最高要求」原文）。
- 对照：r18 报告（`FAIL/2`）＋ 现仓库代码（`src/server/waterfall/{view,repository,routes,snapshot}.js`、`src/web/waterfall/WaterfallPage.vue`）＋ 既有测试（`tests/integration/waterfall/routes.test.js`）。
- 只读声明：本轮未修改 `src/`、`tests/`、`ledger/` 与方案文件；复核方案 SHA 前后一致。

## §1 逐项判定

### 1.1 r17 B-1（实时总量探针）——探针改对了，基线取法留下竞态

逐项核对：

- **取数口径与 `buildView` 一致**：`buildView` 是 `sortedCards(currentBlacklist())` 后 `freeze`（`view.js:48—53`）；`sortedCards` 每次调 `repository.listCards()`（`view.js:21`），后者逐轮读 `gates.releaseSet`、勾选与本地文件（`repository.js:88—98`），是**实时**读面。`count({strict})` 取同一表达式，故新发布会使 `count()` 增长。→ 成立。
- **不建文档、不写快照、不淘汰**：`count` 不调 `freeze`（对照 `view.js:51`），`routes.js` 第 5 条直接回 `{ total }`，不产生 `viewId`；`MAX_DOCUMENTS`（`snapshot.js:58`）不受影响。→ 成立。
- **无旁路**：全文无 `GET /api/waterfall?page=…` 的新建文档探针（仅修订史 L7 的 v18 历史记述，按派单不算现行正文）。→ 成立。
- **五处同口径**：§2 L35（「比对**实时总量**与冻结时写入的 `frozenTotal`」）、§3 L62（`count({strict})`＋`GET /api/waterfall/count`）、§4.2 L133—L135、§5.2 L234—L235、§6 L364（「探针走 `GET /api/waterfall/count?strict=<当前>`…同一冻结期内连续两次探针 `total` 相同」）。→ 成立。
- **无零读者**：`count` 的唯一消费方是 `/api/waterfall/count`（§4.2 L133），端点的唯一消费方是 `WaterfallPage` 的探针与基线（§4.2 L135）；无第二处总量表示。→ 成立。
- **基线取法（阻断 B-1）**：§4.2 L135、§5.2 L235 写「`frozenTotal` 在 `init` 首屏与主动刷新成功时**由同一次 `count()` 写入（与冻结快照同刻相等）**」。但冻结发生在 `GET /api/waterfall`（`WaterfallPage.vue:112` → `applyView` `:117`）与 `POST /api/waterfall/refresh`（`:223—240`），`count()` 是**另一次** HTTP 请求——两次读面之间隔着一次 DB 读取与网络往返，「同刻相等」不成立：`count` 早于冻结 → 基线偏小，冻结前已发布的作品已在页面里，探针却报「有更新」（假提示）；`count` 晚于冻结 → 基线偏大，冻结后新发布的作品被算进基线（该作品不提示）；`Promise.all` 并发时两种结果都可能。

### 1.2 r17 B-2（B 案落实）——闭合

- §4.2 已无 `snapshot.js` 行（表内 16 行：`main.js`…`LogsModal.vue`，标题「增量（16 个）」同步），`head()` 不动、`routes.test.js:79—82` 键集断言不受影响。→ 成立。
- §4.2 L134 明写「**不改 `snapshot.js` 的 `head()`、不改 `routes.test.js:79—82` 的键集断言**（r18 B-2 选 B 案）」。→ 成立。
- `updateHint` 机制不再有恒假比较：探针读实时 `count`，与基线不等即可达（B-1 只影响基线准不准，不影响分支可达性）。→ 成立。

### 1.3 旁路与第二表示

- 无「每次新建文档拿新 total」的旁路；无第二推送通道；`count` 是既有读链上的只读派生，不新增快照。
- `frozenTotal`（基线）与 `count()`（实时）是**两个时点的同一事实**，不是两处独立实现；`pageCount` 仍是服务端派生显示值。→ 不构成第二份总量表示。但基线的时点必须由冻结响应本身给出，见 B-1。

### 1.4 增量完备性（v18 → v19）

- 修订史 L7 声明的改动均在位：弃用冻结 `total`、`view.js` 增 `count`、`routes.js` 增第 5 条、§4.2 删 `snapshot.js` 行、`store.js` 行号校正 `198—201`、§2 L35 写明实时总量、§6 补「同一冻结期内两次探针相同」。
- 未发现声明之外的功能面新增：无新文件、无新 `store` 键、无新事件名。增量资格成立。

### 1.5 新问题

- `count({ strict })` 的 `strict` 不参与取数：`buildView` 同样只在 `freeze` 时把 `strict` 记为 filter（`view.js:51`），成员集合由 `sortedCards(currentBlacklist())` 决定（`view.js:49`）。端点 `?strict=` 因此是空参数（观察 O-01），不影响结果。
- §4.2 L134 的用例「与 `buildView` 同 filter/strict 时 `count === 冻结 total`」在静态夹具下必过，但**测不出** B-1 的竞态（两次调用之间无新发布）。见观察 O-02。

## §2 阻断（1）

### B-1（seq 115）`frozenTotal` 与冻结快照「同刻相等」不可保证，基线会吞掉或误报一次发布

- **位置**：§4.2 L135、§5.2 L235（基线来源），连带 §2 L35、§6 L364 的「真实变化」判据。
- **事实**：冻结快照由 `GET /api/waterfall`（`WaterfallPage.vue:112—117`）或 `POST /api/waterfall/refresh`（`:223—240`）建立，快照总量在 `freeze()` 内取 `sortedCards(...).length`（`snapshot.js:48`）；`frozenTotal` 却由**另一次** `GET /api/waterfall/count` 写入（§4.2 L135）。两次调用之间若有一次发布：`count` 先到 → 基线不含该作品、页面含 → 探针立即 `count > frozenTotal`，**假提示**（违反 seq 115「没有真实变化不制造提示」）；`count` 后到 → 基线含、页面不含 → 该作品**永不提示**直到下一次发布（违反「真实变化时提示出现」）。方案写「同刻相等」，事实上两次请求不可能同刻。
- **为何阻断**：seq 115 两条主断言都建立在这个基线上；竞态窗口虽短，但在「加载/刷新正赶上抓取发布」时是确定性可复现的（刷新恰是发布高峰）。这不是未写的细节，而是方案自己声明的不变量不成立。
- **修法方向**：基线必须取自**冻结响应本身**，与探针分离。二选一：
  - **A（推荐）**：恢复 `head().total` 作为基线（`snapshot.js:20—32` 加一行，`seek`/`refresh`/首屏三出口同源），探针继续用 `count`；同时按 r18 A 案更新 `tests/integration/waterfall/routes.test.js:79—82` 键集并加 `total` 断言。这样基线与快照严格同刻，B-2 的键集更新只有一行。
  - **B**：`count` 增可选 `viewId`——带 `viewId` 时回该文档快照的 `total`（基线），不带时回实时总量（探针）。不动 `head()`、不动键集断言，但须把「一个端点两种语义」写成契约并说明两值不同源（快照 vs 实时），否则读代码的人会误以为同源。
  不得靠「先 count 再 freeze」或「先 freeze 再 count」的顺序约定蒙混——两个方向各错一半。

## §3 观察（2，均不阻断）

- **O-01（`strict` 是空参数）**：`count({ strict })` 与 `buildView` 的成员集合都不看 `strict`（`view.js:49`；`strict` 只在 `freeze` 记 filter，`view.js:51`），端点 `?strict=` 传了也没用。建议从 `count` 签名与 query 中删掉（调用方也不再拼），或写明「仅为与视图请求同形，不影响结果」——前者更符合第 4 项。
- **O-02（用例读不到被比对象）**：§4.2 L134 的「`count === 冻结 total`」在 B 案下读不到「冻结 total」——`head()` 不出料、`snapshot.total` 也不对外，能比的只有两次 `count()`，属空测；静态夹具下更恒过。建议改为受控用例：冻结后插入一条已发布记录再调 `count`，断言 `count > frozenTotal`（证明探针实时）；基线是否同刻由 A/B 案的结构保证，不靠这条测。

## §4 五项逐条表态

1. **功能完整**：**不成立**。探针已改为实时 `count`，但 `frozenTotal` 由另一次请求写入，「同刻相等」不成立，seq 115 的「变化时出现／未变时不出现」在发布与加载/刷新交叠时会各错一半（B-1）。B-2 已闭合，其余 seq 本轮无改动。
2. **模块化**：**成立**。`count` 是 `view.js` 内的只读派生，走既有 `repository.listCards` 链，不新增快照/文档/事件；`routes.js` 只加一条只读路由，单向依赖不变；§4.2 登记了 `view.js` 与 `routes.js` 的体积基数（3872→≈4050、5040→≈5300，实读一致）。
3. **禁止补丁套补丁**：**成立**。没有为 seq 115 造第二实现，也没有回到「新建文档拿 total」的旁路；`count` 与 `buildView` 共用 `sortedCards`，是同一取数链的两个出口。
4. **禁止给不存在的东西加判定**：**成立（附 O-01）**。`updateHint` 分支可达，无恒假比较；但 `count` 的 `strict` 参数无作用，属空参数，建议删掉，避免「传了 strict 就会按严格模式计数」的误解。
5. **必须留下良好的修改空间**：**成立**。基线修法只动一处（`head().total` 或 `count(viewId)`），探针、清除规则、局部态都不用改；`frozenTotal` 单字段、`updateHint` 单写点，未出现同一事实的多处实现。
