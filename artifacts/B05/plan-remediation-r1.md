# B05 施工方案 · 整改 r1（执行席位，续 `r275-b05-plan` 同一会话）

判据 = 项目最高要求五项（`AGENTS.md` 顶部 2026-11-04 原文，逐字见派单正文；本报告 §5 逐条表态）。

## 0. 受审对象、范围与改后形态

- **受审对象**：`artifacts/B05/construction-plan.md`（唯一被改文件）。
- 改前：`122236 B` / `708` 行 / SHA `934cd90e…f24244`（一审 r1 受审值）。
- 改后：`126203 B` / `713` 行 / SHA `9542b392709013eac671199c16b71c90471a6e37ef7cf8edb7e7420727969a6f`（`+3967 B` / `+5` 行，`wc -c` / `wc -l` / `sha256sum` 实产）。
- **只改该文件**。`src/`、`tests/`、`artifacts/B05/rule-table.md`、`artifacts/acceptance/*.csv`、`ledger/SCHEDULE.md`、`ledger/BATCH_PLAN.md`、`D:/tmp/b05-*` 判据清单零改动。受保护账目 mtime 实产：`rule-table.md 2026-11-15 10:42:39`、`SCHEDULE.md 09:58:14`、`BATCH_PLAN.md 2026-11-10 22:44:21`、`G_…验收矩阵.csv 2026-11-10 22:36:22`，均早于本轮，未被触碰。方案阶段零代码、零账目变更。
- `src`/`tests` 候选复算（口径见 §4）：`COUNT=355 BYTES=23570 MANIFEST=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe`，与派单/一审 r1 逐字相同。
- 施工方式：**8 次 `MultiEdit` 局部替换（共 27 处 edit），改一条 E 落一条盘**，未用 `Write` 整文件重写、未新建附属文件/附录。E08 首次 MultiEdit 因第 8 处 `old_string` 多写了一个前导反引号（`ViewFilterControl` 前实际是 `/`）整批回滚、未落盘；修正后一次性重发 8 处全部成功。故实际字节差异 = 下列 27 处 + 5 个新增表格行，无隐性改动。

## 1. I1 自报改动清单（27 处 / 8 条 / 无遗漏）

全部为既有章节内的行内替换或表内增行；**无新增文件、无改公开接口、无改数据结构、无改判据清单** → I4 增量资格保留。

| E | 章节 | 处 | 改前 → 改后（关键串） |
|---|---|---:|---|
| E01 | §2.4 `task-routes.js` 行 | 1 | `——**复用既有偏好端点，不建第二套**` → `；**PUT 值校验按键分派**：`task_split_ratio` 保留 `Number(value)`＋`(0,1)`，B05 键按字符串/整数/列表各自校验（否则 `Number('dark')=NaN` 直接 400）`；grep 列加 `const value = Number(body?.value);` |
| E02 | §2.4 `main.js` 行 | 1 | 删 `；出网白名单 +1（`preview/hd.js`）` → 无；并**增 1 行** `tests/unit/platform/egress-whitelist.test.js`（B02）：出网白名单 +1、`EGRESS_WHITELIST` 为权威、唯一 grep `const EGRESS_WHITELIST = new Set([` |
| E03 | §2.4 | 5 | ①**增 1 行** `src/server/identity/binding.js`（B03）：`registerArtist()` 首次收录调 `WF/PREF:defaultSelectOnFirstIngest` 写 `artist_selection`；②"不改"清单 `、`identity/*`。` → `、`identity/*`（仅 `binding.js` 的 640 一行调用增量，见上表；其余不改）。`；③§3.1 `prefs.js` 职责补 `defaultSelectOnFirstIngest`、被谁调用补 `B03 identity/binding.js`；④§4 `artist_selection` `只读；640 的默认勾选经既有表写入` → `既有事实只读；640 …由 `registerArtist()` 经 `defaultSelectOnFirstIngest` 写入（B05 增量一行…）`；⑤§7 640 `（接缝：B04 新画师收录链增量）` → `由 `src/server/identity/binding.js` 的 `registerArtist()` 调用（唯一收录入口；生产链 registerArtist → defaultSelectOnFirstIngest → `artist_selection` 写入）` |
| E07 | §5.1 / §3.1 / §6.1 | 3 | ①§5.1 **增 1 行** `GET /api/waterfall/tag-cn`（只读 JSON、`WW/TAGCN` 唯一数据源、失败如实报错）；②§3.1 `tag-cn.json` `（经 `/api` 只读取）` → `（经 `GET /api/waterfall/tag-cn` 只读取，§5.1）`；③§6.1 `tag-cn.js` `异步取 `tag-cn.json`` → `经 `GET /api/waterfall/tag-cn`（§5.1）异步取 `tag-cn.json`` |
| E05 | §6.1 / §7 / §10.1 | 3 | ①§6.1 `preview-model.js` 删 `HD 缓存容量/淘汰、`、补 `（HD 容量/淘汰只在 `PV/CACHE`，不在此重复）`；②§7 693 验法删 `T/U/preview-model.test.js::'693 容量淘汰'`；③§10.1 单元层删 `HD 容量/淘汰、` |
| E06 | §2.4 / §6.1 | 2 | ①§2.4 `theme.js` 行改 `createVuetify(initialDark)` 只接收布尔 + **增 1 行** `src/web/main.js`（前端入口）：`new Vue` 前 `await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→light）→ `createVuetify(theme === 'dark')`；②§6.1 `theme-state.js` `纯函数：亮/暗持久化（`ui_pref`）…` → `纯函数：偏好值解析为初始布尔…**不做网络持久化**——持久化由 main.js bootstrap 读 + 既有 PUT 端点写承担` |
| E04 | §6.3 / §8.1 / §11 / §0 | 4 | ①§6.3 `**8px 节奏／圆角**` → `**间距唯一权威（瀑布流卡片间距）**`：`cardGapPx = 8`（L66）、`--gap` 由令牌注入、**L64 `--gap:24` 不采纳/只作原件记录/不进 `waterfall.*`**、seq 1065 依据、圆角选择器；②§8.1 P2 句后补 `间距唯一权威见 §6.3／§11 P12…L64 仅用于 CSS Grid 比例跨度算法…不构成两个间距权威`；③§11 **增 1 行** `[选择]` P12（卡片间距=8 / 理由 seq 1065 Locked / 替代=保留 L64 24px 不采纳）；④§0 `§11 `[选择]` 11 项` → `12 项` |
| E08 | §0 / §3.1 / §6 / §6.1 / §7 / §9 | 8 | ①§0 `前端新增 `web/waterfall` 23 文件`→`22 文件`、`既有文件增量接线 11 处`→`14 处`；②§3.1 `前端 23 文件见 §6.1`→`22`；③§6 标题 `，23 文件）`→`，22 文件）`；④§6.1 `**23 文件逐一`→`**22 文件逐一`；⑤§7 缩写表 `（前端 23 文件）`→`（前端 22 文件）`；⑥§7 尾注 `共 20 行`→`共 23 行；其中 1034/1040/1041 为「跟随＋次落点」`；⑦§9 M3 gate `20 行跟随行覆盖复算`→`23 行`；⑧§9 M2 产物 `BlacklistModal`、`layout-model.js`` → `BlacklistModal`、`waterfall-model.js`、`layout-model.js`` |

**连锁改动（约束 4「顺手查同一事实第二处」的产物，已计入上表，非额外改动）**：
- §0「11 处→14 处」：E02/E03/E06 各增 1 个既有文件接线行，§2.4 表由 12 数据行（11 增量＋1「不改」）变 15 数据行（14 增量＋1「不改」），故概览处数须同步。
- §0「11 项→12 项」：E04 增 P12。
- §9 M3「20 行→23 行」：跟随行计数的第二处表示（与 §7 尾注同步）。
- §10.1 删「HD 容量/淘汰」：E05 的第二处表示（单元层不再声明测 HD 容量）。
- §3.1/§6.1 指向 tag-cn 端点、§8.1 限定 L64：消「同一事实两处表示」。

## 2. 八条逐条闭环（改前 → 改后 → 消红证据，指实代码 `文件:行`）

一审 §2 红证据实代码锚点（一审 r1 已逐字实核）：
- `src/server/crawl/task-routes.js:53-57` — `checkKey` + `Number(body?.value)` + `value<=0||value>=1` + `fail(400,'invalid_ratio')`。
- `tests/unit/platform/egress-whitelist.test.js:14` — `const EGRESS_WHITELIST = new Set([`；`:60` — `assert.ok(EGRESS_WHITELIST.has(h), …)`。
- `src/server/identity/binding.js:45` — `export function registerArtist(repo)`（`:44` 注释「新画师首次收录即登记全量任务」）；`src/server/identity/repository.js:227-230` — `artist_selection` 唯一写者。
- `src/server/http.js:42-45` — `sendStatic` 只服务 `config.staticRoot`（`dist`），不服务 `src/server/tag-cn.json`。
- `src/web/main.js:34` — `vuetify: createVuetify(),`（同步求值）；`src/web/shell/theme.js:23` — `return new Vuetify({`（同步构造）。
- `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` L64 `.mm-masonry{--gap:24}`；L66 `.justified-container{gap:8px}`／`.posts-image-card{margin-bottom:8px}`；seq 1065 = `G-GOV-UI-ORIGINAL-WATERFALL-20261029`（Locked，`02_` 原件）。

### E01 — `ui-prefs` PUT 值校验未随 B05 键改造
- **红证据**：方案只写「`checkKey` 白名单增键」；实代码 `task-routes.js:53-57` 无条件 `Number(body?.value)`＋`(0,1)`，`'dark'`/列表/锚点→`NaN` 恒 `400 invalid_ratio`，`waterfall_columns`（正整数）也被拒。
- **改前**：`| …B05 的键（严格/宽松、主题、列数、黑名单、位置锚点）——**复用既有偏好端点，不建第二套** | `const TASK_SPLIT_RATIO = …`（`checkKey` 白名单表内并列增行） |`
- **改后**：`| …B05 的键（…）；**PUT 值校验按键分派**：`task_split_ratio` 保留 `Number(value)`＋`(0,1)`，B05 键按字符串/整数/列表各自校验（否则 `Number('dark')=NaN` 直接 400）——复用既有偏好端点，不建第二套 | `const TASK_SPLIT_RATIO = …`；`const value = Number(body?.value);`（值校验分支） |`
- **消红**：把「按键分派」写成该行落点的施工口径，并给出 `task-routes.js:53-57` 现有校验分支的唯一 grep 字面（`const value = Number(body?.value);`）。施工方按此分派后，字符串/枚举/列表/ID/正整数各有校验路径，不再落到 `Number()`＋`(0,1)` 的单一分支，`400 invalid_ratio` 不可达；仍复用既有 PUT 端点、不建第二套。§5.1 端点表仅描述「复用＋白名单增键」的用途、不承载值校验逻辑，非同一事实第二处，故不改。

### E02 — 出网白名单权威在测试文件，§2.4 漏登且锚错
- **红证据**：白名单是 `egress-whitelist.test.js:14` 的 `EGRESS_WHITELIST`，`:60` 对每个 `import http-get.js` 的文件强制 `assert.ok`；挂在 `src/server/main.js` 行、§2.4 未登该测试文件 → `preview/hd.js` 一 import，M4 `node --test` 必红。
- **改前**：`| `src/server/main.js` | 装配…；`routes` 数组追加；出网白名单 +1（`preview/hd.js`） | … |`（表内无该测试文件行）
- **改后**：main.js 行删「出网白名单 +1」；**增行** `| `tests/unit/platform/egress-whitelist.test.js`（B02） | 出网白名单 +1：登记 `src/server/preview/hd.js`。**白名单权威是本文件的 `EGRESS_WHITELIST` 常量，不在 main.js**；不登记则 M4 `node --test` 在「不在出网白名单」断言处红 | `const EGRESS_WHITELIST = new Set([` |`
- **消红**：权威位置从 main.js 纠正到 `egress-whitelist.test.js:14/:60`，并给唯一 grep 字面，施工期登记 `hd.js` 后 `:60` 断言有命中、M4 门不红。§2.1/§3.3/§5.3 的「白名单 +1」是对 `hd.js` 出网登记的正确引用、不声明权威位置，与新增权威声明不矛盾，故不改。

### E03 — seq 640 无生产调用方，接缝文件未落
- **红证据**：落点 `WF/PREF:defaultSelectOnFirstIngest` 只写「B04 新画师收录链增量」，未给文件/grep；唯一收录入口 `binding.js:45 registerArtist()`；§4 `artist_selection` 写「只读」、§2.4 写「不改 `identity/*`」与「640 经既有表写入」自相矛盾；§3.1 `prefs.js` 职责清单不含该符号；按判定分支 D 只有规格函数＋单测不算 (乙)。
- **改前（5 处）**：§2.4 无收录链行且「不改」含 `identity/*`；§3.1 `prefs.js` 职责为「`ui_pref` 键读写…；黑名单复制/导入/导出纯函数」、被谁调用无 binding.js；§4 `| 画师勾选 | … | 只读；640 的默认勾选经既有表写入，不新建表 |`；§7 `| 640 | `WF/PREF:defaultSelectOnFirstIngest`（接缝：B04 新画师收录链增量） | …|`。
- **改后（5 处）**：§2.4 增 `binding.js` 行（`registerArtist()` 首次收录调 `defaultSelectOnFirstIngest` 写 `artist_selection`，唯一 grep `export function registerArtist(repo) {`）；「不改」清单收窄为 `identity/*（仅 binding.js 的 640 一行调用增量…）`；§3.1 `prefs.js` 补 `defaultSelectOnFirstIngest`（规格函数，供 `binding.js:registerArtist()` 调用）、被谁调用补 `B03 identity/binding.js`；§4 改「既有事实只读；640 …由 `registerArtist()` 经 `defaultSelectOnFirstIngest` 写入（B05 增量一行…）」；§7 640 改「由 `src/server/identity/binding.js` 的 `registerArtist()` 调用（唯一收录入口；生产链 registerArtist → defaultSelectOnFirstIngest → `artist_selection` 写入）」。
- **消红**：乙段生产链补成「`binding.js:45` 收录入口 → `prefs.js:defaultSelectOnFirstIngest` 规格 → `identity/repository.js:227-230` 既有表写入」，三处（§2.4 调用点/§3.1 符号/§7 落点）互指同一链；「不改 identity/*」与「只读」两处矛盾同批收窄，不再自相抵触。判定分支 D 的 (乙)「有生产调用链」成立，`T/I/view.test.js::'640 首次收录默认勾选'` 不再是唯一证据。

### E07 — `tag-cn.json` 声明「经 /api 只读」但 §5.1 无该端点
- **红证据**：`src/server/http.js:42-45` 的 `sendStatic` 只服务 `dist`，Vite 不暴露 `src/server`；§5.1 端点表与「没有端点」清单都无 tag-cn → `WW/TAGCN` 异步取数无 URL 可打，seq 41 翻译四态生产链断在取数。
- **改前**：§5.1 无该端点；§3.1 `tag-cn.json` 被谁调用 `（经 `/api` 只读取）`；§6.1 `tag-cn.js`「异步取 `tag-cn.json`、缓存…」。
- **改后**：§5.1 **增行** `| GET | `/api/waterfall/tag-cn` | waterfall | 只读 JSON：`server/tag-cn.json` 的中文映射（`WW/TAGCN` 唯一数据源；失败如实报错，前端保留原文不跳变） |`；§3.1 `（经 `GET /api/waterfall/tag-cn` 只读取，§5.1）`；§6.1 `经 `GET /api/waterfall/tag-cn`（§5.1）异步取 `tag-cn.json``。
- **消红**：`http.js:42-45` 服务不到的 `src/server/tag-cn.json` 改由 `waterfall/routes.js` 的既有 `/api/waterfall*` 路由（§3.1:137 `createWaterfallRoutes`）读回，取数有唯一 URL；三处「tag-cn 怎么取」统一指向该端点，不再有「泛指 /api」与「具体端点」两处表示。§8.9 一致性依据讲映射数据来源（B04 §11 P5 先例）、§7 41 落点是翻译符号，均不涉及取数 URL，不改。

### E05 — `preview-model.js` 重复 `PV/CACHE` 的容量/淘汰
- **红证据**：§3.2-2「HD 容量/淘汰/共享只 `PV/CACHE`」与 §6.1 `preview-model.js`「HD 缓存容量/淘汰」冲突；693 在 `T/U/preview-model.test.js` 与 `T/I/preview-cache.test.js` 各测一次；§12 又写「HD 容量／24h 只 `PV/CACHE` 一处」。
- **改前**：§6.1 `| `preview-model.js` | 纯函数：HD 缓存容量/淘汰、导航序列冻结、缩放态、**rotationState（单一事实）** | …|`；§7 `| 693 | `PV/CACHE:evict` | … | `T/U/preview-model.test.js::'693 容量淘汰'`；`T/I/preview-cache.test.js::'693 缓存上限'` |`；§10.1 单元层覆盖含「HD 容量/淘汰、」。
- **改后**：§6.1 删「HD 缓存容量/淘汰、」、补「（HD 容量/淘汰只在 `PV/CACHE`，不在此重复）」；§7 693 验法只留 `T/I/preview-cache.test.js::'693 缓存上限'`；§10.1 单元层删「HD 容量/淘汰、」。
- **消红**：有限容量自动淘汰的**唯一权威**回到 `PV/CACHE`（`server/preview/cache.js`，§3.1:147），前端 `preview-model.js` 只留导航冻结/缩放/旋转（纯函数、可脱离 UI），693 只测一次；§3.2-2/§12 既有「只 `PV/CACHE`」声明不再被 §6.1 推翻，§10.1 单元层不再声明测 HD 容量。§9 M4 gate「容量淘汰」仍由 693 集成用例承载，不改。

### E06 — 主题启动恢复无启动顺序
- **红证据**：`src/web/main.js:34` `vuetify: createVuetify(),` 与 `src/web/shell/theme.js:23` `return new Vuetify({` 均同步求值，`ui_pref` 在 sqlite 只能经 `GET /api/ui-prefs/:key` 异步取；方案无 bootstrap、§2.4 未列 `main.js` → 128/521 首屏不成立；`theme-state.js` 被称「纯函数」却要做网络持久化。
- **改前**：§2.4 `| `src/web/shell/theme.js` | 明暗主题持久化接线（`createVuetify()` 读 `ui_pref` 的 `waterfall_theme`；首次无偏好默认 light） | `new Vuetify({`（`dark` 初值改由偏好读函数给出） |`；§6.1 `theme-state.js`「纯函数：亮/暗持久化（`ui_pref`）…」。
- **改后**：§2.4 `theme.js` 行改「`createVuetify(initialDark)` 只接收已解析布尔、**不做网络取数**，启动 bootstrap 见下表 `src/web/main.js` 行」（grep `export function createVuetify(`），并**增行** `src/web/main.js`（前端入口）：「`new Vue` 之前 `await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→light），再 `createVuetify(theme === 'dark')`…使 seq 128/521 首屏成立」（grep `vuetify: createVuetify(),`）；§6.1 `theme-state.js` 改「纯函数：偏好值解析为初始布尔…**不做网络持久化**——持久化由 main.js bootstrap（读 `GET /api/ui-prefs/:key`）与既有 `PUT /api/ui-prefs/:key`（写，§5.1）承担」。
- **消红**：同步 `createVuetify()` 不再直接读异步 `ui_pref`；`new Vue` 前 await 把「重启恢复上次明确生效主题／首次默认 light」在首屏兑现，128/521 乙段有生产链；「纯函数做网络持久化」的职责矛盾分离为 theme.js（同步构造）／main.js（bootstrap 读）／既有端点（写）／theme-state.js（纯解析），各守一处。§7 353/364（128/521）落点 `WW/THEME:*` 保留，首屏链由 §2.4 main.js 行补证；§9 M3 产物列按既有约定只列新增文件＋部分关键既有增量（§2.4 的 14 处增量本就未逐一列），故不补 main.js，避免与 E08 同类「新增文件无里程碑归属」混淆。

### E04 — 8px 与 24px 两个间距权威并存
- **红证据**：L64 `.mm-masonry{--gap:24}`（P2 布局实际 24px）与 L66 `gap:8px`（8px justified）两值写进 §6.3，未定瀑布流卡片间距唯一令牌；M2/B05-R5 断言 8px 却无承载元素。主控裁定：8px 为唯一权威（seq 1065 Locked，按 `AGENTS.md` §2 权威顺序规则高于代码现状），L64 24px 不采纳。
- **改前**：§6.3 `- **8px 节奏／圆角**：`gap:8px`、`margin-bottom:8px`、`padding:0 8px` 直接取 L66；…不新造间距刻度／圆角档。`；§8.1 一致性依据同时引 L64/L66；§11 止于 P11；§0「`[选择]` 11 项」。
- **改后**：§6.3 改 `- **间距唯一权威（瀑布流卡片间距）**：取 `tokens.waterfall.cardGapPx = 8`（L66 `.justified-container{gap:8px}`／`.posts-image-card{margin-bottom:8px}`）；`WaterfallMasonry` 的 `--gap` 由该令牌注入（8px 有承载元素），B05-R5/M2 的 8px 计算样式断言只针对 `cardGapPx`。**L64 `.mm-masonry{--gap:24}` 的 24px 不采纳、只作原件记录、不进入 `waterfall.*` 令牌**（`[选择]` P12）：依据 seq 1065（`G-GOV-UI-ORIGINAL-WATERFALL-20261029`，Locked，用户 2026-10-29 明确纠错后发覆盖）明文「紧凑图片卡片与约8px间距」…故两值不并存。圆角…`；§8.1 P2 句后补「间距唯一权威见 §6.3／§11 P12…L64 仅用于 CSS Grid 比例跨度算法、与 L66 的 8px 不构成两个间距权威」；§11 增 P12（=8 / 理由 seq 1065 Locked / 替代=保留 L64 24px 不采纳）；§0 11→12 项。
- **消红**：间距唯一令牌 `cardGapPx = 8` 落在冻结原件 L66（合规取值），`WaterfallMasonry` 的 `--gap` 由它注入 → 8px 断言有承载元素；L64 24px 显式「不采纳、只作原件记录、不进 `waterfall.*`」并给 seq 1065 原因，§8.1 的 L64 引用被限定为布局算法依据，两权威并存不再复发。§9 M2 gate / §10.1 E2E / §10.2 / §14.3 的「8px 节奏」是消费该唯一权威的断言（不另声明权威），与 §6.3 单一权威不矛盾，不改。

### E08 — 文件数／跟随行数不自洽；`waterfall-model.js` 未进里程碑
- **红证据**：§6.1 实 22 行数据、三处写 23（一审另漏 §3.1:155、§7 缩写表共 5 处）；跟随行实 23、尾注「共 20 行」（§9 M3 gate 亦「20 行」为第二处）；`waterfall-model.js`（§6.1 6000 B）不在 §9 任何里程碑产物列。
- **改前**：§0「前端…23 文件；…11 处」；§3.1「前端 23 文件」；§6 标题「23 文件」；§6.1「**23 文件逐一」；§7 缩写表「（前端 23 文件）」；§7 尾注「共 20 行」；§9 M3「20 行跟随行覆盖复算」；§9 M2 产物 `BlacklistModal`、`layout-model.js`、`external-links.js`。
- **改后**：5 处 23→22；§0「11 处」→「14 处」（E02/E03/E06 增 3 接线行，见 §1 连锁）；§7 尾注「共 23 行；其中 1034/1040/1041 为「跟随＋次落点」」、枚举仍为 23 条；§9 M3「23 行跟随行覆盖复算」；§9 M2 产物补 `waterfall-model.js`。
- **消红**：§6.1 文件数 5 处统一 22、与「合计约 132 KB」（实算 132200 B / 22 行）自洽；跟随行计数两处统一 23、枚举 23 条＝标注 23；`waterfall-model.js` 归入 M2 产物、施工有里程碑归属；§0「14 处／12 项」与 §2.4 表 15 行、§11 P1—P12 对齐。未增删 §7 数据行（仅改 640/693 内容），153 覆盖不变。

## 3. 观察项 N01—N11 逐条表态（均不改，逐条给理由）

观察项不阻断、不计入 n（一审 §3）；本轮为 E01—E08 定向闭环，主控要求「改动范围越窄越准，漏报一项即 I1 FAIL」，故凡不属八条闭环、或需扩表/动账本/动他批/动 §7 数据行的建议，一律不动，逐条给理由：

- **N01**（补「子码→文件」小表）：需新增映射表、扩 §7 缩写段；一审 C2 已判「均为唯一可推断、未发现歧义，记 N01，不单独阻断」。新增表会扩大 I1 清单与 I3 核对面，不改。
- **N02**（`colors.*`「#1976D2 未继承」前提过期）：一审明写「结论（不改 colors.*）不受影响」；属记录性前提，改它要动 §6.3/§2.4 两处且不影响五项成立，不改。
- **N03**（`#BA68C8` 出处 L1360、`#121212` 选择器 `html:has(#app.theme--dark)`）：属原件行号/选择器注记精度，一审 C4 逐条三元组已判全 ✓；改它会叠加到 E04 已动的 §6.3 基线行、稀释 I1 清单，不改。
- **N04**（`BATCH_PLAN.md` §6.1 只明文写 (b)）：改它违反主控硬约束 1（禁止改 `ledger/BATCH_PLAN.md`），且一审明写「属账本缺口，非方案缺陷」，不改。
- **N05**（§14.2 缺 7 个服务端文件字节预估）：需逐文件补数值、扩 §14.2 表；一审判「最大 230 行 ≈9 KB，风险低，不阻断」，§6.1 已给前端 22 文件逐文件预估且 `ALL_LT_20000=true`（§4 自检），不改。
- **N06**（seq 2 乙段补 e2e 点击断言）：属测试用例增强，需动 §7 验法列/§10.3；一审 C2 判「乙段只到 href 单测」为观察、§7 312 行已有 `T/E/waterfall.spec.js::'2 无新增搜索模块'` 甲段断言，不改。
- **N07**（seq 1040 判法「跟随」→「乙＋甲」）：属判法措辞修正，需动 §7 数据行；一审 C8/C3 已判通过、不双计，本轮保持 153 行数据不变，不改。
- **N08**（`PV/HD:attachRotationAtDownload` B05 内调用点）：涉及 `PreviewToolbar:downloadCurrent` 与 B06 下载执行链接缝，§10.4 已登记「REQ-D019-4 下载执行归 B06、跨批三列登记」；补 B05 内调用点需扩 D019 范围、超出八条闭环，不改。
- **N09**（`hd-cache` 注明「B05 只建面、B06 首个调用方」）：§5.1:220 已写「供 B06 下载复用」、§14.1 已登记「B06 未施工」，一审 C8 已判为「明登记跨批读面」、不构成第 4 项问题；再补一句属重复表示（第 5 项），不改。
- **N10**（黑名单/表结构存储取舍补「沿 P1」）：一审判「可由 P1/P6 覆盖或属实现层」，§11 P1/P6 已覆盖；补表态属重复，不改。
- **N11**（§14.2「原整块 34 KB」与拆后件 42.7 KB 不一致）：一审明写「预估为粗值，不影响『全部 <20 KB』结论」，属估算口径差、**非**文件数/跟随行数那类事实计数；E08 已按约束 4 同步全部计数类，N11 不属该类，不改。

## 4. 自检输出（命令 + 实际输出）

命令：`cd "d:/program files/tools/codeg-YDP" && node D:/tmp/verify-manifest2.cjs && node D:/tmp/selfcheck-b05r1.cjs`（`selfcheck-b05r1.cjs` 为本轮诊断脚本，只写 `D:/tmp/`、不入仓库；`verify-manifest2.cjs` 为 B04 期既有候选脚本，独立复算）。

```text
=== verify-manifest2.cjs (independent) ===
FILES=355 BYTES=23570 MANIFEST=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
=== selfcheck-b05r1.cjs ===
[1] S7_ROWS=153 UNIQ=153 DUP=0 ASC=true
[2] SUB=53/35/18/15/15/11/3/3 SUM=153 UNIQ=153 MATCH_DECLARED=true
[3] MS=39/25/41/18/28/2 SUM=153 UNIQ=153 OVERLAP=0 MATCH_DECLARED=true
[3b] S9_EQ_S7=true SUB_EQ_S7=true
[4] S61_FILES=22 BYTES_SUM=132200 STATED_22=true STATED_132KB=true ALL_LT_20000=true
[5] FOLLOW_STATED=23 ENUM=23 EQ=true
[6] COUNT=355 BYTES=23570 MANIFEST=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
[6b] MANIFEST_MATCH=true
```

逐项对照主控 6 项：①§7 数据行 153/uniq 153/缺 0/多 0/重 0（DUP=0、ASC=true、与八子项及 §9 互为子集）；②八子项 53/35/18/15/15/11/3/3（SUM=153、MATCH_DECLARED=true）；③§9 六里程碑 39/25/41/18/28/2、并集 153、重叠 0、`S9_EQ_S7=true`；④§6.1 文件数 22、字节合计 132200 B 与「约 132 KB」自洽、`ALL_LT_20000=true`；⑤跟随行枚举 23＝标注 23；⑥`src`/`tests` 候选 `de68bdd9…a36b60fe`（COUNT=355 BYTES=23570）两支脚本独立同值、`MANIFEST_MATCH=true`。

附加：旧红文本残留 Grep（`23 文件|共 20 行|20 行跟随行|HD 缓存容量/淘汰|接缝：B04 新画师收录链增量|8px 节奏／圆角|经 `/api` 只读取|只读；640 的默认勾选|11 项自决|出网白名单 +1（preview/hd.js）`）＝ **No matches found**；新文本 Grep 全部命中（16/112/113/116/156/282/283/302/470/477/524/606 行）。

## 5. 五项逐条表态（本项改法为什么不违反它）

1. **功能完整 —— 不违反**：E01/E02/E03/E06/E07 补的都是「按原文施工会红或断链」的乙段生产链／端点／启动顺序／值校验分派（`task-routes.js:53-57` 值校验、`egress-whitelist.test.js:14` 白名单、`binding.js:45` 收录、`main.js:34` bootstrap、`http.js:42-45` 取数），使本批 seq 落点可回查到 `文件:符号` 或用例名；E04 给 8px 断言补承载令牌、E05 收单一权威、E08 补 `waterfall-model.js` 里程碑归属。§7 仍 153/153、§9 仍 39/25/41/18/28/2 且并集 153（§4 自检），未丢 seq、未抽样；未预支勾选表终态、未把方案当收口依据。
2. **模块化 —— 不违反**：E05 把 HD 容量/淘汰收回 `PV/CACHE` 单一实现、前端 `preview-model.js` 退回可脱离 UI 的纯函数；E06 把「网络持久化」从被称作纯函数的 `theme-state.js` 分离到 main.js bootstrap 与既有端点，职责分层、依赖仍单向 `web→/api→routes→服务/纯函数→repository→db`；E07 端点单一、E03 调用链单向。未新增文件、未改依赖方向；§6.1 22 文件预估全 <20 KB（`ALL_LT_20000=true`），仍是方案阶段按功能预拆、无「先写再拆」。
3. **禁止补丁套补丁 —— 不违反**：E05 删除第二处 HD 容量实现与重复单测（693 只测一次）；E08 把 `waterfall-model.js` 补进 M2 产物而非事后修缮；E01/E02/E03/E06/E07 全部落回既有文件与既有端点的增量接线（`checkKey` 白名单/EGRESS 常量/`registerArtist`/`main.js` bootstrap/`/api/ui-prefs`/`waterfall/routes.js`），不建第二套偏好端点、不建第二套主题存储、不建第二套右键菜单；无覆写、旁路、兼容层、后置迁移。
4. **禁止给不存在的东西加判定、校验 —— 不违反**：新增 `GET /api/waterfall/tag-cn` 是 seq 41 既有「经 /api 只读取」声明的落点，有唯一调用方 `WW/TAGCN`、不是无承载公开面；E01 的 PUT 值校验是对既有 PUT 端点的按键校验（有调用方），不是对上层已保证不变量的重复校验；E02 的 EGRESS 登记是接既有 `:60` 断言；`main.js` bootstrap 只对 128/521 既有义务补启动顺序；未新增无调用方公开面、未写不可达分支、未为「以后可能」加回退，§13 负向清单与甲族 25 条未动。
5. **必须留下良好的修改空间 —— 不违反**：E04 把卡片间距定为唯一令牌 `cardGapPx = 8`（一处）、L64 24px 明确不采纳并给依据，改间距只动 `waterfall.*` 一组；E08 把「23 文件 / 共 20 行 / 11 处 / 11 项」按实际单一值全量同步为「22 / 23 / 14 / 12」，消除同一事实多处表示；E05 单一权威、E03 640 生产链单一表示、E07 取数 URL 三处统一。全部为行内局部替换，一个小改动不牵涉跨章节重写；§0 处数/项数随 §2.4 表与 §11 表同步，改一处即全跟随。

FIX: 8/8
