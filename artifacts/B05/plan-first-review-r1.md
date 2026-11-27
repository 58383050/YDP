# B05 施工方案 · 一审 r1（首次全量，只读）

`MODE: READONLY-REVIEW`。判据 = `AGENTS.md` 顶部五项原文（派单已逐字给出），逐项按 C1—C10 执行；未改任何仓库文件，临时脚本只在 `D:/tmp/`。

**受审对象**：`artifacts/B05/construction-plan.md`
- SHA-256 `934cd90e3d371a4665c39aa3c0b8ad7c6cd15ddb46596842f4fc42e050f24244` ✓
- `122236 B` ✓；`wc -l` = **708**（派单写 709；文件以 `\n` 结尾，按「含末尾空行」计才是 709，属派单口径差，不是方案缺陷）

**候选**（按 B04 报告 §4 口径复算：`sha256[:16] + ' ' + size(8 pad) + '  ' + rel`，路径升序、`\n` 连接后补尾 `\n`）：

```text
LINES 355 BYTES 23570 SHA de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
MATCH true
```

与派单 `COUNT=355 BYTES=23570 de68bdd9…a36b60fe` 逐字相同，方案期未改代码。

---

## 0. 结论速览

| 项 | 判定 | 一句机检痕迹 |
|---|---|---|
| 候选/受审对象 | **PASS** | 三份哈希/字节与派单一致；`rule-table.md` 153 行状态全「（待填）」；`src/tests` 候选＝B04 收口态 |
| C1 覆盖性 | **PASS** | §7 数据行 153 / uniq 153 / 缺 0 / 多 0 / 重 0；八子项 53/35/18/15/15/11/3/3；§9 39/25/41/18/28/2、并集 153、重叠 0 |
| C2 落点可回查 | **FAIL/2** | E01：`ui-prefs` PUT 值校验未写；E03：seq 640 无生产调用方。跨批文件无裸行号、既有接缝不冲突 |
| C3 规则抽查 | **PASS** | 指定 17 条逐条回 `02_` 原件，原文 17/17 逐字一致；落点/断言未越原文（2 条判法偏弱转观察） |
| C4 视觉基线 | **FAIL/1** | E04：8px 与 `.mm-masonry --gap:24` 两个间距权威并存，B05-R5/M2 的 8px 断言无落点 |
| C5 待依赖三条件 | **PASS** | 依赖点 seq 的批次归属全部正确（B06 89/708—739/740—750；B08 810/1045—1059）；反向接口有批内验证 |
| C6 单一实现 | **FAIL/1** | E05：`preview-model.js` 重复 `PV/CACHE` 的容量/淘汰，且 693 在两处各测一次 |
| C7 20 KB 钩子 | **PASS** | 22 个前端 + 20 个服务端文件预估全 <20 KB；`.json` 不被钩子拦已实核；无「先写再拆」 |
| C8 负向清单/第 4 项 | **PASS** | §13 覆盖 25 个甲族 seq；未发现无调用方公开面（`hd-cache` 为 B06 明登记读面） |
| C9 越权自检 | **PASS** | `[选择]` P1—P11 齐；未标取舍仅见存储细节，转观察 N10 |
| C10 五项 | **FAIL** | 1/2/3/5 不成立（E01—E08），4 成立 |

---

## 1. 逐项实产

### 1.1 候选与受审对象

```bash
sha256sum artifacts/B05/construction-plan.md artifacts/B05/rule-table.md
# 934cd90e…f24244 *construction-plan.md
# b43b7d96…ac70195 *rule-table.md
wc -c artifacts/B05/construction-plan.md   # 122236
```

`rule-table.md` 153 数据行，状态列统计：

```text
DATA_ROWS 153
STATUSES {"（待填）":153}
NON_PENDING 0
```

受保护账目未被方案期改动（mtime 均早于 `rule-table.md` 10:42）：

```text
2026-11-15 09:58:14 ledger/SCHEDULE.md
2026-11-15 10:05:42 ledger/README.md
2026-11-10 22:36:22 artifacts/acceptance/G_需求到新实现_验收矩阵.csv
2026-11-15 10:42:39 artifacts/B05/rule-table.md
2026-11-15 11:19:04 artifacts/B05/construction-plan.md
```

### 1.2 C1 覆盖性（不抽样）

§7 表行（正则 `^\|\s*(\d+)\s*\|`，限 §7—§8 之间）：

```text
S7_ROWS 153
UNIQ 153
DUP []
ASC true
```

八子项并集（按 `SCHEDULE.md` §B05 展开）与 §7 交叉：

```text
B05-01 raw 53 uniq 53
B05-02 raw 35 uniq 35
B05-03 raw 18 uniq 18
B05-04 raw 15 uniq 15
B05-05 raw 15 uniq 15
B05-06 raw 11 uniq 11
B05-07 raw 3 uniq 3
B05-08 raw 3 uniq 3
SUM 153 UNIQ 153
MISSING_IN_S7 []
EXTRA_IN_S7 []
```

§9 六里程碑（展开范围后）：

```text
M1 39 / M2 25 / M3 41 / M4 18 / M5 28 / M6 2
SUM 153 UNIQ 153
MISSING [] EXTRA [] OVERLAP []
```

→ 三项均成立。但**文件清单与里程碑不自洽**：§6.1 实际 22 行（脚本 `ROWS 22`），方案三处写「23 文件」；`waterfall-model.js` 不在 §9 任何里程碑的产物列（脚本逐文件比对，仅它未命中）。见 E08。

### 1.3 C2 落点可回查

- 缩写前缀表能还原**目录**：`WF/*`→`server/waterfall/*`、`SIM/*`、`DPY/*`、`PV/*`、`WW/*`→`web/waterfall/*`、`SH/*`→`shell/*`、`AP/*`；`MIG016/017/018`、`B02/*`、`B03/*`、`B04/*`、`EV`、`T/U|T/I|T/E` 均给到。
- 但 **22 个 `WW/` 子码 + 3 个 `SH/` 子码没有逐一映射表**（表头只写「`WW/*`=waterfall/*（前端 23 文件）」）。例如 `WW/PVTB`、`WW/PIM`、`WW/TBM`、`SH/THEMEJS` 需读者自行从 §6.1 推断。均为唯一可推断、未发现歧义 → 记 N01，不单独阻断。
- 跨批可变文件只给唯一 grep 字面、无裸行号：

```text
main.js:314  ...createPlatformRoutes({ db, repo: platformRepo, ... })
main.js:284  const routes = [
App.vue:14   <SourceButtons v-else :accounts="accounts" :refresh="refresh" />
AppBar.vue:2 <v-app-bar app flat dense color="appBar">
store.js:9   const uiState = Vue.observable({
theme.js:23  return new Vuetify({
tokens.json:22 "layout": {
SourceButtons.vue:25 @contextmenu.prevent="openMenu(item)"
PanelList.vue:9      data-testid="panel-list"
admission.js:49      'INSERT INTO work_source (work_id, source, source_pid, status, origin_url) VALUES (?, ?, ?, ?, ?)'
stream.js:17         export const CRAWL_CHANGED = 'crawl-changed';
```

全部逐字命中且文件内唯一。`grep "main\.js:|App\.vue:|AppBar\.vue:"` 在方案中 **0 命中**。
- 接缝不冲突：`ResultsPage.vue:227` 只消费 `/api/dashboard/results`（画师分组视图），方案 §5.2 明确不消费它；`SourceButtons` 仍被 `ArtistRow.vue:48` 使用，替换 home 槽不丢 V08 按钮面。
- **两处不过**：
  - E01：`src/server/crawl/task-routes.js` 只写 `checkKey`，未写 `PUT` 值校验；实代码 `task-routes.js:55-56` 是 `Number(body?.value)` + `(0,1)`，B05 的 `'dark'`/列表/锚点会直接 `400 invalid_ratio`。
  - E03：seq 640 落点 `WF/PREF:defaultSelectOnFirstIngest` 的「B04 新画师收录链」未落到文件；唯一收录入口是 `src/server/identity/binding.js:45 registerArtist()`，§2.4 未列该文件，且 §2.4「不改」列明 `identity/*`。

### 1.4 C3 规则抽查（17 条，八子项各 ≥1）

原文核对方法：对每条按 `ledger/rules.jsonl` 的 `file/index` 回 `02_现行规则原件_已修正/` 取原记录，按字段序列化后与 `rule-table.md` 原文列逐字比对：

```text
SEQ 2    MATCH true (G_CURRENT_EFFECTIVE_CLEAN.json / G-CAND-02)
SEQ 456  MATCH true (G-CAND-477)
SEQ 521  MATCH true (G-CAND-542)
SEQ 640  MATCH true (GM_F05 / GM-016)
SEQ 674  MATCH true (GM-323)
SEQ 675  MATCH true (GM_F06 / GM-015)
SEQ 689  MATCH true (GM-320)
SEQ 690  MATCH true (GM_F07 / GM-035)
SEQ 707  MATCH true (GM-225)
SEQ 751  MATCH true (GM_F10 / GM-013)
SEQ 761  MATCH true (GM-185)
SEQ 991  MATCH true (UI_CHOICES / F17-UI-02)
SEQ 1002 MATCH true (F17-UI-02-PAGE-06-INPUT-01)
SEQ 1034 MATCH true (GENERAL_LOCKED / G06)
SEQ 1040 MATCH true (G13)
SEQ 1068 MATCH true (DOMAIN_LOCKED / RUN-02)
SEQ 1073 MATCH true (RUN-07)
```

逐条落点/判法/断言结论（只列判定与关键点）：

| seq | 方案落点 | 判 | 说明 |
|---:|---|---|---|
| 2 | `WW/LINK:sourceWorkHref` + `WW/PVTB:tagHref` | 通过 | 外链构造与「不新增搜索/额外字段」均覆盖；乙段只到 href 单测，见 N06 |
| 456 | `WW/TBA:SEVEN_ENTRIES` | 通过 | 只锁相邻、不推定左右，与原文一致 |
| 521 | `WW/THEME:DEFAULT_LIGHT` | 通过 | 首次无偏好 light、已选深色不被覆盖，均覆盖 |
| 640 | `WF/PREF:defaultSelectOnFirstIngest` | **不通过** | 无生产调用方/接缝文件，见 E03 |
| 674 | `WF/SK:noPin` + `DPY/MK` | 通过 | 不置顶＋DPY 独立职责，未越原文 |
| 675 | `SIM/CLUS:sameArtistGuard` | 通过 | 同画师约束，纯函数单测＋M5 集成 gate |
| 689 | `SIM/RUN:singleSignal` | 通过 | 单一合并信号；渲染拆 B08 有具体依赖点 |
| 690 | `WW/PD:open` | 通过 | 软件内打开预览 |
| 707 | `WW/PVM:freezeSequence` | 通过 | 冻结序列、下次最新 |
| 751 | `DPY/MK:boundary` | 通过 | 不凭滚动自动标记 |
| 761 | `DPY/COMP:allAccountsDone` | 通过 | 全账号成功才算完成 |
| 991 | 跟随 106 | 通过 | 映射正确（991→106…1003→118 逐条对上） |
| 1002 | 跟随 117 | 通过 | 十进制正整数/临时空白/非法不提交 |
| 1034 | 跟随 646/647/673 | 通过 | 同 PID 各页独立＋「保存≠新增」登记 |
| 1040 | 跟随 2/6 + `WW/PVTB:tagChips` | 通过 | 标签展示位沿用；判法标「跟随」但有独立用例，见 N07 |
| 1068 | 跟随 688/689 | 通过 | 全流重排＋通知合并 |
| 1073 | 跟随 648/651/650/672/664/683 | 通过 | 筛选/锚点/封面分层逐条对上 |

未发现「加原文没有的约束」：`P4` 三态、`P10` 阈值不固定、`P2` 单布局均显式标 `[选择]` 并给了替代方案。

### 1.5 C4 视觉基线（逐条三元组，不抽样）

| 方案取值 | 原件行 | 原文片段 | 判 |
|---|---|---|---|
| `--col-width:240` / `--gap:24` | L64 | `.mm-masonry{--gap: 24;--col-width: 240}` | ✓ |
| `--img-proportional-height` 比例跨度 | L64 | `--img-proportional-height: calc(var(--h) * var(--_col-width) / (var(--w)))` | ✓ |
| `img.preview` 圆角 5px | L64 | `img.preview{...border-radius:5px;...}` | ✓ |
| `a.thumb` `#232322` / `:visited #ffaaae` | L64 | `a.thumb{...border-color:#232322}a.thumb:visited{border-color:#ffaaae}` | ✓ |
| `#enter-masonry` 圆角 6px、粉渐变 | L63 | `#enter-masonry{...border-radius:6px;...background:linear-gradient(to right,#ff758c 0%,#ff7eb3 100%)}` | ✓ |
| `.posts-image-card{margin-bottom:8px}` | L66 | 同名规则逐字 | ✓ |
| `.justified-container{gap:8px}` | L66 | `.justified-container{display:flex!important;flex-wrap:wrap;gap:8px}` | ✓ |
| `.posts-image-actions` hover 显隐 | L66 | `opacity:0;visibility:hidden;transition:.4s` + `opacity:1;visibility:visible` | ✓ |
| `rgba(0,0,0,.4)` 遮罩 / `padding:0 8px` | L66 | `.posts-image-wh{...padding:0 8px;...background:rgba(0,0,0,.4);...}` | ✓ |
| `border-radius:4px`（卡片/虚拟项） | L66 | `.virtual-waterfall>[data-index]{...border-radius:4px}`／`.virtual-waterfall .posts-image-card{...border-radius:4px!important}` | ✓ |
| `.theme--light .v-app-bar` `#f6f8fc` / `#c2e7ff` / `#1a73e8` | L66 | `.theme--light .v-app-bar{...background:#f6f8fc!important}`；`#c2e7ff!important;...color:#1a73e8!important` | ✓ |
| `.theme--dark` `#121212` | L66 | `html:has(#app.theme--dark){background:#121212}` | ✓（选择器非 `.theme--dark .v-app-bar`，见 N03） |
| dark primary `#BA68C8` / accent `#FF80AB` | L1360—1362 | `dark: { primary: "#BA68C8", accent: "#FF80AB" }` | ✓（出处是 L1360，不是 L66；见 N03） |
| 右键 `contextmenu`→`v-menu` | L9752—9763 / L9912—9922 | `function onCtxMenu(ev, img){...}` / `_setup.showMenu` 菜单项 | ✓ |
| 预览 wheel/keyup、缩放、旋转 | L9535—9555 / L9485—9497 / L9475—9478 | `onWheel`/`onKeyup`、`zoomInImg/zoomOutImg`、`imgRotateDeg.value += 90` | ✓ |
| 下载悬停菜单三档 | L9645—9656 | `sampleUrl`/`jpegUrl`/`fileUrl` 三个 `v-list-item` | ✓（D019-1 改 2/3/4 有后发依据） |

**未发现自造设计语言**：类名逐字沿用、无新配色/间距刻度；`tokens.json` 处置为「新增 `waterfall.*`、不动既有 `colors.*`」。但 **8px 与 24px 双值并存**（E04）：所选 P2 布局 `.mm-masonry` 的间距是 `--gap:24`，而 §6.3/§9/B05-R5 又断言「8px 节奏」，未指定哪个是瀑布流卡片间距的唯一权威。

### 1.6 C5 待依赖三条件

依赖点批次归属逐条实核（`BATCH_PLAN.json`）：

```text
89 B06 | 708 B06 | 739 B06 | 740 B06 | 750 B06
674 B05 | 689 B05 | 704 B05 | 705 B05 | 706 B05 | 1041 B05 | 1068 B05
810 B08 | 1045 B08 | 1059 B08
```

- `689/1041/1068 → B08`：B08 确有 810、1045—1059；本批 689 的「单一信号」有 `SIM/RUN` 生产链，符合 (b)。
- `704/705/706 → B06`：本批 `PV/CACHE` 有 `preview/hd.js`/`preview/routes.js` 生产调用链，符合 (b)；依赖点 708—739 具体。
- `REQ-D019-1/4 → B06`：依赖点 89；本批只交 UI＋角度状态，三列登记，未预支。
- `683 → B06`：编排段本批交、封面存储段三列登记，未整行预支。
- `109 → S12`：方案不判待依赖、只写「按归属批三列登记」，未用「以后可能」充抵。
- 反向：B05 交给 B06 的 `/api/waterfall/hd-cache/:workId` 在 §5.1 有端点、§7 704 有批内用例，B06 可开工。

**注**：`BATCH_PLAN.md` §6.1 只明文写了 (b)，(a)(c) 被引用但未在账本内枚举（N04）；本席按「(a) 本批义务段已交付／(b) 有生产调用链／(c) 依赖点具体 seq」的可推断含义判，结论不受影响。

### 1.7 C6 单一实现

- 权威分配与既有实况一致：`gates.releaseSet`（`gates.js:51`）、`priority.pick`（`priority.js:85/92`）、`previewFallbackPermitted`（`failure.js:58`）、`listLatestPairReceipts`（`task-event-repository.js:51`）、`CRAWL_CHANGED`（`stream.js:17`）全部真实存在且被正确声明为「只读/只引用」。
- `engine.js` 的 `pairs.similarity` 注入缝真实存在（`engine.js:18/88/93`），方案未改引擎编排。
- **一处直接冲突**：§3.2 写「HD 容量/淘汰/共享只 `PV/CACHE`」，但 §6.1 `preview-model.js` 写「HD 缓存容量/淘汰」，§7 693 同时在 `T/U/preview-model.test.js` 与 `T/I/preview-cache.test.js` 各测一次；§12 又写「HD 容量／24h 只 `PV/CACHE` 一处」。同一业务规则两处实现 → E05。
- 分页/游标：`PAGE_SIZE=40` 只在 `WF/PG`，前端不持有（§5.2/§12），成立。
- 筛选状态：`ui_pref`（模式）＋会话快照（视图），是两个不同事实；未见第二套谓词。
- 滚动位置：`ui_pref` 锚点＋F5 原生 `scrollRestoration`＋关闭预览返回，三种触发各自一条规则，未互抄。

### 1.8 C7 20 KB 钩子

- §6.1 逐文件字节预估 22 行，全部 <20000（最大 9200）；合计 132200 B ≈ 132 KB，与「合计约 132 KB」一致。
- §14.2 对 7 个「原整块」给了拆后清单，拆后件全部 <10 KB；拆法按功能（壳/布局/卡片/动作/菜单/控件、宿主/动作/页码/模型），不是切片搬运。
- 未出现「先写再拆」：`grep 先写|事后|再拆` 只命中「施工不得产出超限再补救」。
- 钩子前提实核：

```text
case "$f" in
  *.js|*.mjs|*.cjs|*.jsx|*.ts|*.tsx|*.vue|*.css|*.scss|*.sass|*.less|*.html) ;;
  *) continue ;;
esac
```

`.json` 走 `*) continue`，方案 §14.2/§18-9 的前提正确。当前全仓 `src,tests` 超 20 KB 仅 `src/server/pinyin-table.json`，代码扩展名 count=0。
- 缺口：§14.2 只给 7 个块，`prefs.js`/`waterfall/routes.js`/`reveal.js`/`preview/cache.js`/`hd.js`/`preview/routes.js` 等 7 个服务端文件没有字节预估（§3.1 只有行数）→ N05，不阻断（最大 230 行 ≈ 9 KB，离 20 KB 远）。

### 1.9 C8 负向清单与第 4 项

§13 的甲族清单与 §7 负向枚举逐条对上：5/6/14/15/17—22/25/32/36/38/42/43/47/48/51/57/657/658/665/670/671/680/682/703 共 25 条；每条在 §7 有 `EV` 落点 + 0 命中用例。未发现无调用方公开面（`hd-cache` 为 B06 明登记读面；`similarity/round` 有前端消费；`reveal` 有卡片动作消费）。未发现不可达分支或「以后可能」回退。

### 1.10 C9 越权自检

`[选择]` P1—P11 共 11 项，逐项有取舍/理由/替代方案/影响文件；`P2/P4/P6/P8/P10` 在正文有回指。未标 `[选择]` 的取舍仅剩存储细节（黑名单落 `ui_pref` 而非原件 localStorage、表结构列设计），均可由 P1/P6 覆盖或属实现层 → N10。

---

## 2. 问题清单

### B05P-E01 — `ui-prefs` PUT 值校验未随 B05 键改造

- **位置**：`artifacts/B05/construction-plan.md:114`
- **判据**：C2 落点可回查；最高要求 1（功能完整）/ 2（模块化）
- **红证据**：方案只写「`checkKey` 白名单增 B05 的键」。实代码 `src/server/crawl/task-routes.js:53-57`：

```js
checkKey(params.key);
const value = Number(body?.value);
if (!Number.isFinite(value) || value <= 0 || value >= 1) fail(400, 'invalid_ratio');
return { key: params.key, value: prefs.set(params.key, String(value)) };
```

B05 的 `waterfall_theme`（`'light'|'dark'`）、`waterfall_blacklist`（列表）、`waterfall_anchor`（ID）经 `Number()` 全变 `NaN`，一律 `400 invalid_ratio`；`waterfall_columns`（整数）也会被 `(0,1)` 拒绝。按方案字面施工，主题/列数/黑名单/锚点四条链全部写不进。
- **改法方向**：§2.4 该行补「PUT 值校验按键分派」；`task_split_ratio` 保留原区间，B05 键各自校验（字符串枚举/正整数/列表序列化/ID）。

```diff
@@ -111,7 +111,7 @@
 | `src/web/shell/routes.js` | **不改**：瀑布流是 home（else 分支），无新 hash 形态；`TARGETS` 不注册新目标 | 无 |
-| `src/server/crawl/task-routes.js` | B04 既有 `GET/PUT /api/ui-prefs/:key` 的 `checkKey` 白名单增 B05 的键（严格/宽松、主题、列数、黑名单、位置锚点）——**复用既有偏好端点，不建第二套** | `const TASK_SPLIT_RATIO = 'task_split_ratio'`（`checkKey` 白名单表内并列增行） |
+| `src/server/crawl/task-routes.js` | B04 既有 `GET/PUT /api/ui-prefs/:key` 的 `checkKey` 白名单增 B05 的键（严格/宽松、主题、列数、黑名单、位置锚点）；**PUT 值校验按键分派**：`task_split_ratio` 保留 `Number(value)`＋`(0,1)`，B05 键按字符串/整数/列表各自校验（否则 `Number('dark')=NaN` 直接 400）——复用既有偏好端点，不建第二套 | `const TASK_SPLIT_RATIO = 'task_split_ratio'`（`checkKey` 白名单内并列增行）；`const value = Number(body?.value);`（值校验分支） |
```

### B05P-E02 — 出网白名单权威在测试文件，§2.4 漏登且锚错

- **位置**：`artifacts/B05/construction-plan.md:107`（main.js 行）、§3.3/§14.2
- **判据**：C2 落点可回查；最高要求 1（gate 全绿）/ 2
- **红证据**：方案把「出网白名单 +1（`preview/hd.js`）」挂在 `src/server/main.js` 行。实际白名单是 `tests/unit/platform/egress-whitelist.test.js:14` 的 `EGRESS_WHITELIST` 常量，`assert.ok(EGRESS_WHITELIST.has(h), ...)`（`:60`）对每个 `import http-get.js` 的文件强制校验。`preview/hd.js` 一旦 import，M4 `node --test` 必红；方案 §2.4 的「既有文件增量接线」表里没有这个测试文件。
- **改法方向**：§2.4 增一行，白名单权威指向该测试文件；main.js 行去掉白名单字样。

```diff
@@ -105,7 +105,8 @@
 | 文件 | 改什么 | 唯一可 grep 字面（禁裸行号锚定） |
 |---|---|---|
-| `src/server/main.js` | 装配 4 个新域的路由工厂与仓库；`createHandler` 的 `routes` 数组追加；出网白名单 +1（`preview/hd.js`） | `createPlatformRoutes(...)` 装配行（其后插入 `createWaterfallRoutes(...)` 等）；`const routes = [` |
+| `src/server/main.js` | 装配 4 个新域的路由工厂与仓库；`createHandler` 的 `routes` 数组追加 | `createPlatformRoutes(...)` 装配行（其后插入 `createWaterfallRoutes(...)` 等）；`const routes = [` |
+| `tests/unit/platform/egress-whitelist.test.js`（B02） | 出网白名单 +1：登记 `src/server/preview/hd.js`。**白名单权威是本文件的 `EGRESS_WHITELIST` 常量，不在 main.js**；不登记则 M4 `node --test` 在「不在出网白名单」断言处红 | `const EGRESS_WHITELIST = new Set([` |
```

### B05P-E03 — seq 640 无生产调用方，接缝文件未落

- **位置**：`artifacts/B05/construction-plan.md:365`（§7 640）、`:136`（§3.1 prefs.js）、`:198`（§4「artist_selection 只读」）、`:120`（§2.4「不改 identity/*」）
- **判据**：C2 落点可回查；C5 (b)；最高要求 1（乙段须有生产调用链）/ 3
- **红证据**：
  - 方案只写「接缝：B04 新画师收录链增量」，未给文件名/唯一 grep 字面；§2.4 的 11 行增量里没有收录链。
  - 唯一收录入口是 `src/server/identity/binding.js:45 export function registerArtist(repo)`（`:44` 注释「新画师首次收录即登记全量任务」）。
  - `artist_selection` 唯一写者是 `src/server/identity/repository.js:227-230`；§4 该行却写「只读」，§2.4 又写「不改 `identity/*`」，与「640 经既有表写入」自相矛盾。
  - §3.1 `waterfall/prefs.js` 的职责清单（ui_pref 键读写、黑名单复制/导入/导出）不含 `defaultSelectOnFirstIngest`。
  - 按 `BATCH_PLAN.md` §6.1 判定分支 D，只有规格函数＋单测、无生产调用方不算 (乙) 成立；`T/I/view.test.js::'640 首次收录默认勾选'` 无法替代生产链。
- **改法方向**：把调用点落到 `identity/binding.js:registerArtist()`（B03 文件，增量一行），§2.4 增行并给唯一 grep；或把 640 改判「待依赖 @B04」并在 §10.4 写依赖点。

```diff
@@ -113,7 +113,8 @@
 | `src/web/shell/routes.js` | **不改**：瀑布流是 home（else 分支），无新 hash 形态；`TARGETS` 不注册新目标 | 无 |
+| `src/server/identity/binding.js`（B03） | 640：`registerArtist()` 首次收录新画师时调用既有 `artist_selection` 写入（默认勾选）；只加一次调用，不改 `afterBind` 既有判定、不新建表 | `export function registerArtist(repo) {` |
 | `src/server/crawl/task-routes.js` | B04 既有 `GET/PUT /api/ui-prefs/:key` 的 `checkKey` 白名单增 B05 的键……
@@ -362,7 +363,7 @@
-| 640 | `WF/PREF:defaultSelectOnFirstIngest`（接缝：B04 新画师收录链增量） | 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链；不新建表/不改 B03 判定 | `T/I/view.test.js::'640 首次收录默认勾选'` |
+| 640 | `WF/PREF:defaultSelectOnFirstIngest`，由 `src/server/identity/binding.js` 的 `registerArtist()` 调用（唯一收录入口） | 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链；不新建表/不改 B03 判定 | `T/I/view.test.js::'640 首次收录默认勾选'` |
```

### B05P-E04 — 8px 与 24px 两个间距权威并存

- **位置**：`artifacts/B05/construction-plan.md:296`（L64 `--gap:24`）、`:298`（「8px 节奏」）、`:473`（§8.1 一致性依据同时引 L64/L66）、`:520`（M2 gate「8px 节奏」）、`:545`（E2E「8px 节奏」）
- **判据**：C4 视觉基线；最高要求 1（B05-R5/seq 1065 锁「约 8px 间距」）/ 5（同一事实不得多处表示）
- **红证据**：
  - 原件 L64：`.mm-masonry{--gap: 24;--col-width: 240}`；`.mm-masonry__item:not(:last-child){margin-bottom:var(--_gap)}` → 所选 P2 布局的实际卡片间距是 **24px**。
  - 原件 L66：`.justified-container{gap:8px}`、`.posts-image-card{margin-bottom:8px}` → 8px 属 justified 模式。
  - seq 1065（B05-R5）原文：「…紧凑图片卡片与约8px间距…」是 Locked 规则。
  - 方案同时把 `--gap:24` 与「8px 节奏」写进 §6.3，未指定瀑布流卡片间距的唯一令牌；M2/B05-R5 却要断言 8px。按方案字面，`WaterfallMasonry` 用 `.mm-masonry` 就会产出 24px，8px 断言无承载元素。
- **改法方向**：在 §6.3/§8.1 二选一并写死：若服从 1065 的 8px，则 `tokens.waterfall.cardGapPx=8` 注入 `--gap`（并在 P2 注明覆盖 L64 的 24）；若保留 24，则 B05-R5/M2 的 8px 断言改为 24 并说明与 1065 的对应关系（需用户裁定）。不得两值并存。

```diff
@@ -296,2 +296,2 @@
-- **8px 节奏／圆角**：`gap:8px`、`margin-bottom:8px`、`padding:0 8px` 直接取 L66；`border-radius:4px`（卡片/虚拟项）取 L66，`5px`（`img.preview`）取 L64，`6px`（按钮）取 L63；不新造间距刻度／圆角档。
+- **间距唯一权威**：瀑布流卡片间距取 `tokens.waterfall.cardGapPx = 8`（L66 `.justified-container{gap:8px}`／`.posts-image-card{margin-bottom:8px}`），`WaterfallMasonry` 的 `--gap` 由该令牌注入；L64 `.mm-masonry{--gap:24}` 只作原件记录、不进入 `waterfall.*`。B05-R5/M2 的 8px 计算样式断言只针对 `cardGapPx`。圆角：`4px` 取 L66 `.virtual-waterfall>[data-index]`／`.virtual-waterfall .posts-image-card`，`5px` 取 L64 `img.preview`，`6px` 取 L63 `#enter-masonry`。
```

### B05P-E05 — `preview-model.js` 重复 `PV/CACHE` 的容量/淘汰

- **位置**：`artifacts/B05/construction-plan.md:275`（§6.1）、`:418`（§7 693）、`:522`（M4 产物）、`:614`（§12）、`:160`（§3.2）
- **判据**：C6 单一实现；最高要求 3（同一规则一个权威实现）/ 5（同一事实不多处表示）
- **红证据**：
  - §3.2-2：「HD 容量/淘汰/共享只 `PV/CACHE`」。
  - §6.1：`preview-model.js`「纯函数：**HD 缓存容量/淘汰**、导航序列冻结、缩放态、rotationState」。
  - §7 693 验法：`T/U/preview-model.test.js::'693 容量淘汰'` **和** `T/I/preview-cache.test.js::'693 缓存上限'` 两处各测一次。
  - §12：「HD 容量／24h | `PV/CACHE` 一处」。
  - 同一业务规则（有限容量自动淘汰）在前端纯函数与服务端缓存各实现一次，且两处都被要求测试。
- **改法方向**：删除 `preview-model.js` 的容量/淘汰职责与该单测；693 只保留 `PV/CACHE` 的集成用例；`preview-model` 只留导航冻结/缩放/旋转。

```diff
@@ -272,7 +272,7 @@
-| `preview-model.js` | 纯函数：HD 缓存容量/淘汰、导航序列冻结、缩放态、**rotationState（单一事实）** | 5200 | 无（纯） | 拆出 |
+| `preview-model.js` | 纯函数：导航序列冻结、缩放态、**rotationState（单一事实）**（HD 容量/淘汰只在 `PV/CACHE`，不在此重复） | 5200 | 无（纯） | 拆出 |
@@ -415,7 +415,7 @@
-| 693 | `PV/CACHE:evict` | 乙：高清预览缓存有限容量自动淘汰、区别于长期封面缓存有链 | `T/U/preview-model.test.js::'693 容量淘汰'`；`T/I/preview-cache.test.js::'693 缓存上限'` |
+| 693 | `PV/CACHE:evict` | 乙：高清预览缓存有限容量自动淘汰、区别于长期封面缓存有链 | `T/I/preview-cache.test.js::'693 缓存上限'` |
```

### B05P-E06 — 主题启动恢复无启动顺序，同步 `createVuetify()` 读不到异步 `ui_pref`

- **位置**：`artifacts/B05/construction-plan.md:111`（theme.js 行）、`:279`（theme-state.js）、`:353`（seq 128）、`:364`（seq 521）
- **判据**：C2 落点可回查；C5 (b)；最高要求 1（128/521 乙段）
- **红证据**：
  - 方案写「`createVuetify()` 读 `ui_pref` 的 `waterfall_theme`；`dark` 初值改由偏好读函数给出」。
  - 实代码 `src/web/main.js:34`：`vuetify: createVuetify(),` —— 同步求值；`src/web/shell/theme.js:23`：`return new Vuetify({` —— 同步构造。`ui_pref` 在 sqlite，只能经 `GET /api/ui-prefs/:key` 异步取；方案未给启动顺序（先 await 再 `new Vue`，或 localStorage 镜像＋`ui_pref` 对账），也未把 `src/web/main.js` 列入 §2.4。
  - 按字面实现只能「先 light 挂载、再异步切 dark」，seq 128「重启恢复上次明确生效主题」的首屏不成立；`theme-state.js` 被描述为「纯函数：亮/暗持久化（ui_pref）」也无法做网络持久化。
- **改法方向**：明确 bootstrap：`src/web/main.js` 在 `new Vue` 前 `await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→light），`createVuetify(initialDark)` 只接收布尔；§2.4 增 `src/web/main.js` 行，唯一 grep `vuetify: createVuetify(),`。

```diff
@@ -109,7 +109,7 @@
-| `src/web/shell/theme.js` | 明暗主题持久化接线（`createVuetify()` 读 `ui_pref` 的 `waterfall_theme`；首次无偏好默认 light） | `new Vuetify({`（`dark` 初值改由偏好读函数给出） |
+| `src/web/shell/theme.js` | 明暗主题持久化接线：`createVuetify(initialDark)` 只接收已解析布尔；启动顺序在 `src/web/main.js`——`new Vue` 之前 `await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→light），再 `createVuetify(theme === 'dark')` | `export function createVuetify(`；`src/web/main.js` 的 `vuetify: createVuetify(),` |
```

### B05P-E07 — `tag-cn.json` 声明「经 /api 只读」，但 §5.1 没有该端点

- **位置**：`artifacts/B05/construction-plan.md:153`（§3.1）、`:329`（§7 41）、`:513`（§8.9）；§5.1 端点表 `:210-221`
- **判据**：C2 落点可回查；最高要求 1（seq 41 乙段）/ 4（不放无承载的公开面，反之也不放无入口的数据）
- **红证据**：
  - §3.1：`server/tag-cn.json`「`web/waterfall/tag-cn.js`（经 `/api` 只读取）」；§6.1 `tag-cn.js`「异步取 `tag-cn.json`」。
  - §5.1 端点表无 `tag-cn`；「没有端点」清单也没有它。
  - `src/server/http.js:42-45` 的 `sendStatic` 只服务 `config.staticRoot`（构建产物 `dist`），不服务 `src/server/tag-cn.json`；Vite 也不把 `src/server` 暴露为静态目录。按方案字面，`WW/TAGCN` 的异步取数无 URL 可打，seq 41 的「翻译四态」生产链断在取数。
- **改法方向**：§5.1 增只读端点（如 `GET /api/waterfall/tag-cn`），§3.1/§6.1 指向它；或在 P5 明确改为构建期内联并删除「异步取」。

```diff
@@ -218,6 +218,7 @@
 | GET | `/api/preview/hd/:workId` | preview | raw 二进制：高清取图（优先本地原图 → 跨源许可回退 → 合法网络）；成功替换预览；24h 临时缓存（B05-R1） |
 | POST | `/api/preview/prefetch` | preview | 写（内存）：预取下一张高清（694）；有限容量自动淘汰（693/703） |
 | GET | `/api/waterfall/hd-cache/:workId` | preview | 只读：已完整取得可作正式原图的内容，供 B06 下载复用（704/705/706 共享读面） |
+| GET | `/api/waterfall/tag-cn` | waterfall | 只读 JSON：`server/tag-cn.json` 的中文映射（`WW/TAGCN` 唯一数据源；失败如实报错，前端保留原文不跳变） |
 | GET | `/api/waterfall/similarity/round?artistId=` | similarity | 只读：整轮检索状态与完成信号（供 SSE 重取；不暴露手动重跑） |
```

### B05P-E08 — 文件数与跟随行数不自洽；`waterfall-model.js` 未进任何里程碑

- **位置**：`artifacts/B05/construction-plan.md:16`（§0「23 文件」）、`:250`（§6 标题）、`:281`（§6.1「23 文件」）、`:466`（「共 20 行」）、`:519-524`（§9 产物）
- **判据**：C1 覆盖性（文件清单与里程碑自洽）；最高要求 5（同一事实不重复表示）
- **红证据**：
  - §6.1 实际数据行 **22**（脚本 `ROWS 22`），三处写 23；字节合计 132200 B 也对应 22 行。
  - §7 跟随行实际 **23**（24、673、991—1003、1012、1014、1034、1040、1041、1068、1069、1073），尾注写「共 20 行」；若 20 指「纯跟随」（去掉 1034/1040/1041），应单列说明，现文枚举与计数不一致。
  - `waterfall-model.js`（§6.1 6000 B、§14.2 B-4 拆后件）不在 §9 任何里程碑的「产物」列；M2/M3/M4 产物并集只覆盖 21 个前端文件。施工时该文件无归属里程碑。
- **改法方向**：三处 23→22；跟随行计数改为 23 或把 1034/1040/1041 单列为「跟随＋次落点」；M2 产物补 `waterfall-model.js`。

```diff
@@ -14,7 +14,7 @@
-| 模块数 | 服务端新增 `waterfall`（9）／`similarity`（4）／`dpy`（4）／`preview`（3）四域＝20 文件，迁移 `016`—`018` 三份，数据文件 1 份；前端新增 `web/waterfall` 23 文件；既有文件增量接线 11 处（§2.4）；测试新增 unit/integration/e2e 共 3 组（§10.1） |
+| 模块数 | 服务端新增 `waterfall`（9）／`similarity`（4）／`dpy`（4）／`preview`（3）四域＝20 文件，迁移 `016`—`018` 三份，数据文件 1 份；前端新增 `web/waterfall` 22 文件；既有文件增量接线 11 处（§2.4）；测试新增 unit/integration/e2e 共 3 组（§10.1） |
@@ -250,1 +250,1 @@
-## 6. 前端结构（`src/web/waterfall/`，23 文件）
+## 6. 前端结构（`src/web/waterfall/`，22 文件）
@@ -281,1 +281,1 @@
-**23 文件逐一给预估，全部 < 20000 B**；合计约 132 KB，拆后无单文件超限。§14.2 与报告第 2 项给「原整块 → 拆后清单」的逐文件核对。
+**22 文件逐一给预估，全部 < 20000 B**；合计约 132 KB，拆后无单文件超限。§14.2 与报告第 2 项给「原整块 → 拆后清单」的逐文件核对。
@@ -466,1 +466,1 @@
-**跟随行清单（逐行注明，共 20 行）**：24、673、991—1003（13）、1012、1014、1034、1040、1041、1068、1069、1073；……
+**跟随行清单（逐行注明，共 23 行；其中 1034/1040/1041 为「跟随＋次落点」）**：24、673、991—1003（13）、1012、1014、1034、1040、1041、1068、1069、1073；……
@@ -520,1 +520,1 @@
-| M2 瀑布流本体（卡片/布局/外链/黑名单/翻译/负向） | 2、5、6、14、15、17—22、24、25、32、36、38、41—43、47、48、51、57、75、1040 | 25 | `WaterfallPage/Masonry/Card/CardActions/CardContextMenu/ViewFilterControl/BlacklistModal`、`layout-model.js`、`external-links.js`、`tag-cn.js`＋`tag-cn.json`、`App.vue` home 槽替换、`SourceButtons` 增量、REQ-D019-1 旋转按钮（卡片）、负向枚举族 | … |
+| M2 瀑布流本体（卡片/布局/外链/黑名单/翻译/负向） | 2、5、6、14、15、17—22、24、25、32、36、38、41—43、47、48、51、57、75、1040 | 25 | `WaterfallPage/Masonry/Card/CardActions/CardContextMenu/ViewFilterControl/BlacklistModal`、`waterfall-model.js`、`layout-model.js`、`external-links.js`、`tag-cn.js`＋`tag-cn.json`、`App.vue` home 槽替换、`SourceButtons` 增量、REQ-D019-1 旋转按钮（卡片）、负向枚举族 | … |
```

---

## 3. 观察项（不计入 n）

- **B05P-N01** 缩写表只映射目录，22 个 `WW/` 子码 + 3 个 `SH/` 子码未逐一列名；建议补一张「子码→文件」小表，避免施工/审核各自推断。
- **B05P-N02** §6.3/§2.4 称既有 `colors.*` 是「Vuetify 默认值未继承原件」缺口，但现 `tokens.json` 已是 `#1a73e8`/`#c2e7ff`/`#BA68C8`，无 `#1976D2`；前提过期，结论（不改 colors.*）不受影响。
- **B05P-N03** `#BA68C8` 的出处是 L1360（Vuetify 主题定义），不是 L66；L66 只有 `#ba68c833`/`#ba68c8b3`。§6.3 把 `.theme--dark` 与 `#ba68c8` 并列在 L66 项下，行号归属不准；`#121212` 的实际选择器是 `html:has(#app.theme--dark)`，不是 `.theme--dark .v-app-bar`。
- **B05P-N04** `BATCH_PLAN.md` §6.1 只明文写 (b)，(a)(c) 被引用但未枚举；方案对 (c) 的写法可核，对 (a) 无法逐字对账。属账本缺口，非方案缺陷。
- **B05P-N05** §14.2 未给 `waterfall/prefs.js`、`waterfall/routes.js`、`waterfall/reveal.js`、`preview/cache.js`、`preview/hd.js`、`preview/routes.js` 等 7 个服务端文件字节预估（§3.1 只有行数）；最大 230 行 ≈9 KB，风险低，但「逐文件字节预估」不完整。
- **B05P-N06** seq 2 的乙段（点击来源 ID/标签打开原站）只有 `T/U/external-links.test.js` 的 href 构造单测；`<a href>` 语义可保证打开，但建议 e2e 补一条点击断言。
- **B05P-N07** seq 1040 判法列写「跟随被引行」，但验法有独立用例 `'1040 标签展示位'`，且落点含 `WW/PVTB:tagChips`；判法与证据形态不一致，建议改为「乙＋甲」。
- **B05P-N08** `PV/HD:attachRotationAtDownload` 的下载执行在 B06；本批无调用方（除非 `PreviewToolbar:downloadCurrent` 调它）。建议在 §7/§10.4 写明 B05 内的调用点，否则按第 4 项会被问「无调用方」。
- **B05P-N09** `GET /api/waterfall/hd-cache/:workId` 在 B05 无调用方（B06 消费），属明登记跨批读面；建议在 §5.1 注明「B05 只建面、B06 首个调用方」，避免 `verify-readers` 把它记成零读者。
- **B05P-N10** 黑名单从原件 `localStorage`（L90）迁到 `ui_pref`、表结构列设计属未标 `[选择]` 的实现取舍；可由 P1/P6 覆盖，建议在 §11 补一句「存储载体沿 P1」。
- **B05P-N11** §14.2 的「原整块 34 KB」与拆后件合计 42.7 KB（TopBar 28→32、view 30→31.5、runner 23→25）不一致；预估为粗值，不影响「全部 <20 KB」结论，但建议对齐口径。

---

## 4. 五项逐条认定

1. **功能完整：不成立** — §7 覆盖与 §9 里程碑计数成立（153/153、39+25+41+18+28+2），但 seq 640 无生产调用方（E03）、seq 41 的 `tag-cn.json` 无端点（E07）、seq 128/521 的启动恢复无可行启动顺序（E06）；`ui-prefs` PUT 与出网白名单两处按方案施工会直接红（E01/E02），「本批交付项有可运行证据」在第一段即不成立。
2. **模块化：不成立** — 四域/单向依赖/纯函数分层总体正确，但 `preview-model.js` 把 HD 容量/淘汰下沉到前端纯函数（E05），违反「领域可脱离 UI」与单一权威；另 7 个服务端文件缺字节预估（N05）、`waterfall-model.js` 无里程碑归属（E08）。
3. **禁止补丁套补丁：不成立** — 同一规则两处实现（E05：`PV/CACHE` 与 `preview-model`），且 693 两处各测一次；这是「同一业务规则只有一个权威实现」的直接反例，不是补丁层问题但同属第 3 项。
4. **禁止给不存在的东西加判定、校验：成立** — §13 负向清单与 25 个甲族 seq 一一对应；未发现无调用方公开面、对上层不变量的重复校验、不可达分支或「以后可能」回退。`tag-cn.json` 不被钩子拦的前提已实核；`hd-cache` 无 B05 调用方属明登记跨批读面（N09），不构成元判定套娃。
5. **必须留下良好的修改空间：不成立** — 8px/24px 两个间距权威并存（E04）、HD 容量两处实现（E05）、文件数/跟随行数/里程碑清单三处不自洽（E08）；同一事实仍有多处表示，改动会牵涉多处。

---

## 5. 本席「没验证到的」

- 未跑 `node --test` / build / Playwright：方案阶段零代码，且本席只读；E01/E02 的「会红」是按实代码路径推断，不是实跑测试输出。
- 未核 B04 M6 第一段是否已收口（§18-8 的在途状态）；只核了 `B04/fill.json` 636—639 的 `depends=["@B05/B06"]` 与方案 §14.1 的依赖点 674 声明，未判其语义是否全部成立。
- 未逐条读 153 条原文；C3 按派单指定 17 条 + 针对性补读 108/113/458/683/1065 等，其余依赖 `rule-table.md` 与 `rules.jsonl` 的逐字一致性（17/17 命中）。
- 未验证 B08 seq 810/1045—1059 的语义是否正好覆盖「F13 通知栏」；只核了批次归属（B08）。
- 未验证未来施工后的真实字节（只有方案预估）；未验证 8px/24px 在浏览器中的实际计算样式（无构建）。
- 未审 `artifacts/B05/plan-report-r1.md` 的结论（非受审对象），只在其与方案数字冲突时作了旁证。

FINAL: FAIL/8