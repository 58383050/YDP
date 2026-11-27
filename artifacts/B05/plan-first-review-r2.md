# B05 施工方案 · 一审 r2（增量，续 `r275-b05-plan-review-i1`）

`MODE: READONLY-REVIEW`。判据＝`AGENTS.md` 顶部五项原文；未改仓库任何文件，临时产物只落 `D:/tmp/`。

**受审对象**：`artifacts/B05/construction-plan.md` — SHA-256 `9542b392709013eac671199c16b71c90471a6e37ef7cf8edb7e7420727969a6f`、`126203 B`、`wc -l` 713（含末尾空行计 714）✓ 与派单一致。
**整改报告**：`artifacts/B05/plan-remediation-r1.md` — `60dbe0dcff960714cf6c55e08a995601a34c42683f10f17d6d915b3a550ab2e4`、`28673 B`、140 行。
**候选复算**（口径同 r1）：`LINES 355 BYTES 23570 SHA de68bdd9…a36b60fe`，`MATCH true` — 方案期仍零代码。
**r1 基线可用性**：`D:/tmp/b05-plan-r1-before.md` 的 SHA-256 = `934cd90e…f24244`、`122236 B`，与 r1 受审值逐字相同 → 可作可信 diff 基线。

---

## 0. 结论速览

| 项 | 判定 | 一句机检痕迹 |
|---|---|---|
| 候选/受审对象 | **PASS** | 三份哈希、字节、行数与派单一致；候选＝B04 收口态 |
| I1 改动完备性 | **PASS** | 申报 27 处 edit／8 条 ↔ 实核 29 行变更（24 替换＋5 新增），逐行可归属，无未申报改动；旧红文本 10 组 grep 全 `No matches` |
| I2 红→绿复现 | **FAIL** | E01/E02/E04/E05/E06/E07/E08 复现为绿；**E03 未变绿**：`registerArtist` 在生产代码零调用方 |
| I3 下游引用 | **FAIL** | 640 生产链断（E09）；521 的 DEFAULT_LIGHT 在 `main.js` 与 `theme-state.js` 两处实现（E10）；693/41/1065/§9 计数均自洽 |
| I4 增量资格 | **PASS** | 无新增文件（22 前端／20 服务端／3 迁移／1 数据文件不变）、无表/迁移变更、§7 153 行与 §13 甲族 25 条未动；新增端点行按派单明示豁免 |
| 五项 | **FAIL** | 1/2/3/4/5 均不成立（E09/E10） |

---

## 1. 八条逐条闭合（绿证据＝本席自跑）

### E01 `ui-prefs` PUT 值校验 — **绿**
- 方案：L117 已写「**PUT 值校验按键分派**：`task_split_ratio` 保留 `Number(value)`＋`(0,1)`，B05 键按字符串/整数/列表各自校验（否则 `Number('dark')=NaN` 直接 400）」，grep 列加 `const value = Number(body?.value);`。
- 实代码复现：`src/server/crawl/task-routes.js:53-57`

```js
checkKey(params.key);
const value = Number(body?.value);
if (!Number.isFinite(value) || value <= 0 || value >= 1) fail(400, 'invalid_ratio');
return { key: params.key, value: prefs.set(params.key, String(value)) };
```
唯一 grep 字面 `const value = Number(body?.value);` 在文件内唯一（`:55`）→ 分派点可定位，红条件消除。

### E02 出网白名单权威 — **绿**
- 方案：main.js 行（L107）已删「出网白名单 +1」；新增行 L108 指向 `tests/unit/platform/egress-whitelist.test.js`（B02），权威＝`EGRESS_WHITELIST` 常量。
- 实代码复现：`tests/unit/platform/egress-whitelist.test.js:14` `const EGRESS_WHITELIST = new Set([`；`:60` `assert.ok(EGRESS_WHITELIST.has(h), \`${h} 不在出网白名单（§5.3）\`)`。唯一 grep 字面命中且唯一。

### E03 seq 640 生产调用方 — **红（未闭合）**
- 方案：§2.4 新增 `src/server/identity/binding.js`（B03）行（L116）、§3.1 `prefs.js` 补 `defaultSelectOnFirstIngest`（L139）、§4（L201）、§7 640（L369）均写「由 `registerArtist()` 调用（**唯一收录入口**）」。
- 实代码复现（决定性）：

```text
$ grep -rn "registerArtist" src tests --include=*.js --include=*.vue
src/server/identity/binding.js:45:export function registerArtist(repo) {      ← 仅定义
tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js:19/66
tests/integration/artist-panel/sup-13-restart-snapshot.test.js:18/69
tests/integration/attribution/ai-gate.test.js:5/34
tests/integration/attribution/decisions-confirm.test.js:8/14/15/…
tests/integration/attribution/decisions-correct.test.js:8/40/41
```
`src/` 内除定义外**零命中**；`src/server/identity/routes.js:5-12` 的 import 列表为 `applyAccountChange / confirmCandidate / denyCandidate / setArtistSelection / unbindAccount / writeBinding`，无 `registerArtist`；该文件 7 条路由（`:24-65`）也无「注册画师」端点。→ `registerArtist` 是**只有测试夹具在调用的死函数**，在它里面加调用不产生生产链，r1 的红条件原封不动。
- 反证（真实生产收录链已存在）：`src/server/library/routes.js:8` → `src/server/library/scanner.js:86` `identityRepo.ensureArtistFromFolder(name)` → `src/server/identity/repository.js:241-248`

```js
// 571：新文件夹收录 → 待识别（不抓取）、初始勾选；546：重新添加生成新画师记录。
ensureArtistFromFolder(folderName) {
  ... const artistId = repository.createArtist({ status: 'pending_identity' });
      repository.setCurrentName(artistId, folderName, 'manual');
      repository.setSelection(artistId, true);   ← 640 行为已在此生产链上
```
- 结论：方案把 640 挂到无调用方的函数，既**未消除「无生产调用方」**，又在 `ensureArtistFromFolder` 已有 `setSelection(true)` 之外**再造第二处默认勾选实现**（第 3 项），并引入一条未登记的 `identity → waterfall` 反向边（§3.3 12 行无此行，与 §3.2-3「域间调用登记见 §3.3」、§17-2「跨域调用逐行登记」自相矛盾）。详见 E09。

### E04 8px / 24px 双权威 — **绿（按主控裁定口径）**
- 方案：L302 写死唯一令牌 `tokens.waterfall.cardGapPx = 8`，`WaterfallMasonry` 的 `--gap` 由令牌注入，**L64 `--gap:24` 明确「不采纳、只作原件记录、不进入 `waterfall.*`」并给 seq 1065 依据**；L477 限定 L64 只用于 CSS Grid 比例跨度；L606 新增 `[选择]` P12；§0 L17「12 项」同步。
- 实代码/原件复现：
  - `sources/frozen/…user.js` L64 `.mm-masonry{--gap: 24;--col-width: 240}` 且 `--_gap: calc(var(--gap, 20) * 1px)`、`column-gap:var(--_gap)` → 令牌注入 8 技术上可行；
  - L66 `.justified-container{display:flex!important;flex-wrap:wrap;gap:8px}`、`.posts-image-card{margin-bottom:8px}`；
  - seq 1065 原文（`GENERAL_LOCKED.json`）含「紧凑图片卡片与约8px间距」逐字命中。
- 8px 断言承载：§6.3「只针对 `cardGapPx`」＋§9 M2 gate（L524）＋§10.1 E2E（L547 上方 E2E 行）均消费该令牌，无第二权威。

### E05 `preview-model` 重复容量/淘汰 — **绿**
- 方案：§6.1 L279 删「HD 缓存容量/淘汰」并补「（HD 容量/淘汰只在 `PV/CACHE`，不在此重复）」；§7 693（L422）验法只剩 `T/I/preview-cache.test.js::'693 缓存上限'`；§10.1 单元层（L547）已无「HD 容量/淘汰」。
- 复现：`grep -n "preview-model.test.js::'693"` → 无命中；§3.2-2「HD 容量/淘汰/共享只 `PV/CACHE`」与 §12「HD 容量／24h｜`PV/CACHE` 一处」不再被推翻。

### E06 主题启动顺序 — **绿（启动顺序部分）**
- 方案：L112 `theme.js` 只收 `createVuetify(initialDark)` 布尔、不做网络取数；L113 新增 `src/web/main.js` bootstrap 行；L283 `theme-state.js` 改「纯函数：偏好值解析为初始布尔…不做网络持久化」。
- 实代码复现：`src/web/main.js:34` `vuetify: createVuetify(),`（唯一 grep 命中）；`src/web/shell/theme.js:23` `return new Vuetify({`（`:22` `export function createVuetify() {`）；`grep -rn createVuetify src/web` 仅 main.js:3/34 与 theme.js:22 → 单入口，bootstrap 改造面正确。
- 但 521 的权威落点被 main.js 内联接管，见 E10。

### E07 `tag-cn.json` 无端点 — **绿**
- 方案：L224 新增 `| GET | /api/waterfall/tag-cn | waterfall | 只读 JSON…`；L156 `（经 GET /api/waterfall/tag-cn 只读取，§5.1）`；L282 `经 GET /api/waterfall/tag-cn（§5.1）异步取`。
- 复现：三处同名同路径（`grep -n "waterfall/tag-cn"` → 156/224/282）；`src/server/http.js:42-45` `sendStatic` 只服务 `staticRoot` 的事实未变，端点由 `waterfall/routes.js` 承接，取数链闭合。

### E08 计数/里程碑归属 — **绿**
```text
§2.4 数据行 15（14 增量 + 1「不改」routes.js）↔ §0「14 处」      ✓
§6.1 数据行 22，字节合计 132200，>20000 计数 0                    ✓
§7 数据行 153 / uniq 153 / DUP [] / ORDER_BREAK []                ✓
§7 尾注 23 行 ↔ 枚举 23（24,673,991—1003×13,1012,1014,1034,1040,1041,1068,1069,1073）↔ §9 M3 gate「23 行」 ✓
§9 M2 产物含 `waterfall-model.js`                                  ✓
§6.1 22 文件 ↔ §9 产物：M2 11 + M3 7 + M4 4 = 22（逐文件脚本核，唯一命中）✓
```

---

## 2. I1 差异核（申报 27 处 vs 实核）

```bash
diff -u D:/tmp/b05-plan-r1-before.md artifacts/B05/construction-plan.md
# 16 hunks；新增行 29、删除行 24（24 替换 + 5 纯新增）
```

| E | 申报 | 实核行数 | 行号（改后） | 结论 |
|---|---:|---:|---|---|
| E01 | 1 | 1 | 117 | 已改 |
| E02 | 1（「删…并增 1 行」） | 2 | 107 / 108 | 已改 |
| E03 | 5 | 5 | 116 / 123 / 139 / 201 / 369 | 已改（内容错，见 E09） |
| E04 | 4 | 4 | 17 / 302 / 477 / 606 | 已改 |
| E05 | 3 | 3 | 279 / 422 / 547 | 已改 |
| E06 | 2（①含 2 行） | 3 | 112 / 113 / 283 | 已改 |
| E07 | 3 | 3 | 224 / 156 / 282 | 已改 |
| E08 | 8 | 8 | 16 / 158 / 254 / 285 / 311 / 470 / 524 / 525 | 已改 |
| 合计 | **27** | **29** | — | 差 2 行＝E02/E06 的「处」把「改 1 行＋增 1 行」记作 1 处，非漏报 |

**旧红文本残留扫描**（10 组，含 `23 文件`、`共 20 行`、`20 行跟随行`、`HD 缓存容量/淘汰`、`接缝：B04 新画师收录链增量`、`8px 节奏／圆角`、`经 \`/api\` 只读取`、`只读；640 的默认勾选`、`11 项自决`、`出网白名单 +1（\`preview/hd.js\`）`）：

```text
grep -n "…" artifacts/B05/construction-plan.md → EXIT=1（No matches）
```

**未申报改动**：0。29 行全部可归入 8 条；无新增文件、无章节增删（16 hunks 全在既有章节内）。→ **I1 PASS**。

---

## 3. I3 下游引用逐条核

| 被改 seq/对象 | 检查点 | 结果 |
|---|---|---|
| **640** | §7 落点 ↔ §2.4 新增行 ↔ §3.1 ↔ §4 | 文本互指一致（同一文件同一符号），但所指 `registerArtist` 生产零调用 → **断链（E09）** |
| 693 | 是否只剩一处验法 | ✓ L422 仅 `T/I/preview-cache.test.js::'693 缓存上限'` |
| 128 | 启动顺序是否落 `main.js` | ✓ L113 bootstrap；L112 theme.js 只收布尔 |
| 521 | 启动顺序 + DEFAULT_LIGHT 权威 | 启动顺序 ✓；**DEFAULT_LIGHT 两处实现（E10）** |
| 41 | 端点 §5.1/§3.1/§6.1 三处同名 | ✓ L224 / L156 / L282 全为 `GET /api/waterfall/tag-cn` |
| 1065 / B05-R5 | 8px 唯一令牌承载 | ✓ L302 `cardGapPx=8`（L66 取值）+ L477 限定 + P12（L606）；§9 M2 gate、§10.1 E2E 均消费同一令牌 |
| §9 六里程碑 ↔ §6.1 22 文件 | 每文件恰属一 M | ✓ M2 11（7 组件＋4 纯函数）/ M3 7 / M4 4 = 22；六段 39/25/41/18/28/2、并集 153、重叠 0 未变 |

---

## 4. I4 增量资格

- 新增文件：0（§3.1 服务端 20＋3 迁移＋1 数据文件、§6.1 前端 22 均与 r1 同）。
- 改公开接口/导出：无既有导出变更；`defaultSelectOnFirstIngest` 属 B05 自有新文件的规划函数。
- 改数据结构：无（016/017/018 表与列未动）。
- 改判据清单：无（§7 153 行 seq 集合不变，仅 640/693 两行内容改写；§13 甲族 25 条未动）。
- 新增端点表条目 `GET /api/waterfall/tag-cn`：派单明示「方案文档内新增一行端点表条目不算新增文件」→ 不触发作废。
- → **增量资格保留，不需改跑全量。**

---

## 5. 问题清单

### B05P-E09 — 640 挂到无生产调用方的 `registerArtist`，红条件未消除且造第二处实现

- **位置**：`artifacts/B05/construction-plan.md:369`（§7 640）、`:116`（§2.4）、`:139`（§3.1）、`:201`（§4）、`:123`（不改 identity）
- **判据**：I2（红→绿复现）；C2 落点可回查；C5 (b) 生产调用链；最高要求 1／3／4（§13「不预置无调用方的公开面」）
- **红证据**：
  1. `grep -rn "registerArtist" src` → 仅 `src/server/identity/binding.js:45`（定义）；调用方全在 `tests/integration/**`（6 个文件）→ 生产零调用。
  2. `src/server/identity/routes.js:5-12` 的 import 无 `registerArtist`；该文件 7 条路由（`:24-65`）无注册端点 → 无入口可达。
  3. 真实生产收录链已存在：`src/server/library/routes.js:8` → `src/server/library/scanner.js:86` `identityRepo.ensureArtistFromFolder(name)` → `src/server/identity/repository.js:241-248` `createArtist` ＋ `setSelection(artistId, true)`（注释「571：新文件夹收录 → 待识别（不抓取）、初始勾选」）。在 `registerArtist` 再加一处默认勾选＝同一规则第二个实现点，且该点不可达。
  4. §3.3「跨域调用点（登记式）」12 行无 `identity/binding.js → waterfall/prefs.js` 这一新边，与 §3.2-3「域间只调用对方导出的用例函数（登记见 §3.3）」及 §17-2「跨域调用逐行登记（§3.3）」矛盾。
- **改法方向**：640 落点改为既有生产链 `ensureArtistFromFolder`（B03 已交付 `setSelection(true)`），本批只补集成用例走真链、不新增实现；删掉 §2.4 的 binding.js 行与 §3.1/§4 的对应措辞（连带 §0「14 处」→「13 处」）。若主控裁定「否认候选后独立建档」也属 640，则改为在 `denyCandidate`（`binding.js:189-204`，生产入口 `POST /api/binding-candidates/:id/deny`）接线，并在 §3.3 增行登记该跨域边。

```diff
@@ -366,7 +366,7 @@
-| 640 | `WF/PREF:defaultSelectOnFirstIngest`，由 `src/server/identity/binding.js` 的 `registerArtist()` 调用（唯一收录入口；生产链 registerArtist → defaultSelectOnFirstIngest → `artist_selection` 写入） | 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链；不新建表/不改 B03 判定 | `T/I/view.test.js::'640 首次收录默认勾选'` |
+| 640 | `B03 identity/repository.js#ensureArtistFromFolder`（`setSelection(artistId, true)`；唯一生产收录入口，入口链 `library/routes.js → scanner.js:86 → ensureArtistFromFolder`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** | 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链；不新建表/不改 B03 判定 | `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链） |
```

配套（同批一致化，各 1 行）：删 `:116` binding.js 行、`:139` 去 `defaultSelectOnFirstIngest` 与 `B03 identity/binding.js`、`:201` 改回「只读」、`:123` 去 `identity/*` 例外、`:16`「14 处」→「13 处」。

### B05P-E10 — 521 `DEFAULT_LIGHT` 在 `main.js` 与 `theme-state.js` 两处实现

- **位置**：`artifacts/B05/construction-plan.md:113`（§2.4 main.js 行）vs `:283`（§6.1 `theme-state.js`）、`:368`（§7 521 落点 `WW/THEME:DEFAULT_LIGHT`）
- **判据**：I3（128/521 下游引用）；最高要求 3（同一规则一个权威实现）／4（theme-state 的解析函数无调用方）／5（同一事实两处表示）
- **红证据**：
  - §6.1 L283 把「偏好值解析为初始布尔（**首次默认 light**）」定为 `theme-state.js` 的纯函数职责；§7 L368 的 521 落点即 `WW/THEME:DEFAULT_LIGHT`。
  - §2.4 L113 却写 `await fetch(…)`（**失败/空→light**），再 `createVuetify(theme === 'dark')` —— 默认亮色判定在 `main.js` 内联实现一遍；按此施工，`theme-state.js` 的解析函数在 `main.js` 侧无调用方（§7 521 的验法只有 `T/E/theme.spec.js`，不构成生产调用方），落入 §13 自设的「不预置无调用方的公开面」。
  - `grep -rn createVuetify src/web` → `main.js:3/34`、`theme.js:22`：`main.js` 是唯一启动点，两条实现路径不会自然合并。
- **改法方向**：`main.js` 只做取数，把「空/失败→light」交给 `theme-state.js` 的解析函数（单一权威），§6.1 该行补「被 `main.js` bootstrap 调用」。

```diff
@@ -111,7 +111,7 @@
 | `src/web/shell/theme.js` | 明暗主题持久化接线：`createVuetify(initialDark)` 只接收已解析布尔（`dark` 初值由该布尔给出，不再读 `ui_pref`）；**不做网络取数**，启动 bootstrap 见下表 `src/web/main.js` 行 | `export function createVuetify(` |
-| `src/web/main.js`（前端入口） | 主题启动 bootstrap：`new Vue` 之前 `await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→light），再 `createVuetify(theme === 'dark')` 传入已解析布尔；使 seq 128/521「重启恢复上次明确生效主题／首次默认 light」在首屏成立（同步 `createVuetify()` 读不到 sqlite 的异步 `ui_pref`） | `vuetify: createVuetify(),` |
+| `src/web/main.js`（前端入口） | 主题启动 bootstrap：`new Vue` 之前 `await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→`null`，**不在本文件判默认色**），再 `createVuetify(initialDark(pref))`——`initialDark` 取自 `theme-state.js`（`WW/THEME:DEFAULT_LIGHT` 唯一实现）；使 seq 128/521「重启恢复上次明确生效主题／首次默认 light」在首屏成立（同步 `createVuetify()` 读不到 sqlite 的异步 `ui_pref`） | `vuetify: createVuetify(),` |
```

---

## 6. 观察项处置（r1 N01—N11）

整改方 11 条「不改 + 理由」逐条读过，**均不需升级为 E**：N01/N05 属覆盖性补强（§6.1 前端 22 文件已逐文件预估、服务端最大 230 行 ≈9 KB），N02/N03 属原件注记精度（r1 C4 三元组已逐条 ✓），N04 属账本缺口（禁改 `BATCH_PLAN.md`），N06—N11 属测试增强/重复表示，r1 已判不阻断。新增一条观察项：

- **B05-N12**（本轮新增）`denyCandidate` 的 `createIndependentArtist` 路径（`binding.js:189-204`）会新建画师但不置初始勾选；若主控认为该路径同属「首次收录」，应随 E09 一并裁定并在 §3.3 登记，否则该路径与 640 的关系应显式说明「不适用」。

---

## 7. 五项逐条认定

1. **功能完整：不成立** — E01/E02/E04/E05/E06/E07/E08 已绿；640 的落点仍无生产调用方（E09），521 的默认亮色无单一承载（E10），「本批交付项有可运行证据」在第一段即不成立。
2. **模块化：不成立** — 新引入 `identity → waterfall` 跨域边未登记进 §3.3，与 §3.2-3／§17-2 冲突；`theme-state.js` 的解析函数按现文无生产调用方。
3. **禁止补丁套补丁：不成立** — `ensureArtistFromFolder` 已有 `setSelection(true)` 的前提下再在 `registerArtist` 加一处默认勾选，是同一规则的第二个实现点（且不可达）。
4. **禁止给不存在的东西加判定、校验：不成立** — 在零调用方函数内新增调用（E09）与无调用方的解析函数（E10），正对 §13「不预置无调用方的公开面」。
5. **必须留下良好的修改空间：不成立** — 521 的默认亮色在 `main.js` 与 `theme-state.js` 两处表示（E10）；640 的链路跨 §2.4/§3.1/§4/§7 四处描述一个不可达调用（E09）。

---

## 8. 本席「没验证到的」

- 未跑 `node --test`/build/Playwright（方案阶段零代码、本席只读）；E09/E10 的「会红/会成死码」是按实代码调用图判定，不是实跑输出。
- 未逐条重读 153 条原文（r1 C3 已 17/17 逐字命中，本轮只补读 640/543/571/546/1065/1064/1066）。
- 未验证 `T/I/view.test.js::'640 首次收录默认勾选'` 的用例设计能否在 `ensureArtistFromFolder` 真链上断言（用例尚不存在）。
- 未验证未来施工后的真实字节（仅方案预估）；未验证 8px 在浏览器中的实际计算样式。
- 未审 `plan-remediation-r1.md` 的结论本身（非受审对象），只把它当 I1 自报清单与 diff 的对照物。

FINAL: FAIL/2