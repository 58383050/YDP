M3_PLAN_FIRST_REVIEW: PASS/2 · INCREMENTAL（v19 → v20）

# M3 施工方案 · 一审 r20（增量：v19 → v20）

- 对象：`artifacts/B05/m3-plan.md`，442 行 / 66915 B / SHA-256 前 16 位 `0d6f1ecd44ec5423`，标题「# B05 M3 施工方案（薄规格）v20」——与派单一致。
- 判据：项目最高要求五项（`AGENTS.md`「最高要求」原文）。
- 对照：r19 报告（`FAIL/1`）＋ 现仓库代码（`src/server/waterfall/{snapshot,view,routes}.js`、`src/web/waterfall/WaterfallPage.vue`）＋ 既有测试（`tests/integration/waterfall/routes.test.js`）。
- 只读声明：本轮未修改 `src/`、`tests/`、`ledger/` 与方案文件；复核方案 SHA 前后一致。

## §1 逐项判定

### 1.1 r19 B-1（基线同刻）——按 A 案闭合

- **基线来源**：`frozenTotal` 改为只由**冻结响应载荷自身的 `total`** 写入（§4.2 L136、§5.2 L236），并明写「不得用另一次 `count()` 当基线」（L236，含 r19 的两种错法：先到假提示、后到吞提示）。→ 成立。
- **同刻性回代码核**：`head()` 在 `freeze()` 内组装，`total: snapshot.total` 取自同一 `sortedCards` 数组（`snapshot.js:48`、`head()` `:20—32`）；`freeze` 的首屏/刷新出口（`view.js:51`）与 `seek` 的跳页出口（`snapshot.js:75`）都展开同一 `head()`，三出口同源。基线与快照在同一次调用内取值，无第二个请求、无竞态。→ 成立。
- **职责分离**：基线＝`head().total`（快照时点），探针＝`count()`（实时读链，`view.js:21` → `repository.listCards()` `repository.js:88—98`），两者不同源、不同用途；探针每次触发重新读 DB，故新发布表现为 `count() !== frozenTotal`。→ 成立。
- **一致性**：§2 L35（「比对实时总量（`count`）与冻结响应载荷 `total` 写入的 `frozenTotal`」）、§3 L62（`head()` 出料 `total` 基线＋`count()` 探针）、§4.2 L133—L136、§5.2 L235—L237、§6 L365（「基线＝冻结响应载荷的 `total`（与快照严格同刻）」）五处同口径。→ 成立。
- **无第二份总量表示**：客户端只有 `frozenTotal` 一个基线字段，`count()` 是服务端实时派生，`pageCount` 仍是服务端派生显示值；三者是「快照时点／实时时点／派生页数」三个事实，不是同一事实的多处实现。→ 成立。

### 1.2 键集与用例（r18 B-2 连带）

- **键集登记**：§4.2 L133 明写更新 `tests/integration/waterfall/routes.test.js:79—82` 的数组加 `'total'`（排 `'totalKnown'` 前）。排序正确（`total` 是 `totalKnown` 的前缀）。→ 成立。
- **数值与种子一致**：实读 `routes.test.js:70—86`，种子循环 1..45 全部 release，现有断言 `items.length === 40`、`pageCount === 2` 即 45 张；`assert.equal(head.json.total, 45)` 与实况一致，位置在 `:85`（`pageCount` 断言）之后。→ 成立。
- **O-02 受控用例**：§4.2 L135 把原「`count === 冻结 total`」空测替换为「冻结后插入一条已发布记录再调 `count`，断言 `count > frozenTotal`」——`releaseSet` 是每次直查（`gates.js:51—53`，无缓存）、`listCards` 每次重读，插入后 `count` 必增；服务端以 `head.total`（即客户端 `frozenTotal` 的值）为基线，该用例能区分「实时」与「冻结值」。→ 成立。
- **其它测试**：全仓对 GET `/api/waterfall` 的精确键集断言仅 `routes.test.js:79—82` 一处（`pageCountConfirmed` 的其它出现是字段断言，如 `routes.test.js:86`、`view.test.js:127`）；`view.test.js`、`snapshot-scope.test.js` 用字段断言，`/page` 无键集断言，新增字段不破坏。→ 成立。

### 1.3 O-01 与旁路

- `count()` 已无 `strict`（§4.2 L134「`strict` 不参与取数，故无参」），端点 `GET /api/waterfall/count` 无 query（L135、L235、L365）；全文无 `count?strict` 残留。→ 成立。
- 无「每次新建文档拿 total」的旁路：探针只调 `count`，不调 `freeze`；无 `GET /api/waterfall?page=…` 的现行正文（仅修订史 L7 的历史记述，按派单不计）。→ 成立。
- `head().total` 的消费方只有 `frozenTotal`（§4.2 L133「唯一消费方」）；`/page` 载荷也携带 `total` 但无人读——这是 `head()` 单一装配点的必然结果，不是第二个公开面（见观察 O-02）。无零读者字段、无多读者。→ 成立。

### 1.4 增量完备性（v19 → v20）

- 修订史 L7 声明的改动均在位：恢复 `head().total`、`frozenTotal` 改由冻结载荷写入、`count()` 去 `strict`、§4.2 重登 `snapshot.js`（17 个）、键集与 `total === 45`、O-02 受控用例、§2/§3/§5.2/§6 同步。
- §4.2 标题「增量（17 个）」与表内 17 行一致；§4.1 仍 15 个新建。未发现声明之外的功能面新增：无新文件、无新 `store` 键、无新事件名。→ 成立。

## §2 阻断

无。

## §3 观察（2，均不阻断）

- **O-01（加载期探针的时序，既有边角）**：`created` 先订阅 `onCrawlChanged`、`init()` 异步进行（§4.2 L136）；若爬取事件在首屏 `applyView` 之前到达，`frozenTotal` 尚未写入，比较会得「不等」并把 `updateHint` 置真；而 §5.2 L237 的清除规则只写「刷新成功置 `false`」，init 成功不重置。建议施工时加一行 guard（`if (this.frozenTotal == null) return;`）或把订阅推迟到 init 成功提交之后。此项在 v17—v19 已存在，不是 v20 引入，故不阻断本轮。
- **O-02（`/page` 携带未读的 `total`）**：`head()` 三出口共享形状，`/api/waterfall/page` 也会带 `total`，但只有首屏/刷新的载荷被 `frozenTotal` 消费。建议在 §4.2 L133 注明「`total` 随 `head()` 全出口出料，`/page` 侧不消费」，避免后来者把它当第二来源；不建议为 `/page` 单独裁剪形状（那会造第二套载荷）。

## §4 五项逐条表态

1. **功能完整**：**成立**。r19 B-1 已按 A 案闭合：基线与快照同一次调用取值（`snapshot.js:48/75`、`view.js:51`），探针实时（`view.js:21`、`repository.js:88—98`），五处同口径；键集与 `total === 45` 已登记且与种子实况一致；O-02 受控用例可运行。加载期时序见 O-01，属既有边角，不影响本批义务。
2. **模块化**：**成立**。`count()` 是 `view.js` 内的只读派生，复用 `sortedCards`/`listCards` 链，不新建快照/文档/事件；`routes.js` 只加一条只读路由，`http.js` 按段精确匹配（`http.js:18—33`），`/api/waterfall/count` 不会被 `/api/waterfall` 遮蔽；§4.2 体积基数与实读一致（5269/3872/5040）。
3. **禁止补丁套补丁**：**成立**。基线与探针各一个权威来源，没有覆写或旁路；`count` 与 `buildView` 共用同一条取数链，不复制发布判定。
4. **禁止给不存在的东西加判定**：**成立**。`count()` 无空参数，`updateHint` 分支可达；`head().total` 有真实消费方；无「以后可能」的回退分支。
5. **必须留下良好的修改空间**：**成立**。基线来源、探针、清除规则各一处；`frozenTotal` 单字段、`updateHint` 单写点；键集更新只动一行数组与一条断言。

可交施工：无附加条件。
