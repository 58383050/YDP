# B09 施工一审增量 r19（N17 单条复核）

## §0 对象与指纹

审核对象＝执行席整改 r17（`artifacts/B09/build/report-b09-remediation-r17.md`，自述 DONE 1）后的工作树；只复核一审 r18 的 N17 及其直接影响。自述只作定位。

| 文件 | 字节 | SHA-256 | mtime（+08） |
|---|---:|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | 15808 | `A5B7A3A2A7ED861C01373C65B6FD1BF9D6B860D59E90097E09439FD82C6C68A9` | 11-24 05:02:34 |
| 同文件 r16 冻结副本 | 15987 | `18794606E6442EC2…` | 11-24 04:40:32 |

`diff -u` 对 r16 冻结副本的结果只有两段删除，无其他改动：

```text
-    identifyByUrl(url) {
-      return search.identifyByUrl(this, url);
-    },
-    applySearch(term, focusId = null) {
-      return search.applySearch(this, term, focusId);
-    },
```

**判定：改动面与 N17 目标一致（15987 → 15808，−179 B）。**

## §1 N17 闭合

**原命令复跑**

```text
$ rg -n "identifyByUrl\(|\.applySearch\(" src --glob '!src/web/misc-search/artist-search.js'
(无输出，exit 1)
$ rg -n "\$refs" src/web
(无输出，exit 1)
```

`src/web` 内这两个名字仅剩检索模块自身：`artist-search.js:20,23,56,126,135,146`（定义与内部调用），
组件、模板、`App.vue`（`App.vue:24-33` 无 `ref`）均无引用。

**保留的委托逐条有生产调用**

| 委托 | 生产调用点 |
|---|---|
| `submit` | `ArtistPanel.vue:271`（`onSubmit`） |
| `beginSearch` | `:319`（`enterException`） |
| `onFocusRequest` | `:239`（`created` 订阅） |
| `focusSingleHit` | `artist-search.js:81` `host.$nextTick(host.focusSingleHit)` |
| `clearSearch`／`retry` | 模板 `:53`／`:54` |
| `restoreSearch` | `:250`（mounted）／`:334`（leaveException） |

无残留的零调用委托；一行委托均对应真实入口。

**判定：N17 闭合。**

## §2 残留 import 与引用

自建静态检查 `D:/tmp/b09-r19/import-usage.mjs`（解析 `<script>` 的 10 条 import、25 个绑定，
在去掉 import 语句后的正文里按标识符计数）：

```text
imports: 10  bindings: 25  unused: []
tokens 4 / clearExceptionNotice 1 / getPanelUi 1 / onReviewChanged 1 / setPanelMode 3 /
setPanelPopover 4 / setPanelSearch 1 / setPanelSort 1 / setViewingArtist 1 / showExceptionNotice 1 /
buildEntries 1 / exceptionIdSet 1 / filterRows 1 / mergeSearchIds 1 / nextExceptionTarget 1 /
popoverEntry 1 / sortRows 1 / uidMatchIds 2 / PanelHeader 1 / ExceptionFilterBar 1 / PanelList 3 /
writeSelection 2 / OtherSourcesPopover 1 / onArtistFocus 1 / search 10
searchCalls: submitSearch / beginSearch / onFocusRequest / focusSingleHit / clearSearch / restoreSearch / retrySearch（7 处）
```

25 个绑定全部有使用，无未使用 import；`search` 命名空间仍有 7 个生产调用，未因删除两条委托而悬空。

**判定：无残留 import／解构变量。**

## §3 回归

| 项 | 命令 | 实际输出 | exit |
|---|---|---|---|
| 525 用例（7 文件） | `rg --files tests/unit/web -g '525-*.test.js'` → `node --test --test-timeout=60000 …` | `tests 32 / pass 32 / fail 0 / skipped 0`（0.51 s） | 0 |
| B09 定向（37 文件） | `tests/unit/misc-search`＋`tests/integration/misc-search`＋`tests/unit/web 52[2-6]-* / 525-*` | `tests 158 / pass 158 / fail 0 / skipped 0`（2.98 s） | 0 |
| B03 侧栏回归（17 文件） | `rg --files tests/unit/web -g '*artist*' -g '*panel*' -g '525-*' -g '526-*' -g 'store.test.js'` | `tests 56 / pass 56 / fail 0 / skipped 0`（1.99 s） | 0 |
| 全量 | `node --test --test-timeout=60000` | `tests 1572 / pass 1571 / fail 0 / skipped 1`（36.5 s） | 0 |
| 体积 | `src`＋`tests`，11 扩展名，`>20000` | `SCANNED=728 / COUNT=0 / MAX=19992`（e2e waterfall） | — |

全量与整改前 `1572/1571/0/1` 逐字一致；下载域本轮无失败，无需单跑复验。
四校验器同轮复核：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、
`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1306`（均 exit 0）。

## §4 改动面与审核资产

**改动面扫描**（`src`＋`tests`，mtime ≥ 2026-11-24 04:50）：

```text
2026-11-24T05:02:34.685+08  15808  src/web/artist-panel/ArtistPanel.vue
COUNT=1
```

只有该组件发生变化；`artist-search.js`／`panel-model.js`／全部用例字节未动（与 r18 指纹一致：
`artist-search.js 4522 / 5D9205E9…`、`panel-model.js 4683 / 9ED2A465…`）。

**审核资产 O1 复核**（r18 登记的污染目录）：

```text
15987  18794606E6442EC2  2026-11-23T20:40:32.918Z  D:/tmp/b09-second-r8-independent/src/web/artist-panel/ArtistPanel.vue
 2887  24D523B55356966C  2026-11-23T20:41:04.245Z  D:/tmp/b09-second-r8-independent/headless.mjs
 9373  80C6A2476420D7E6  2026-11-23T20:17:10.545Z  D:/tmp/b09-second-r8-independent/manifest.tsv
```

三件 mtime 与 r18 记录逐字相同（04:40:32／04:41:04／04:17:10），本轮**未再写入**审核资产；
整改单「未写入」的自述成立。但该目录仍保留 r16 覆盖后的新实现（基线不可用），O1 作为历史观察继续挂账。

## §5 结构四子条与五项表态

**四子条（按当前文件重判，仅覆盖本轮改动面）**

- **依赖接口**：本轮只删组件方法，import 面未变。`artist-panel → misc-search` 仍是
  `ArtistPanel.vue:95-96` 两条单向 import；`artist-search.js` 只 import `store.js#setPanelSearch`；
  `misc-search → artist-panel` 无 import 边。无新增深引用。
- **单一职责**：删除的两条委托不属于任何独立问题，删除后组件只剩「UI 装配＋有真实入口的委托」；
  检索仍由 `artist-search.js` 单一模块承载，共灭关系不变（r18 §3）。
- **组合优先**：`rg "\bextends\b"` 于四目录 exit 1（零命中）；无新增继承，仍为函数注入。
- **状态纪律**：`rg "@state-holder"` 唯一命中 `artist-focus.js:4`；快照
  `SNAPSHOT modules=284 seq=71/5 missing=0 state=1`，`stateHolders` 仅该件；
  `artist-search.js` 无模块级 `let/var`；组件未新增字段。
- **20 KB**：`COUNT=0`；`ArtistPanel.vue` 15808 B（余量 4192 B）。

**五项**

1. **功能完整**：N17 原反例零命中；525／B09／B03／全量四组 0 fail，522—526 覆盖未丢。
2. **模块化**：四子条通过；r18 的宿主契约偏宽（O2）与跨目录放置（O3）仍为观察，不因本轮删除而恶化。
3. **禁止补丁套补丁**：两处公开面直接删除，未留空壳／转发／注释版；`submitSearch` 仍是唯一分派。
4. **禁止给不存在的东西加判定**：r18 的唯一阻断已清除；本轮未新增判定、校验或回退分支。
5. **修改空间**：只删不改语义，−179 B；检索改动面仍集中在 4522 B 单模块与其 7 个委托。

**判定：PASS 5 / FAIL 0。**

## §6 观察

均为非阻断、既有挂账：

- **O1 · 审核资产历史污染未复原。** 见 §4：目录仍是 r16 覆盖后的版本，无法作为 r8 基线使用；
  本轮未新增写入。建议把该目录转只读或改名归档，避免再次被施工写入。
- **O2 · 检索模块宿主契约偏宽。** `artist-search.js` 读写组件 12 个字段＋3 个方法，模块内无显式声明；
  `525-search-bind.js` 是这份契约的测试复制。本轮未改；若后续重构，建议收敛为显式 host 端口。
- **O3 · 跨目录归属。** B03 侧栏检索实现位于 `src/web/misc-search/`，依赖方向正确但目录名与使用域不一致。
- **O4 · 体积余量。** `526-batch-persist.test.js` 19912 B、`waterfall.spec.js` 19992 B，后续任何加行先拆分。
- **O5 · B09 无 `fill.json`。** `verify-batch-table B09` 仍 `SKIP T6`、`统计：（待填） 5`，末行 PASS。

B09_BUILD_REVIEW: PASS 5 / FAIL 0
