# B09 施工一审增量 r16

## §0 审核对象与指纹

审核对象＝二审 r7 判出的 N11／N12 整改（`artifacts/B09/build/report-b09-remediation-r14.md` 自述 `DONE 2 / PARTIAL 0`，只作线索），以及新交付的入口全表 `artifacts/B09/build/entry-table-r14.md`。上一轮一审＝`artifacts/B09/review/B09-build-first-r15.md`（`PASS 4 / FAIL 0`，只覆盖 N10）。

实测指纹（SHA-256 前 16 位）：

| 字节 | SHA-256 前 16 | mtime | 文件 |
|---:|---|---|---|
| 19934 | `B43FCCF1318837CC` | 11-24 03:22:43 | `src/web/artist-panel/ArtistPanel.vue` |
| 5759 | `6690EA1E7C974506` | 11-09 19:49:56 | `src/web/artist-panel/PanelHeader.vue`（未改） |
| 4357 | `D554DD2FB107199E` | 11-24 03:21:22 | `tests/unit/web/525-artist-entry-ownership.test.js`（新增） |
| 6785 | `12979BA234D990FA` | 11-24 03:25:16 | `tests/unit/web/525-artist-focus.test.js` |
| 4049 | `9DDEA574CC014B95` | 11-24 03:25:17 | `tests/unit/web/525-artist-focus-lifecycle.test.js` |
| 5308 | `80DB5E9C6DF4A31B` | 11-24 03:25:19 | `tests/unit/web/525-artist-search-ownership.test.js` |

`src/server/misc-search/**`、`src/shared/**`、`src/web/misc-search/**` 本轮无改动；`src/web/artist-panel/` 只有 `ArtistPanel.vue` 有今日新 mtime。03:25 的三份既有用例是同一整改完成前的配套改动，均实跑通过。

并行会话在 03:32—03:47 改动了 `src/server/download/**`、`src/server/crawl/{repository,engine}.js` 与下载用例（B06 面），晚于本单改动。全量首跑的两条瞬时失败均落在该面，单跑及第二次全量已绿，详见 §1.6。

## §1 逐条实测

### 1.1 N11 · 关闭态点击未登记画师（闭合）

实现链：

- `src/web/misc-search/open-artist.js:9-16`：一次规范化 `term`，写既有会话态后经 `requestArtistFocus` 发布点击请求。
- `src/web/artist-panel/ArtistPanel.vue:239-240`：侧栏经公开订阅面接收请求。
- `ArtistPanel.vue:313-316`：`onFocusRequest` 先置 `searchIntentHandled=true`，再执行本次检索。
- `ArtistPanel.vue:390-397`：`restoreSearch` 先消费该标记并返回，不再按 `focusId===null` 猜「是否已处理」。

自跑 `node D:/tmp/b09-r16/probe.mjs`（真实 Vue 2 调度、真实 `openArtistTarget`／订阅表、可控 fetch）原始输出：

```text
n11a.urls ["/api/artist-panel?q=Y%3A999"]
n11a.afterMountRestore {"term":"Y:999","focusId":null,"hits":null,"err":"","busy":true,"seq":1,"handled":false,"identify":null,"uiTerm":"Y:999"}
n11a.afterSuccess {"term":"Y:999","focusId":null,"hits":[2],"err":"","busy":false,"seq":1,"handled":false,"identify":null,"uiTerm":"Y:999"}
n11b.count 1
n11b.afterFailure {"term":"Y:999","focusId":null,"hits":[],"err":"检索失败，请重试","busy":false,"seq":1,"handled":false,"identify":null,"uiTerm":"Y:999"}
n11c.urls ["/api/artist-panel?q=Y%3A111"]
n11d.urls ["/api/artist-panel?q=Y%3A999"]
n11d.state {"term":"Y:999","focusId":null,"hits":null,"err":"","busy":true,"seq":1,"handled":true,"identify":null,"uiTerm":"Y:999"}
n11e.urls ["/api/artist-panel?q=Y%3A888"]
```

关闭态单击只出一条相同请求；成功与失败都只作用于该次检索；已开面板点击只出一条；纯挂载恢复仍按会话词恢复。用例 `tests/unit/web/525-artist-entry-ownership.test.js` 的同名三条 `3/3` 通过。**N11 闭合。**

### 1.2 N12 · URL 识别与检索共用归属（原反例闭合）

实现链：

- `ArtistPanel.vue:278-307`：`identifyByUrl` 进入即 `beginSearch()`；成功、失败、忙态收尾均按本次 `seq` 守卫。
- `ArtistPanel.vue:310-312`：`beginSearch()` 是唯一递增点。
- `ArtistPanel.vue:317-352`：普通检索使用同一 `beginSearch()`，响应、错误、忙态同样按 `seq` 守卫。

自跑探针原始输出：

```text
n12a.afterEmpty {"term":"","focusId":null,"hits":null,"err":"","busy":false,"seq":2,"handled":false,"identify":null,"uiTerm":""}
n12a.afterOldUrlSuccess {"term":"","focusId":null,"hits":null,"err":"","busy":false,"seq":2,"handled":false,"identify":null,"uiTerm":""}
n12b.urls ["/api/identify","/api/artist-panel?q=Y%3A888"]
n12b.after {"term":"Y:888","focusId":null,"hits":[2],"err":"","busy":false,"seq":2,"handled":false,"identify":null,"uiTerm":""}
n12c.after {"term":"Y:888","focusId":null,"hits":[2],"err":"","busy":false,"seq":2,"handled":false,"identify":null,"uiTerm":""}
n12d.after {"term":"Y:888","focusId":null,"hits":[],"err":"检索失败，请重试","busy":false,"seq":2,"handled":false,"identify":null,"uiTerm":""}
n12e.after {"term":"Y:888","focusId":null,"hits":[],"err":"检索失败，请重试","busy":false,"seq":2,"handled":false,"identify":null,"uiTerm":""}
```

空词取消后旧 URL 成功不写 `identify`；并发时旧 URL 失败不写 `busy`／`error`，也不覆盖新检索错误。**N12 原反例闭合。**

### 1.3 N13 · URL 识别失败后「重试」走错提交形态（新增阻断）

同一探针继续执行 URL 失败后的现有重试入口：

```text
n12f.afterUrlFailure {"term":"https://example.com/artworks/1","focusId":null,"hits":null,"err":"识别失败，请重试","busy":false,"seq":1,"handled":false,"identify":null,"uiTerm":""}
n12f.retry {"before":1,"after":2,"urls":["/api/artist-panel?q=https%3A%2F%2Fexample.com%2Fartworks%2F1"],"state":{"term":"https://example.com/artworks/1","focusId":null,"hits":null,"err":"","busy":true,"seq":2,"handled":false,"identify":null,"uiTerm":""}}
```

用户点的是失败空态中的「重试」（`EmptyState.vue:17-18`，`ArtistPanel.vue:54` 接 `retry`）。实际 `ArtistPanel.vue:398-400` 只看 `searchError !== ''`，随后一律 `applySearch(appliedTerm)`；而 URL 失败后 `appliedTerm` 是 URL，于是发出 `GET /api/artist-panel?q=<URL>`，把「主页链接识别」改成「按名称检索该 URL 字符串」。本次重试重新占用了同一 `seq`，但提交形态由 `onSubmit:271-276` 的 `asHttpUrl` 分支决定，重试没有消费这个分支，形成第二处「如何提交当前词」的判定。

G-CAND-526 原件（`G_CURRENT_EFFECTIVE_CLEAN.json:4607`）明确要求保持既有「名称／UID／PID／YID／链接查找」能力；链接查找失败后的用户重试不能退化成名称检索。**N13 计入 FAIL。**

### 1.4 入口全表核对

`artifacts/B09/build/entry-table-r14.md` 列 **10 个检索入口＋5 类非检索写点**。自跑：

```text
rg -n "busy|searchError|searchSeq|appliedTerm|identify|focused|focusId" src/web/artist-panel src/web/misc-search
→ 75 行命中，7 个文件
   ArtistPanel.vue 48；PanelHeader.vue 6；PanelList.vue 5；
   SearchCandidates.vue 4；SourceManagerModal.vue 4；panel-model.js 1；MiscSearchPage.vue 7
```

逐命中对照结论：

- 点击发布／已开面板点击／关闭态挂载恢复：表 #1、#2 覆盖。
- URL 提交：表 #3 覆盖；普通检索、空词、清空、重试、异常筛选：表 #4—#9 覆盖。
- `onInput` 清提示、勾选保存失败、候选确认清 `identify`：表「非检索写点」覆盖。
- `PanelHeader.vue` 的 6 处含本地焦点与 emit，非检索状态；`PanelList`／`SearchCandidates`／`SourceManagerModal`／`MiscSearchPage` 的 `busy` 均为各自本地状态；`panel-model.js` 为提交形态注释。

没有发现表外独立的检索入口或状态写点。**但**表 #7「重试：按当前词/目标重新 `applySearch`」把 URL 形态错误计为已收敛；该行为反例即 §1.3 的 N13。表是完整的「入口清单」，不是正确的「入口保障表」。

### 1.5 归属单一性与副作用

`rg -n "searchSeq" src tests` 的源码命中仍只有：

```text
ArtistPanel.vue:122  searchSeq: 0
ArtistPanel.vue:279  const seq = this.beginSearch();
ArtistPanel.vue:295  if (seq !== this.searchSeq) return;
ArtistPanel.vue:303  if (seq !== this.searchSeq) return;
ArtistPanel.vue:307  if (seq === this.searchSeq) this.busy = false;
ArtistPanel.vue:311  return ++this.searchSeq;
ArtistPanel.vue:319  const seq = this.beginSearch();
ArtistPanel.vue:337/342/347  if (seq !== this.searchSeq) return;
ArtistPanel.vue:352  if (seq === this.searchSeq) this.busy = false;
ArtistPanel.vue:427  this.beginSearch();
```

递增只有 `:311` 一处；`identifyByUrl`、`applySearch`、`enterException`、清空、重试全部消费该来源。`searchIntentHandled` 是组件实例上的单写单读挂载去重标记，不是第二套响应归属。

副作用探针：

```text
side.clearImmediate {"term":"Y:777","focusId":2,"hits":[2],"err":"","busy":false,"seq":3}
side.three {"urls":["/api/artist-panel?q=Y%3A111","/api/artist-panel?q=Y%3A777","/api/artist-panel?q=Y%3A333"],"state":{"term":"Y:333","focusId":3,"hits":[3],"err":"","busy":false,"seq":3}}
side.unmountSearch {"term":"","focusId":null,"hits":null,"err":"","busy":false,"seq":2}
side.unmountUrl {"term":"","focusId":null,"hits":null,"err":"","busy":false,"seq":2}
```

清空后立即再检索、连续三次切换目标、URL 与检索并发、卸载后晚到，均无旧结果回写或残留忙态。**除 N13 外，副作用面通过。**

### 1.6 回归与 gate

| 项 | 命令 | 末行／实数 | exit |
|---|---|---|---|
| B03 侧栏回归（14 文件） | `node --test --test-timeout=60000 @files` | `tests 48 / pass 48 / fail 0 / skipped 0` | 0 |
| B09 定向（35 文件） | `rg --files tests \| rg '52[2-6]'` 后 `node --test` | `tests 151 / pass 151 / fail 0 / skipped 0` | 0 |
| N11／N12 新用例 | `node --test tests/unit/web/525-artist-entry-ownership.test.js` | `tests 3 / pass 3 / fail 0` | 0 |
| 全量 unit＋integration（首跑） | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 1442 / pass 1439 / fail 2 / skipped 1` | 1 |
| 两条失败单独复跑 | `gates-flow.test.js`／`719-crawl-terminates.test.js` | `8/8`、`2/2` 全过 | 0 |
| 全量 unit＋integration（复跑） | 同上 | `tests 1445 / pass 1444 / fail 0 / skipped 1` | 0 |
| 单文件体积（11 扩展名，`src`＋`tests`） | node 递归扫描 `>20000` | `COUNT=0`；MAX 19992 `tests/e2e/waterfall/waterfall.spec.js`（非 B09） | — |
| `verify-batch-plan` | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `verify-schedule` | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `verify-batch-table B09` | `node tools/verify-batch-table.mjs B09` | `SKIP T6 无 fill.json`／`统计：（待填） 5`／`PASS BATCH-TABLE B09` | 0 |
| `verify-readers` | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1296` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r16/contract.json --seqs 522-526` | `SNAPSHOT modules=278 seq=70/5 missing=0 state=1` | 0 |

全量首跑两条失败分别来自并行 B06 面 `crawl/repository`、`crawl/engine` 的瞬时施工状态；单跑及复跑均全绿，不归 B09。

## §2 新增缺陷

**N13 · 链接识别失败后的重试错路由（阻断）。** 反例见 §1.3：`POST /api/identify` 失败后点唯一可见的「重试」，发出 `GET /api/artist-panel?q=https%3A%2F%2Fexample.com%2Fartworks%2F1`。I1（改动完备性）：本轮把 URL 识别纳入统一归属，但入口表 #7 的重试仍未按提交形态分派；I3（消费端反证）：`EmptyState.vue:17-18` 是真实生产消费者，`ArtistPanel.vue:398-400` 是真实执行点。该缺陷不否定 N11／N12 原反例的闭合，但使 525 既有「链接查找」在失败恢复路径上不完整。

其余本轮检查未发现新的阻断。

## §3 结构四条与五条最高要求

### 3.1 结构四条（全量重判）

1. **依赖接口不依赖实现：PASS。** 本轮未新增 import；`ArtistPanel.vue` 只消费 `artist-focus.js` 的公开 `onArtistFocus`，未读其内部 Set。`artist-panel → misc-search/artist-focus` 的跨目录依赖仍是既有观察（见 §3.3 O2），不是本轮新增。
2. **单一职责（共灭）：PASS。** 移走「入口检索归属」→ `beginSearch`、URL／文本两条请求的四处守卫、清空与异常筛选的序号推进一起失效；移走「挂载意图去重」→ `searchIntentHandled` 的写 `:314`、读 `:392` 与关闭态单击用例一起失效；都不牵动列表排序、选择、来源浮层。`retry` 的 URL 分派缺口是同一「提交形态」职责的遗漏，不是第二个独立模块。
3. **组合优先于继承：PASS。** `rg -n "\bextends\b" src/web/artist-panel src/web/misc-search src/server/misc-search src/server/wiring/misc-search.js` 零命中。
4. **状态纪律：PASS。** `rg -n "@state-holder"` 唯一命中 `src/web/misc-search/artist-focus.js:4`；快照 `state=1` 且 `stateHolders=[artist-focus.js:4]`。`searchSeq`、`searchIntentHandled`、`busy`、`appliedTerm` 均为 `ArtistPanel.vue` 的组件实例字段。**20 KB：** `COUNT=0`，`ArtistPanel.vue` 19934 B（余量 66 B）。

### 3.2 五条最高要求逐条表态

1. **功能完整：FAIL。** N11、N12 原反例均有可运行证据；但 525 的链接查找失败后无法用同一能力重试（N13），G-CAND-526 所继承的「名称／UID／PID／YID／链接查找」恢复路径不完整。
2. **模块化：PASS。** 四子条见 §3.1；领域用例 `tests/unit/misc-search`、`tests/integration/misc-search` 与侧栏方法级测试均可脱离 UI 实跑。
3. **禁止补丁套补丁：FAIL。** 「一个已提交词如何再次提交」仍由 `onSubmit` 的 `asHttpUrl` 分派与 `retry` 的文本专用假设两处表示；N13 是同一业务规则的第二语义。
4. **禁止给不存在的东西加判定：PASS。** `searchIntentHandled` 有真实写者与真实消费者；新增序号守卫覆盖可达的取消／并发／卸载场景；无新增无调用方公开面或「以后可能」回退。
5. **必须留下良好的修改空间：PASS（带 N13 修复约束）。** 序号、入口清单和重试都集中在 `ArtistPanel.vue` 的检索方法区；修复 N13 应让 `retry` 复用 `onSubmit` 的提交形态分派或抽出一处「提交当前失败请求」函数，不得再新增第三套 URL 判定。

### 3.3 观察（非阻断）

- **O1 体积余量：** `ArtistPanel.vue` 19934 B，距 20000 只剩 66 B；后续任何功能加行都必须先按功能边界拆分，不能继续压注释腾字节。
- **O2 跨目录依赖：** `ArtistPanel.vue:100` 从 `../misc-search/artist-focus.js` 取公开订阅函数，维持 r12 起的纪律观察；该文件零 import、无深引用、无循环，快照已登记状态持有者。
- **O3 全量并行噪声：** 首跑两条 B06 瞬时失败已由单跑和复跑澄清；本单最终以 `1445 / 1444 / 0 / 1` 为准。
- **O4 批次表：** B09 仍 `SKIP T6 无 fill.json`（`统计：（待填） 5`），按收口判据第一段不阻断。
- **O5 操作披露：** 探针、全量输出与快照只在 `D:/tmp/b09-r16/`；工作树本轮只写本报告。未跑构建、e2e／Playwright、`npm test`、`git status`／`git diff` 全树。

B09_BUILD_REVIEW: PASS 6 / FAIL 1
