# B04 · M3+M4 整改 r5 —— 关闭施工二审 r2 的 5 条阻断

判据 = 项目最高要求（AGENTS.md，五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m3m4-second-review-r2.md`（`FINAL: FAIL/5`，M3M4-SR2-E01…E05）。本轮只做这 5 条；**未回退**、未 `git stash`、未 `git add/commit`、未改任何 `*-review-r*.md`。

---

## 0. 候选复算（逐字，未漏列）

`node D:/tmp/srfixhash2.cjs`（脚本清单固定 72 名）：

```text
1531	e86cfefc6ce99c04	src/server/db/migrations/013_port_observation.sql
14184	c11b4cb89ed16ab0	src/server/crawl/port-observer.js
18285	783c6cd639795cfc	src/server/crawl/port-observer-query.js
19946	dff6fb6f8ba28d66	src/server/crawl/repository.js
1995	b5b060772f91d8b9	src/server/crawl/routes.js
3559	a21d1dd69c62ae19	src/server/crawl/rounds.js
19856	ad2184fbbcaac7a3	src/server/main.js
2434	da6a5b45191d9f03	src/server/artist-panel/stream.js
5520	6dd7a414cdf4d17b	src/server/platform/cache-governor.js
9298	13fc715afd3a5695	src/server/platform/refresh.js
6597	452ed8e76d9b1f97	src/server/platform/works/backfill.js
17298	4afcb9df6838255b	src/server/platform/port-pool.js
6558	67ce636d332e91ba	src/server/platform/port-qualification.js
3552	efb1cd0bf5fb3ad7	src/web/shell/scroll-visibility.js
8441	3df9c4235fad4fd8	src/web/shell/store.js
2712	7144f64e7064bca2	src/web/shell/routes.js
1320	bc23191a62aada13	src/web/shell/AppBar.vue
4284	abe3d144a78a0c1e	src/web/App.vue
3519	b7c5e153ab3fa231	src/web/main.js
14533	4e55e23e6d5021d5	src/web/dashboard/labels.js
8824	c0c7526db14290bb	src/web/dashboard/DashboardPage.vue
2742	239f9cd702770b1d	src/web/dashboard/DashboardTabs.vue
5242	96fb5d40ab9f951e	src/web/dashboard/PortMonitorPage.vue
11094	e4f7f2664c898d1f	src/web/dashboard/PortCard.vue
3936	4c4f7b9ac9574707	src/web/dashboard/PortCardStatus.vue
5769	55744b6f70d2bbd4	src/web/dashboard/PortCardDetail.vue
6628	194b3414a2a350e2	src/web/dashboard/RuntimePage.vue
10469	a8d7f0fd58106d55	src/server/crawl/task-view.js
2780	f1e8ed1624ea3819	src/server/crawl/task-routes.js
734	795a3e6c90bb1520	src/server/crawl/ui-prefs.js
5808	b9abe176d92bd380	src/server/crawl/scheduler.js
11231	2d1e4f957ff4f0e7	src/server/crawl/counters.js
539	6eef199268e27619	src/server/db/migrations/014_ui_pref.sql
12798	12777bf9a4e76d0f	src/web/dashboard/TasksPage.vue
7080	ce1ae1d32db9b42b	src/web/dashboard/TaskGroups.vue
9299	5deee713ddd0ea99	src/web/dashboard/TaskDetail.vue
6530	05de1cb157be8479	src/web/dashboard/TaskSourceProgress.vue
6787	86bbb81bf17d6953	src/web/dashboard/TaskFailureTimeline.vue
5812	e7fd4336f3219573	src/web/dashboard/TaskLastRound.vue
3712	140e0e013401c314	src/web/dashboard/TaskRoundSummary.vue
6567	1d837951334cb276	src/web/dashboard/TaskHistory.vue
8439	1847c59bd49b7662	src/web/dashboard/task-state.js
17983	11ef94c9dfe7fa32	tests/unit/crawl/port-observer-query.test.js
11175	ddfdf18d7d4fd290	tests/unit/crawl/port-observer.test.js
3051	e0ac8db223860df7	tests/unit/web/store.test.js
9321	e384ed0918e08126	tests/integration/crawl/port-observer.test.js
4785	234faa5f2e196f0f	tests/integration/crawl/dashboard-routes.test.js
10623	89d04b1c45277a2a	tests/integration/platform/port-qualification.test.js
12766	1fc3ca80dbaeab84	tests/unit/platform/port-qualification.test.js
1381	7de00095f525f836	tests/unit/platform/port-pool-helpers.js
10963	667c9008c3d5737b	tests/e2e/dashboard/dashboard-shell.spec.js
10495	2a92b01c4b373b2f	tests/e2e/dashboard/port-monitor.spec.js
4678	70696c80d1889f60	tests/e2e/dashboard/runtime-page.spec.js
7932	9f9a889e7d422277	tests/e2e/dashboard/port-card-states.spec.js
19241	816f3bf211606449	tests/e2e/dashboard/task-page.spec.js
8245	8117b05e9a2ae428	tests/e2e/dashboard/task-sup.spec.js
11406	cf64f8337b56e041	tests/e2e/dashboard/task-scroll.spec.js
3691	656753fe88059d25	tests/e2e/dashboard/task-identity.spec.js
3909	f54efabad7a78e6d	tests/e2e/dashboard/port-live.spec.js
3272	204255c7e05467d9	tests/e2e/dashboard/task-split-ratio.spec.js
7446	3a4a6fd101b24258	tests/e2e/dashboard/_task-payload.js
4343	b9def1a8a5603f80	tests/e2e/dashboard/_port-payload.js
10386	311fb8c40a7b467b	tests/unit/web/task-state.test.js
2000	ae4aecc427fd2eec	tests/unit/web/routes-m4.test.js
16040	4fedca7190d47c7b	tests/integration/crawl/task-routes.test.js
5142	725d410eb1ae45cc	tests/integration/crawl/task-routes-round.test.js
4771	9ac6ce6d4ecbb2bf	tests/integration/crawl/ui-prefs-restart.test.js
7440	8e4ab4f7915eca7c	tests/integration/crawl/sup-07-paging-no-side-effect.test.js
4235	2943c482433bb496	tests/integration/crawl/_task-fixture.js
8665	29a2150c99b70c07	tests/unit/platform/m7-negatives.test.js
8571	513c282bbd268e1e	tests/integration/identity/schema-negative.test.js
13700	9c43ac8441bb3508	tools/verify-readers.mjs
TOTAL_BYTES=555898 FILES=72 MISSING=0
```

**脚本清单外、本轮新增的 2 件**（脚本的 72 名列表写死，不含新文件，故单列，不漏）：

| 文件 | 字节 | SHA-256 前16位 | 用途 |
|---|---:|---|---|
| `tests/unit/web/scroll-visibility.test.js` | 4062 | `2ae67866924fd5b5` | E03／E04／E10 指令级反例（新增） |
| `tests/e2e/dashboard/task-scroll-edge.spec.js` | 5036 | `353030a9d8deb992` | E02（274/277）＋E04（290）浏览器路径（新增） |

候选合计 **74 文件 / 564996 B**（555898＋4062＋5036）。相对 r5 起点 **72 文件 / 555584 B**：净 **+9412 B** ＝ 既有文件净 +314 B ＋ 新增两件 9098 B。

净 +314 B 的构成（按改动性质，逐条可核）：`counters.js` 删字段与死分支（−）、`task-view.js`／`labels.js`／`_task-payload.js`／`task-page.spec.js`／`task-routes-round.test.js` 同步删（−）、`TasksPage.vue`＋`scroll-visibility.js` 加判据与基线（＋）、`TaskLastRound.vue` 注释改（−）。r5 起点无逐文件快照（二审 r2 只记总量），故此处给的是逐项改动清单与总行复算，不伪造逐文件字节差。

三处关键源文件哈希（反例改写后逐字还原的独立证明）：

```text
2d1e4f957ff4f0e748a2e1c9b0c6271872d81a56e8ee0bf0a161a4cd9e79b4be  src/server/crawl/counters.js
efb1cd0bf5fb3ad772848fb8f5305ba8d5c2ec07136f0f6572c52ace1f79080c  src/web/shell/scroll-visibility.js
12777bf9a4e76d0f0e25d994b35fe3687552b126ffdf0eacfdeeb7bbc4f9606a  src/web/dashboard/TasksPage.vue
```

---

## M3M4-SR2-E01 · 「去重」数字无测量事实

### 阻断要点

`counters.js:47` `deduped: rows.length - checked` 因 `UNIQUE (round_id, source, work_id)` 恒为 0；e2e 夹具 `_task-payload.js:66` 却给 `deduped:2`——生产产不出、前端却在渲染。判定标准＝G-CAND-329「真实、准确、未知不伪造」。

### 改法（审核给的两个方案中选 A：删去该数字）

| 层 | 位置 | 改法 |
|---|---|---|
| 计数 | `src/server/crawl/counters.js:43-51` | 删 `deduped: rows.length - checked`（不是改 0、不是留 null） |
| 投影 | `src/server/crawl/task-view.js:126-136` | 删 `deduped: metSource(key)?.deduped ?? null`；注释改「完整/部分作品数与待确认图片页数」 |
| 文案 | `src/web/dashboard/labels.js:301-308` | `LAST_ROUND_DETAIL_FIELDS` 删 `deduped: '去重'`（7→6 项） |
| 夹具 | `tests/e2e/dashboard/_task-payload.js:65-69` | 三行 `lastRound.sources` 删该字段（不再有生产产不出的值） |
| 断言 | `tests/e2e/dashboard/task-page.spec.js:187-191` | 详情行 `toHaveCount(7)`→`(6)`；删 `toContainText('去重')` |
| 断言 | `tests/integration/crawl/task-routes-round.test.js:61,72-79` | 用例名改「E08 …完整/部分作品数与待确认图片页可查」；键集只留 `completeWorks/partialWorks/pendingPages` |
| 注释 | `src/web/dashboard/TaskLastRound.vue:42` | 「整轮可信去重汇总」→「整轮可信汇总」 |

保留不动：`counters.js:178` `totals.crossSourceWorkCount = 'deduped-by-work-id'`（跨源归并词汇，非指标）与 `platform/refresh.js` 的 `{deduped}`（轮次去重语义，与本字段无关）。

### 改前实跑（字段恢复后，真库真准入链）

```
DUPLICATE_REGISTRATION submit=3 rows_for_work=1 total_rows=3
METRICS_SOURCES {"P":{"checked":2,"deduped":0,...},"Y":{"checked":1,"deduped":0,...}}
```

同一作品被 submit 3 次（真实重复登记），`deduped` 仍为 **0**——证明该式结构恒 0，测不出「登记前已去掉的重复发现」。证据：`evidence/m3m4-srfix-r5-e01-before-after.txt`（改前段）。

### 改后实跑

```
DUPLICATE_REGISTRATION submit=3 rows_for_work=1 total_rows=3
METRICS_SOURCES {"P":{"checked":2,"retained":2,"completeWorks":null,...},"Y":{"checked":1,...}}
```

字段消失（不是变 0）。前端：`task-page.spec.js` 详情行 **6** 行、无「去重」文案（e2e 152 passed 内含）；后端：`task-routes-round.test.js:61` 键集断言通过（`node --test` 817/816/0/1 内含）。`verify-readers` `PASS ZERO-READER keys=798` —— 与 r4 同数，说明删字段没留下无读者的死键。

### 状态

**closed**。删除的是「没有测量事实的派生数字」，不是把未知改写成 0：`null` 仍是「该来源此指标未知」的既有语义（`completeWorks` 等照旧），而 `deduped` 从来没有对应的采集事实，留任何值都是伪造。

---

## M3M4-SR2-E02 · 左栏恢复判据看的是默认集合

### 阻断要点

`TasksPage.vue:227` 只看 `this.list.tasks.length`；选「全部」时默认集合空、列表 50 条 → `pending` 永久悬挂，后续刷新把位置拉回。

### 改法（`src/web/dashboard/TasksPage.vue:227-229`）

```js
const rendered = this.$refs.groups?.visibleTasks?.length ?? 0;
if (pending.left != null && rendered > 0) { … }
```

判据＝**子组件渲染用的同一个 computed** `TaskGroups.vue:108` `visibleTasks`（其 `v-for` 在 `:35`、空态在 `:31` 也用它）。没有新建「哪个列表在用」的第二份事实：`$refs.groups` 是同一组件实例，`visibleTasks` 是它渲染的唯一来源。

### 改前实跑（旧判据 `this.list.tasks.length`）

```
x 274/277 E09 全量筛选有记录时左栏立即恢复，后续刷新不把位置拉回
Error: expect(locator).toHaveJSProperty(expected) failed
Locator: getByTestId('task-list-scroll')
Expected: 239
Received: 0
1 failed
```

证据：`evidence/m3m4-srfix-r5-counter-e02.txt`。

### 改后实跑

```
ok 1 … task-scroll-edge.spec.js:35:1 › 274/277 E09 全量筛选有记录时左栏立即恢复，后续刷新不把位置拉回 (559ms)
ok 2 … task-scroll-edge.spec.js:72:1 › 290 E04 切换来源后旧来源标题回到可见可点，不保留半隐藏态 (610ms)
152 passed (2.0m)
```

用例做两件事：① 默认集合空、`allTasks` 50 条时切走再回来，`scrollTop` 恢复到 239（`pending` 已清）；② 再滚到 500、默认集合补一条触发真实重取，位置仍 500（旧值不再拉回）。

### 状态

**closed**。

---

## M3M4-SR2-E03 · 首次采样无条件按下滑

### 阻断要点

`scroll-visibility.js:26/29/37` 首次采样 `prev == null` 直接按「下滑」处理，容器已滚动后才挂接时会把上滑误判为下滑。

### 改法（`src/web/shell/scroll-visibility.js:46-52`）

挂接（含换容器）时记录基线，首次移动与基线比较：

```js
if (container !== state.container) {
  detach(state);
  container.addEventListener('scroll', state.onScroll, { passive: true });
  state.container = container;
  // E03：挂接时记录基线位置——首次移动与基线比较，不无条件按下滑处理。
  state.tops.set(container.scrollSource ?? container, container.scrollTop);
}
```

方向判定（`:26-30`）保持原口径：`top<=0` 显示；`top>prev` 隐藏；`top<prev` 立即显示。键仍是 `container.scrollSource ?? container`（E10 跨容器不互扰）。

### 改前实跑（还原成 r5 前的 attach：无基线、getter 空直接 return）

```
✖ E03 首次移动与挂接基线比较：上滑显示、下滑隐藏、回顶可见
  AssertionError: 首次上滑必须显示（不得按首次采样判下滑）
✖ E04 取值函数变空：解除旧监听并清除隐藏态
  AssertionError: 取值函数变空必须回到可见
ℹ tests 4 / pass 2 / fail 2
```

证据：`evidence/m3m4-srfix-r5-counter-e03.txt`。

### 改后实跑

```
✔ E03 首次移动与挂接基线比较：上滑显示、下滑隐藏、回顶可见
✔ E10 跨容器：方向按各自容器采样，不跨栏比较绝对位置
✔ E04 取值函数变空：解除旧监听并清除隐藏态
✔ unbind 解除监听
ℹ tests 4 / pass 4 / fail 0
```

证据：`evidence/m3m4-srfix-r5-unit-scroll.txt`。反例逐条覆盖（用例体 `tests/unit/web/scroll-visibility.test.js:45-61`）：① 绑定 240 → 上滑 200 显示；② 绑定 240 → 下滑 300 隐藏；③ 再上滑 250 显示；④ 回顶 0 显示；⑤ 跨容器（`E10` `:63-81`）左栏下滑隐藏、右栏自身 0→200 仍隐藏（不因 200<240 误判上滑）、右栏 200→100 显示；⑥ `E04` 变空后旧容器再滚 200 不再影响该元素。

### 状态

**closed**（浏览器路径无此可达分支：应用内展开任何组都会把右栏重置为 0，见 `task-scroll-edge.spec.js` 文件头说明；故 E03 由真跑单测覆盖，不造死 e2e）。

---

## M3M4-SR2-E04 · getter 变空后不解监听、不清隐藏态

### 阻断要点

`TaskSourceProgress.vue:102/166` + `scroll-visibility.js:37`：getter 返回 null 后既不解监听也不清 `sv-hidden`，旧来源标题长期 `opacity:0; pointer-events:none`。

### 改法（`src/web/shell/scroll-visibility.js:37-45`）

```js
const container = state.getContainer();
if (container == null) {
  // E04：取值函数变空（来源折叠／切换到新来源）→ 解除旧监听并清除隐藏态，回到可见；
  // 不留「先隐藏、等下次滚动」的半状态，旧标题仍可作为折叠入口点击。
  detach(state);
  state.el.classList.remove(HIDDEN_CLASS);
  return;
}
```

单一处修：`TaskSourceProgress.vue` 不另写「切换时手动去 class」的补丁（否则同一事实两处表示）。

### 改前实跑（旧指令）

```
x 290 E04 切换来源后旧来源标题回到可见可点，不保留半隐藏态
Error: expect(locator).not.toHaveClass(expected) failed
Locator: getByTestId('task-source-head-Y')
Expected pattern: not /sv-hidden/
Received string: "tsp__head sv-hidden"
```

证据：`evidence/m3m4-srfix-r5-counter-e04.txt`。

### 改后实跑

e2e `task-scroll-edge.spec.js:72`：滚右栏 240 → Y 标题 `sv-hidden`；点 P 切换来源 → Y 标题 `not.toHaveClass(/sv-hidden/)` 且 `pointer-events:auto`；点 Y 重新展开；再上滑 Y 仍不隐藏。全量 152 passed 内含。单测 `E04 取值函数变空：解除旧监听并清除隐藏态`（含监听数归 0、旧容器滚动不再影响）。

### 状态

**closed**。

---

## M3M4-SR2-E05 · 不可达分支

### 阻断要点

`counters.js:97` `if (sources[src] == null) continue;` —— `sources` 的键就是 `bySource` 的键，`unverifiableSources` 只从 `workSources`（同一 `rows` 派生）加入，故该分支永不成立。

### 改法（`src/server/crawl/counters.js:93-98`）

```js
for (const [source, n] of pagesBySource) sources[source].newPages = n;
for (const src of unverifiableSources) {
  sources[src].completeWorks = null;
  sources[src].partialWorks = null;
  sources[src].pendingPages = null;
}
```

不补默认值填充、不加注释保留（两者都属「为不存在的东西加判定」）。

### 改前／改后同一实测输出对比

真库真准入链（P 两页可核实 ＋ P 无版本行 → `sources.P` 三字段 null，即循环体真实执行；Y 单图帖；同作品重复 submit 3 次）：

```
=== BEFORE（保留不可达分支） ===
DUPLICATE_REGISTRATION submit=3 rows_for_work=1 total_rows=3
METRICS_SOURCES {"P":{...,"completeWorks":null,"partialWorks":null,"pendingPages":null,...},"Y":{...,"completeWorks":1,"partialWorks":0,"pendingPages":0,...}}
WORK_COUNTS {...} newPages=null unknown=1

=== AFTER（删除不可达分支后） ===
（同上逐字）

=== 差异（BEFORE vs AFTER 数据行） ===
IDENTICAL=yes
```

证据：`evidence/m3m4-srfix-r5-probe.txt`（探针 `evidence/m3m4-srfix-r5-probe.mjs`）。

### 状态

**closed**。

---

## 记账回填（同批，非新增义务）

`artifacts/B04/fill.json` seq 315（G-CAND-329）的 `plan`／`ev` 原写「去重等已锁指标在详情保留可核」，E01 删字段后该表述失实，已改为「完整/部分作品数、待确认图片页 6 行 ＋ 明确登记『去重』无测量事实故不出现（方案 A，不是留 0）」，并补 `task-page.spec.js:187-191`、`task-routes-round.test.js:61,72` 指针。`rule-table.md` 由 `node tools/export-batch-table.mjs B04` 机械重生成，未手改。

全表其余行 `deduped` 字面量 0 命中（`grep -c deduped artifacts/B04/fill.json` → 0），无残留指针。

---

## 全量复跑（本轮收尾，实际输出）

| 口径 | 命令 | 实际输出 | 证据 |
|---|---|---|---|
| 单元＋集成（窄口径） | `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 726 / pass 725 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 14670`，EXIT=0 | `evidence/m3m4-srfix-r5-node-narrow.txt` |
| 全仓（含归档快照） | `node --test` | `tests 817 / pass 816 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 16549`，EXIT=0 | `evidence/m3m4-srfix-r5-node.txt` |
| 浏览器全量 | `node node_modules/@playwright/test/cli.js test --workers=1`（先 `vite build`） | `152 passed (2.0m)`，EXIT=0 | `evidence/m3m4-srfix-r5-e2e.txt` |
| 体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SIZE_OVER_20000=0` | `evidence/m3m4-srfix-r5-gate.txt` |
| 批次表导出 | `node tools/export-batch-table.mjs B04` | `B04：315 条，已判定 315，未判定 0`，EXIT=0 | 同上 |
| 批次表校验 | `node tools/verify-batch-table.mjs B04` | `统计：已实现 98 / 未实现 214 / 待依赖 3`，`PASS BATCH-TABLE B04` | 同上 |
| 分批计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 同上 |
| 计划表 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 同上 |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=798` | 同上 |
| 候选复算 | `node D:/tmp/srfixhash2.cjs` | `TOTAL_BYTES=555898 FILES=72 MISSING=0` | `evidence/m3m4-srfix-r5-candidate.txt` |

计数解释：窄口径 726＝r4 的 722 ＋ 本轮 4 条指令单测；全仓 817＝r4 的 813 ＋ 同 4 条；e2e 152＝r4 的 150 ＋ 本轮 2 条（`task-scroll-edge.spec.js`）。均为**单次运行**的计数，不是拼接。

## 环境噪音（如实登记）

1. **Git Bash 直跑 Playwright 起不来**：`[WebServer] 'node' 不是内部或外部命令`（EXIT=1）——`playwright.config.js` 的 webServer 用 `node src/server/main.js`，Git Bash 子进程 PATH 里没有 `node`。改用 PowerShell 跑即通过（本轮 e2e 证据全部出自 PowerShell）。
2. **PowerShell 重定向编码**：`*>` 默认写 UTF-16LE，且 PS 5.1 用 OEM 码页解码子进程 stdout，会把中文用例名变乱码。处置：`[Console]::OutputEncoding=[Text.Encoding]::UTF8` ＋ `| Out-File -Encoding utf8`，证据文件现为 UTF-8。
3. **二审 r2 的 EPERM 与 433/353 失败**属其只读沙箱（`mkdtemp 'D:\tmp\r275-m3-XXXXXX'` 被拒），不是候选缺陷；本轮在正常权限下 `node --test` 0 fail、Playwright 152 passed 复现不了该现象。
4. **7 worker 并发 OOM**（r4 观测，`Zone Allocation failed`）：本轮沿用 `--workers=1`，未复现。

---

## 五项表态（逐条自证）

1. **功能完整 —— 满足。** 5 条阻断逐条有可运行证据：E01 改前/改后探针实测＋e2e 6 行＋integration 键集；E02 旧判据 `Received: 0` vs 新判据 239（e2e）；E03 单测 2 fail→4 pass（含四类反例）；E04 e2e `sv-hidden` → 可见可点；E05 BEFORE/AFTER `IDENTICAL=yes`。全仓 817/816/0/1、窄口径 726/725/0/1、e2e 152 passed、体积 0、四校验器 PASS、批次表 315 行全判定。未丢 seq：本轮无新增 seq 义务，只回填 seq 315 证据。
2. **模块化 —— 满足。** 无新层、无新命名空间；两件新增均为测试（4062／5036 B）。全仓 `>20000 B` count=0；最大源文件 `repository.js` 19946 B 未动。指令逻辑仍只在 `src/web/shell/scroll-visibility.js` 一处，`TaskSourceProgress.vue` 未新增第二套显隐实现。
3. **禁止补丁套补丁 —— 满足。** E01 是**删源头字段**（counters 生产处）＋下游同步删，不是给旧字段加「未知」占位；E05 是**删死分支**，不是加注释保留；E02 复用子组件既有 computed，不新增「当前列表」状态；E03/E04 都在指令内部把行为改对，不在消费方叠加「切换时手动清 class」的旁路。同一规则仍只有一处权威实现。
4. **禁止给不存在的东西加判定、校验 —— 满足，E01 选 A 的理由在此。** 该字段不是「未知值」，而是**没有采集事实的派生量**：`rows.length - checked` 在 `UNIQUE (round_id, source, work_id)` 下恒等 0，唯一能让它非 0 的办法是伪造数据（e2e 夹具原来就在这么干）。因此：留 0＝把不存在的事实说成「确证零」（违反 G-CAND-329）；留 `null`＝给一个永远算不出的指标加「未知」语义（第 4 项禁止的回退）；正确做法是删掉。删除不改变任何既有「未知」语义——`completeWorks/partialWorks/pendingPages` 的 null 仍照旧表示来源不可核实。E05 同理：分支不可达，删掉而不是加注释、加默认值。
5. **必须留下良好的修改空间 —— 满足。** 一处事实一处表示：详情字段清单只在 `labels.js:301`；「当前渲染的列表」只有 `TaskGroups.vue:108`；方向采样只有 `tops: Map`；隐藏态只有 `HIDDEN_CLASS`。E01 的删除横跨 7 个文件但都是同一字段的删除（无一处需要再解释另一处），单点改动成本低；E02/E03/E04 各只改一处判据。

M3M4 SR-FIX R5 DONE closed=5/5
