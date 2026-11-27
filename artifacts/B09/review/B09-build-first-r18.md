# B09 施工一审增量 r18

## §0 审核对象与指纹

审核对象＝执行席整改 r16（`artifacts/B09/build/report-b09-remediation-r16.md`，自述 DONE 3）后的工作树 B09 面；只判二审 r8 的 N14／N15／N16 与本轮改动新增的结构面。自述只作定位，不作证据。

| 文件 | 字节 | SHA-256 前 16 | mtime（+08） |
|---|---:|---|---|
| `src/web/misc-search/artist-search.js`（新） | 4522 | `5D9205E9F57525A1` | 11-24 04:40:31 |
| `src/web/artist-panel/ArtistPanel.vue` | 15987 | `18794606E6442EC2` | 11-24 04:40:32 |
| `src/web/artist-panel/panel-model.js` | 4683 | `9ED2A4654897CFD6` | 11-24 04:34:59 |
| `src/web/artist-panel/PanelHeader.vue` | 5759 | `6690EA1E7C974506` | 11-09 19:49（未改） |
| `src/web/misc-search/artist-focus.js` | 752 | `2525639AE44CE3A8` | 11-24 01:50（未改） |
| `tests/unit/web/525-search-bind.js`（新） | 1332 | `BF666FCE157503FF` | 11-24 04:40:34 |
| `tests/unit/web/525-artist-draft-restore.test.js`（新） | 4075 | `14E2F83B608C8184` | 11-24 04:37:10 |
| `tests/unit/web/artist-panel-model.test.js` | 2585 | `D2F05799ED82D74E` | 11-24 04:36:31 |

冻结核对（`D:/tmp/b09-second-r8-independent/manifest.tsv`，82 件）：**75 同、0 缺、7 漂移**——
`ArtistPanel.vue`（19955→15987）、`panel-model.js`（5122→4683）、
`525-artist-entry-ownership`（4357→3902）、`525-artist-focus-lifecycle`（4161→3555）、
`525-artist-focus`（6863→6260）、`525-artist-search-ownership`（5386→4766）、
`525-artist-submit-form`（3630→3302）。
另有 4 件不在 82 清单内：`artist-search.js`、`525-search-bind.js`、`525-artist-draft-restore.test.js`、`artist-panel-model.test.js`（后者不在清单内，见 §4）。

## §1 N14 · 草稿恢复外连识别

**判据（二审 r8 原文）**：未提交草稿在「重开侧栏」「异常筛选自动清零回普通模式」「名称交接」三条路径都不得发 `POST /api/identify`；显式提交与手动重试 URL 仍须走识别。

**代码链**
- 重开：`ArtistPanel.vue:249-251` `mounted → $nextTick(restoreSearch)` → `:294-295` → `artist-search.js:129-137` `restoreSearch` 只调 `applySearch`。
- 异常清零：`ArtistPanel.vue:337-341` `leaveException → this.restoreSearch()`，同一出口。
- 名称交接：`ArtistPanel.vue:239` `onArtistFocus → onFocusRequest` → `:282-283` → `artist-search.js:144-147` `onFocusRequest` 只调 `applySearch`。
- 显式提交：`ArtistPanel.vue:269-271`（唯一 `String(text).trim()` 边界）→ `:273-274` → `artist-search.js:19-21` `submitSearch` 用 `asHttpUrl` 分派；重试 `:139-141` 复用 `submitSearch`。

**自建探针**（`D:/tmp/b09-r18/probe.mjs`，真实 `artist-search.js`＋`panel-model.js`，fetch 记录 method/url）：

```text
node D:/tmp/b09-r18/probe.mjs
reopen   calls:[{"method":"GET","url":"/api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist"}] error:""
autoExit calls:[{"method":"GET","url":"/api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist"}] error:""
handoff  calls:[{"method":"GET","url":"/api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist"}] handled:true
submit   calls:[{"method":"POST","url":"/api/identify","body":"{\"url\":\"https://example.invalid/artist\"}"}] identify:{platform:"pixiv"}
retry    firstError:"识别失败，请重试" calls:[{"method":"POST","url":"/api/identify"}] error:""
EXIT=0
```

三条草稿路径全部只发本地 `GET`，显式提交与重试保持 `POST /api/identify`，形态未退化。

**判定：闭合。**

## §2 N15 · 单一整理点

**判据**：同一检索词只允许一处整理；若仍有两处对同一词整理即阻断。

`rg -n "trim\(" src/web/artist-panel src/web/misc-search` 实跑：

```text
artist-search.js:135  return applySearch(host, String(host.ui.panelSearch).trim());   // 草稿恢复边界
artist-search.js:146  return applySearch(host, String(request.term).trim(), ...);      // 点击交接边界
ArtistPanel.vue:271   this.submit(String(text).trim());                                // 用户提交边界
SourceButtons.vue:88  String(platform).trim().charAt(0)                                // 平台字母，不是检索词
```

`applySearch`（`artist-search.js:56-91`）直接使用入参，无 `trim`。全部生产调用点：
`submitSearch:20`（已由 `:271` 整理）、`clearSearch:126`（固定 `''`）、`restoreSearch:135`、
`onFocusRequest:146`。三处整理各属一个**独立上游边界**，不存在同一词被整理两次。
`retrySearch:139-141` 复用已整理的 `appliedTerm`，不再整理。

**独立等价复现**（`D:/tmp/b09-r18/equiv.mjs`）：把 `applySearch` 改回再加一次 `trim` 的副本
（`D:/tmp/b09-r18/variant/artist-search.js`），对 4 个带空白的词 × 提交／恢复／交接三条真实边界共 12 行比较：

```text
SAME_OUTPUT=true ROWS=12
DIRECT raw="   " current={"applied":"   ","calls":["GET /api/artist-panel?q=%20%20%20"]}
                 variant={"applied":"","calls":[]}
EXIT=0
```

第二处整理只会在「直接把未整理词交给 `applySearch`」时改变结果，而该调用方不存在；
在生产边界上加入它输出逐字相同，即为冗余判定（最高要求 4），删除正确。

**判定：闭合。**

## §3 N16 · 分派与投影共灭

**结构事实（实跑）**

```text
$ rg -n "^import" src/web/misc-search/artist-search.js
3:import { setPanelSearch } from '../shell/store.js';
$ rg -n "^import" src/web/artist-panel/panel-model.js
(无输出，exit 1)
$ rg -n "from '\.\./misc-search/" src/web/artist-panel
ArtistPanel.vue:95:import { onArtistFocus } from '../misc-search/artist-focus.js';
ArtistPanel.vue:96:import * as search from '../misc-search/artist-search.js';
$ rg -n "artist-panel|panel-model" src/web/misc-search
（仅注释/字符串/端点 URL，无 import 反向边）
$ rg -n "new URL\(|protocol ===" src/web
artist-search.js:8,9（全仓唯一形态判定）
$ rg -n "^(let|var) " src/web/misc-search/artist-search.js
(无输出，exit 1)
```

**共灭问答（按导出面与全部调用方）**

| 移走的问题 | 一起失效的输出 | 仍照常的输出 |
|---|---|---|
| 侧栏检索（`artist-search.js` 10 个导出） | 形态判定 `asHttpUrl`、分派 `submitSearch`、`identifyByUrl`／`applySearch` 的请求与异步归属、`beginSearch` 序号、`clearSearch`／`restoreSearch`／`retrySearch`／`onFocusRequest`、`focusSingleHit` 定位反馈 | 行投影、排序、分组、异常集合与相邻定位、浮层、勾选提交 |
| 行投影（`panel-model.js` 8 个导出） | `uidMatchIds`、`mergeSearchIds`、`filterRows`、`sortRows`、`buildEntries`、`exceptionIdSet`、`popoverEntry`、`nextExceptionTarget`；检索模块失去注入的 UID 命中与 `searchIds` 数据源 | 检索模块自身的形态判定与请求归属代码仍存在（但运行需宿主提供数据） |

两者是单向依赖（`ArtistPanel.vue` 同时装配二者；`artist-search.js` 不 import `panel-model.js`），
各自归属一个独立问题，符合共灭。`ArtistPanel.vue:269-299` 只剩一行委托，无第二套分派；
`asHttpUrl` 只在 `artist-search.js:6` 定义、`:20` 消费一次。

**判定：N16 的“分派与投影共灭”闭合。** 但同一轮改动在组件上留下两处零调用委托，见 §6 N17。

## §4 harness 污染与范围外改动

**范围外测试文件——只改 import，不阻断。**
`D:/tmp/b09-second-r8-independent/tests/unit/web/artist-panel-model.test.js` 是 r8 冻结副本，
与当前文件 `diff -u` 的唯一差异：

```text
+import { asHttpUrl } from '../../../src/web/misc-search/artist-search.js';
 import {
-  asHttpUrl,
   buildEntries,
```

断言（`:24-25` 等）无变化，`node --test tests/unit/web/artist-panel-model.test.js` 通过。

**审核侧目录被施工方改写——观察 O1，不作本轮阻断。**

```text
$ node D:/tmp/b09-second-r8-independent 哈希比对（与工作树逐字节）
src/web/artist-panel/ArtistPanel.vue         copy=15987 work=15987 same=true copyMtime=2026-11-24T04:40:32.918+08
src/web/artist-panel/panel-model.js          copy=4683  work=4683  same=true copyMtime=2026-11-24T04:34:59.249+08
src/web/misc-search/artist-search.js         copy=4522  work=4522  same=true copyMtime=2026-11-24T04:40:31.654+08
headless.mjs                                 2887 B  SHA-256 前 16 = 24D523B55356966C  mtime 04:41:04
```

该目录是二审 r8 的候选冻结副本（`manifest.tsv` 冻结于 04:17，`ArtistPanel.vue` 当时为 19955 B）。
施工在 04:34—04:41 把新实现覆盖进副本，**基线被销毁**；`headless.mjs`（04:41 被写过）
与 r7 版本相比也不止 import／fetch（另加 `search` 注入、`measure/refresh` 桩、`B09_BASELINE_PANEL` 开关；
其中哪些属 r8 审核席、哪些属本轮整改，已无法从该目录区分）。
三个场景脚本未被改（mtime 04:21—04:25，早于整改；SHA-256 与整改单自述逐字一致：
`draft-replay 775F15F3…7076`、`name-handoff ADBDA533…49D9`、`forms 03C983CE…3FEB`）。
本轮结论**不依赖该目录**：N14 用自建 `D:/tmp/b09-r18/probe.mjs`（真实模块＋受控 fetch）复验。
影响：整改单「用二审基线复跑」的自述不可复核；若审核依赖该目录，结论可信度归零。故登记为观察（证据纪律），不并入 PASS／FAIL。

**未披露的测试面——观察 O2。**
整改单只列 `artist-search.js`、`panel-model.js`、`ArtistPanel.vue`、`525-artist-draft-restore`、
`artist-panel-model.test.js`；实际还改了 4 个 `525-*` 用例并新增 `tests/unit/web/525-search-bind.js`
（均在 `tests/unit/web/525-*` 允许面内，不构成越界）。改法是把原来从 SFC 切片取方法的替身改为
`bindSearch` 直接绑模块导出，属模块迁移的必然适配。

## §5 结构与 gate

**结构四子条（全量重判）**

- **依赖接口不依赖实现**：`artist-search.js` 只 import `../shell/store.js#setPanelSearch` 一个函数；
  `panel-model.js` 零 import；`artist-panel → misc-search` 单向（`ArtistPanel.vue:95-96`），
  `misc-search → artist-panel` 无 import 边（仅注释/端点字符串）。无深路径 import。
  但检索模块的**实际输入面是宿主对象的 12 个字段＋3 个方法**（`searchSeq/hits/uidHits/...`、
  `uidMatchIds/$nextTick/scrollToArtist`），接口未在模块内声明——观察 O3。
- **单一职责**：§3 共灭表成立；`artist-search`＝侧栏检索一个问题，`panel-model`＝行投影一个问题。
- **组合优先于继承**：`rg "\bextends\b" src/web/misc-search src/web/artist-panel src/server/misc-search`
  → exit 1（零命中）；检索模块采用宿主注入＋函数注入，未新增继承。
- **状态纪律**：`rg -n "@state-holder"` 唯一命中 `src/web/misc-search/artist-focus.js:4`；
  快照 `stateHolders=[{path:"…/artist-focus.js",line:4}]`；`artist-search.js` 无模块级 `let/var`；
  组件新增字段均为实例局部。登记与读写方一致。
- **20 KB**：`src`＋`tests` 728 件，11 扩展名 `>20000` → **COUNT=0**；最大 `tests/e2e/waterfall/waterfall.spec.js` 19992；
  B09 最大 `tests/integration/misc-search/526-batch-persist.test.js` 19912；`ArtistPanel.vue` 15987。

**gate（命令＋末行＋退出码）**

| 项 | 命令 | 实际末行 | exit |
|---|---|---|---|
| B09 定向 37 文件 | `node --test --test-timeout=60000 <37 files>` | `tests 158 / pass 158 / fail 0 / skipped 0`（2.68 s） | 0 |
| B03 侧栏回归 16 文件 | 同上 | `tests 55 / pass 55 / fail 0 / skipped 0`（2.04 s） | 0 |
| 全量 unit＋integration | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 1458 / pass 1457 / fail 0 / skipped 1` | 0 |
| 全量裸发现 | `node --test` | `tests 1572 / pass 1571 / fail 0 / skipped 1`（含 `artifacts/**` 快照副本） | 0 |
| `verify-batch-plan` | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `verify-schedule` | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `verify-batch-table B09` | `node tools/verify-batch-table.mjs B09` | `SKIP T6 无 fill.json` / `统计：（待填） 5` / `PASS BATCH-TABLE B09` | 0 |
| `verify-readers` | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1306` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r18/contract.json --seqs 522-526` | `SNAPSHOT modules=284 seq=71/5 missing=0 state=1` | 0 |

全量无 `similarity`／`waterfall` 失败；B06 并行改动未造成本轮失败。
裸发现比显式 glob 多 114 条，差额来自 `artifacts/**` 下的快照测试副本（不在 `tests/`），与整改单 1572 口径一致。

**五项最高要求表态**

1. **功能完整**：N14／N15／N16 均有本报告自跑证据；522—526 定向 158/158。
2. **模块化**：四子条通过；宿主对象接口面偏宽记 O3，跨目录放置记 O6，均不改判。
3. **禁止补丁套补丁**：`asHttpUrl` 全仓仅 `artist-search.js:6` 一处实现，旧位置已删；
   `submitSearch` 是唯一提交分派，无兼容层／旁路。
4. **禁止给不存在的东西加判定**：**FAIL**——组件残留两处零调用委托（N17，见 §6）。
5. **修改空间**：检索改动收敛在 4522 B 单模块，恢复／重试／交接共用同一入口；
   改一形态只动 `asHttpUrl`＋`submitSearch`。

## §6 阻断

**N17 · 组件残留两处零调用公开委托（最高要求 4）。未闭合。**

```text
$ rg -n "identifyByUrl\(|\.applySearch\(" src --glob '!src/web/misc-search/artist-search.js'
src/web/artist-panel/ArtistPanel.vue:276:    identifyByUrl(url) {
src/web/artist-panel/ArtistPanel.vue:277:      return search.identifyByUrl(this, url);
src/web/artist-panel/ArtistPanel.vue:286:      return search.applySearch(this, term, focusId);
```

- `identifyByUrl`（`:276-278`）：生产无调用方；`submitSearch` 内部直接调模块实现，模板／`App.vue`／
  `$refs`（全仓 0 处）均不引用。
- `applySearch`（`:285-287`）：生产无调用方；恢复／重试／交接都从模块内部走，模板不引用。
- 测试也不再消费这两个组件方法：本轮新 `tests/unit/web/525-search-bind.js:16-26` 直接绑模块导出；
  `rg "vm\.identifyByUrl" tests` → 0。`vm.applySearch` 在用例里有命中，但 `vm` 均由
  `panelOf`／`harnessOf` 的 `Object.assign(vm, bindSearch(vm, fetchImpl))` 注入
  （`525-artist-focus.test.js:35`、`525-artist-search-ownership.test.js:27`、
  `525-artist-focus-lifecycle.test.js:28`），不经过 `ArtistPanel.vue` 的方法。

这正是「不放无调用方的公开面／不为以后可能写回退」的现场：两处一行委托只为迁移前的切片测试存在，
现已无用。可复现反例即上面的 `rg` 与 `App.vue:24-32`（无 `ref`）静态证据；删掉两段后
`node --test tests/unit/web/525-*` 与 B03 回归仍应全绿（删除不改行为）。

**阻断数：1（N17）。**

## §7 观察

非阻断，按影响排序：

- **O1 · 审核侧证据目录被施工覆盖。** 见 §4：`D:/tmp/b09-second-r8-independent` 的
  `ArtistPanel.vue`／`panel-model.js`／`artist-search.js` 与工作树逐字节相同（mtime 04:34—04:40），
  `headless.mjs` 亦被改写（04:41）。基线已不可用；本轮未采信该目录。建议后续把候选副本设为只读，
  施工只准读、不准写。
- **O2 · 整改单漏列改动面。** 4 个 `525-*` 用例被适配、新增 `525-search-bind.js` 未在整改单出现。
  均在允许面内，不越界；但 I1 的「改动完备性」自述不完整。
- **O3 · 检索模块的隐式宿主契约偏宽。** `artist-search.js` 读写宿主 12 个字段＋3 个方法
  （`searchSeq/hits/uidHits/appliedTerm/focusId/identify/busy/searchError/searchNote/
  searchIntentHandled/artists/ui`、`uidMatchIds/$nextTick/scrollToArtist`），模块内无声明。
  这不是深路径 import，但换组件或改字段会无声破坏；`525-search-bind.js` 正是在复制这份契约。
  若下一轮改这里，建议把契约收敛为一个显式 `createSearchHost(...)` 或事件端口。
- **O4 · 体积余量。** 本轮 `ArtistPanel.vue` 从 19955 降到 15987，压力解除；
  `tests/integration/misc-search/526-batch-persist.test.js` 仍 19912 B（距 20000 仅 88 B），
  `tests/e2e/waterfall/waterfall.spec.js` 19992 B（8 B），后续任何加行即触发钩子，须先按功能拆分。
- **O5 · 跨目录归属。** B03 侧栏检索实现放在 `src/web/misc-search/`，`artist-panel → misc-search`
  单向 import 成立，但目录名与使用域不一致；若将来 B09 目录重排，侧栏会跟着断。
  属命名/分层债务，不改本轮判定。
- **O6 · 全量口径。** 显式 `tests/unit|integration` glob＝1458/1457/0/1；裸 `node --test`＝1572/1571/0/1，
  差额 114 条来自 `artifacts/**` 的历史快照测试副本。整改单 1572 是裸口径，两者不矛盾。
- **O7 · B09 无 `fill.json`。** `verify-batch-table B09` 仍 `SKIP T6`、`统计：（待填） 5`，
  末行 PASS；按批次收口口径属已知记账状态，不在本轮增量范围。
- **O8 · 两处组件委托删除建议。** N17 的两段删除后，`525-search-bind.js` 的绑定与全部用例不受影响；
  建议整改在删除后只跑 B09＋B03 两组即可证明无行为变化。

B09_BUILD_REVIEW: PASS 5 / FAIL 1
