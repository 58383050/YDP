# B04 M5 施工一审 r9（续同一审核会话，复核整改 r8）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮结论：`FINAL: FAIL/2`。产品侧 0 缺陷（r8 的三条 `out` 全部真关闭，受影响面重判 `out + partial = 0`）；两条阻断均为记账／证据索引缺陷（R9-E01、R9-E02），不涉及产品行为。**

---

## 一、候选哈希（开工前／收工后，须相等）

```
开工前：FILES=351  TOTAL_BYTES=2537908  MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
收工后：FILES=351  TOTAL_BYTES=2537908  MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
```

- 计算脚本 `D:/tmp/r8-hastree.cjs`（每文件 sha256 前 16 hex + 字节 + 路径，再对拼接结果取 sha256）。
- 与 r8 基线（`2534433 B / c166f211…`）相差 `+3475 B`，恰为本轮 4 个文件改动所致，非污染。
- 本轮工作区只读复核（两侧对）：
  - `find src tests -newermt "2026-11-14 14:00"` → **4 个文件**：`src/web/dashboard/ResultsPage.vue`(15:20)、`src/web/dashboard/BatchKpiCards.vue`(15:20)、`tests/e2e/dashboard/results-kpi.spec.js`(15:20)、`tests/e2e/dashboard/results-toasts.spec.js`(15:07)。
  - `artifacts/B04/m5-seq-table.md` mtime 14:03（E03 修正，早于本轮源改动）。
  - 与整改交付声明的改动面**完全一致**，无越界改动。

---

## 二、必判 1 — 三条 `out` 逐条判定

### E01（411-01／411-02／411-11）→ **关闭**

**自跑（不引用交付方数字）**

```
$ npx playwright test tests/e2e/dashboard/results-toasts.spec.js --project=chromium --reporter=line
  11 passed (36.2s)      PIPE_EXIT=0
```

**逐条核**

| 核查点 | 结论 | 证据 |
|---|---|---|
| `clearToasts()` 是唯一清除实现 | 成立 | `ResultsPage.vue:270-273` 是 `src/web/dashboard/` 内**唯一**同时出现 `timers.clear()` 与 `toasts = []` 的位置（`grep -rn "toasts = \[\]\|timers.clear()" src/web/dashboard/` 仅 2 命中，同属该方法） |
| `beforeDestroy` 与 `onVisibility` 共用它（无内联两份） | 成立 | 调用方 2 处：`ResultsPage.vue:156`（`beforeDestroy`）、`:367`（`onVisibility` hidden 分支）；`grep -rn clearToasts src tests` = 3 命中（1 定义 + 2 调用） |
| `hidden` 分支先于悬停／滚动暂停生效 | 成立 | `:365-368` 先判 hidden 即 `clearToasts()`；`useToastTimers.js:106-113` 的 `clear()` 遍历 `entries` 逐个 `remove` 并 `activeReasons.clear()`，被 `pause(…,'hover')` 挂起的条目同样被移除。用例先 `hover()` 再置 hidden，断言 `toHaveCount(0)` 通过 |
| 返回 `visible` 不恢复、监听仍活 | 成立 | `:370` visible 只 `load({ background: true })`；`clearToasts()` 不动 `knownArtists`，故 `syncToasts`（`:239-254`）不会把旧提示当新增。用例在 visible 后断言 0，再制造新事件断言 1 条 + 文案「新画师3」 |
| 新用例真的造出 `hidden` 状态 | 成立 | `results-toasts.spec.js:234-235`：`Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>s})` + `dispatchEvent(new Event('visibilitychange'))`。未用 `page.reload()`、未切页签、未 CSS 隐藏 |
| 未把 `beforeDestroy` 的清除删掉改由 hidden 兼任 | 成立 | `:154-159` 仍在，`:156` 调 `clearToasts()`；hidden 分支是**新增**的第二条入口，不是替代 |
| 红态是同 spec 同命令的真红 | 成立 | `evidence/m5-r8-e01-before.txt`：`results-toasts.spec.js:226` 用例在 `:240` 失败 `Expected: 0 / Received: 2`，`PLAYWRIGHT_EXIT=1`；断言是行为断言，未被删改 |

**判定：关闭。**（非表面关闭：`clearToasts` 有 2 个真实调用方、hidden 分支可达、红态为真实失败）

### E02（452-09／454-08）→ **关闭**

**自跑**

```
$ npx playwright test tests/e2e/dashboard/results-kpi.spec.js --project=chromium --reporter=line
  10 passed (7.4s)       PIPE_EXIT=0
```

**逐条核**

| 核查点 | 结论 | 证据 |
|---|---|---|
| 外框声明**真的**从 `.bkc` 迁到 `.bkc__cards` | 成立 | `BatchKpiCards.vue:116-119`（`.bkc__cards { border / border-radius / overflow }`）；`grep -c "^\.bkc {"` = **0**，`.bkc` 已无任何 CSS 规则，不存在「两处都画框」 |
| 不是负 margin／绝对定位／box-shadow 伪装 | 成立 | `.bkc__cards` 与 `.bkc__verified` 均为正常流块级兄弟（模板 `:13` / `:18`），`results-kpi.spec.js:216` 用 `getBoundingClientRect()` 实测 `verifiedTop >= cardsBottom - 0.5`；CSS 内无 `margin-`、`position:`、`box-shadow` |
| `.bkc__verified` 无 `border-top`／无分隔线／无位移 hack | 成立 | `:139-145` 仅 `text-align/font-size/opacity/padding`；用例断言 `verifiedBorderTop === '0px'` |
| 内线（竖线／窄屏横线）、宽屏 1:1:1、零间距、圆角未变 | 成立 | `:128-130`（竖线 1px）、`:132-138`（窄屏 `column` + `border-top`、`border-left:0`）、`:121`（`gap: 0`）、`:123-126`（`flex: 1 1 0`）；`border-radius` 仍只在外框一处 |
| 红态真红 | 成立 | `evidence/m5-r8-e02-before.txt`：`results-kpi.spec.js:233` `cardsBorderTop Expected "1px" / Received "0px"`，`PLAYWRIGHT_EXIT=1` |

**「`:180` 换选择器」等价性裁决 → 等价（不构成削弱）**

`results-kpi.spec.js:180` 由 `const section = page.getByTestId('batch-kpi')` 改为 `const frame = page.getByTestId('batch-kpi').locator('.bkc__cards')`。裁决为**等价改写**，理由四条：

1. **被断言对象就是外框本体。** 该用例（452/453/454/455）验的数值是 `borderTop/Left/Right/BottomWidth`、`borderTopLeftRadius`、`borderTopColor`——这些属性的承载元素在本轮按 452-09 从 `section.bkc` 迁到 `.bkc__cards`。断言对象随外框本体迁移，验的仍是同一圈框。
2. **断言值与语义一字未改。** `['1px','1px','1px','1px']`、`6px`、`shade(outer) < shade(divider)` 全部保留（`:192-193`、`:210-212`），未放宽、未改成 `toBeTruthy`、未加条件包裹。
3. **原断言不含 DOM 位置／`__vue__` 语义。** 它只读 `getComputedStyle`，不校验元素身份、层级或组件实例；换成「承载该外框的元素」不改变它要证明的命题。
4. **「双框」不会被漏检。** 新用例 `:216` 同时断言 `sectionBorderTop === '0px'`，若实现把框留在 `section` 或两处都画，该断言失败。两个用例合起来比原单条更强。

因此不属于「为迁就实现而放宽断言」。

### E03（seq 430 记账锚点）→ **关闭**

- `artifacts/B04/m5-seq-table.md` seq 430 行 loc = `` `src/web/dashboard/ResultsPage.vue:17（rp__scroll 滚动容器）` ``。
- `ResultsPage.vue:17` 实为 `<div ref="scroller" class="rp__scroll" data-testid="results-scroll">`，`:16` 是根 div 属性闭合 `>`。**锚点正确。**
- 该文件 mtime 14:03，早于本轮源改动；行数 121、唯一 121、状态列 121 行全 `in`，集合与义务表 121 seq 完全相同（`ONLY_TABLE=` 空、`ONLY_OB=` 空）。
- **但**：本轮整改改了 `ResultsPage.vue` 行数，seq 表内其余 30 个 `ResultsPage.vue` 锚点未同步 → 见 R9-E02（阻断）。

---

## 三、必判 2 — 受影响面义务行重判（387 行，逐行，无抽样）

### 3.1 受影响行的取法（脚本可复算）

从 `artifacts/B04/m5-obligation-verdict-r8.md` 的 2052 行里取满足任一条件的行（脚本 `D:/tmp/r9-affected2.cjs`）：

1. `seq ∈ {411, 452, 454}`（含 `411-01/02/11`、`452-09`、`454-08`）；
2. 证据列含 `ResultsPage.vue` 或 `BatchKpiCards.vue`；
3. 当时判 `非义务` 且理由属 `G428`／`G473`／外框／不可见／最小化／切应用（即 r8 观察项 O-02 登记的 `411-02、430-21、431-30、441-14` 类）。

结果：**387 行**（`SELECTED=387`），分布 `in=365 / out=3 / 非义务=19`。

### 3.2 重判方法（不沿用旧指针）

- 逐个打开 `ResultsPage.vue`（374 行）与 `BatchKpiCards.vue`（147 行），按**当前**行号重核。
- 本轮整改在 `ResultsPage.vue` 造成两处位移，实测映射为：`157 ≤ 旧行 ≤ 267 → 新行 = 旧行 − 1`；`旧行 ≥ 268 → 新行 = 旧行 + 5`；两处特例：旧 `264-268`（`removeToast` 收尾）→ `263-267`、旧 `359-361`（`onVisibility`）→ `364-371`（hidden 分支新增 6 行）。
- 每条 `in` 的证据都重新落到当前文件的具体行；凡旧指针落在 `locate` 尾部、`clearSearch`、`clearToasts` 等**不属于该义务**的位置，一律改指正确行（例：`349-01` 旧 `295-299` 实为 `locate` 尾部 → 现 `300-304` `onSearch`；`349-03/356-04/356-05` 旧 `300-304` 标为 onSearch、实为 `clearSearch` → 现 `305-309`）。
- 三条 `out` 的重判依据见下：

| itemId | r8 | r9 | 新证据 |
|---|---|---|---|
| 411-01 | out | **in** | `ResultsPage.vue:364-371`（hidden→`clearToasts`；visible→`load`）＋ `:154-159`（`beforeDestroy` 同一清除）；`results-toasts.spec.js:226` |
| 452-09 | out | **in** | `BatchKpiCards.vue:13-18`（`.bkc__cards` 只包三卡、`.bkc__verified` 为其后兄弟）＋ `:116-119`（框在容器）＋ `:139-145`（辅助行无边框）；`results-kpi.spec.js:216` |
| 454-08 | out | **in** | 同上；`results-kpi.spec.js:216` |

### 3.3 新总分布

```
ROWS=2052  in=1058  partial=0  out=0  非义务=994
```

- 复算命令：`node D:/tmp/r9-table.cjs`（受影响 387 行，输出 `ROWS=387 in=368 非义务=19`）＋ `node -e` 汇总（r8 全表 1055/3/994 减去受影响面的 365/3/19，再加回 368/0/19）。
- 受影响面重判结果：**368 `in` + 19 `非义务`，`partial = 0`、`out = 0`**。

### 3.4 未受影响行沿用 r8：N 的算法

```
N = 2052（r8 全表） − 387（本轮受影响面） = 1665 行
```

这 1665 行**逐字沿用 r8 判定**，本轮未改；其证据可核性另按「四、抽查」与「五、R9-E01」处理。

### 3.5 受影响行重判表（387 行，顺序同义务表）

| itemId | seq | 新判 | 证据（文件:行／用例） | 理由 |
|---|---|---|---|---|
| 341-01 | 341 | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25、tests/integration/crawl/results-routes.test.js:20 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 341-03 | 341 | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25、tests/integration/crawl/results-routes.test.js:20 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 341-12 | 341 | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25、tests/integration/crawl/results-routes.test.js:20 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 341-14 | 341 | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25、tests/integration/crawl/results-routes.test.js:20 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 342-01 | 342 | in | src/web/dashboard/ResultsPage.vue:47-56（ResultsArtistGroups 在总览之下）；tests/e2e/dashboard/results-artist-groups.spec.js:25、tests/integration/crawl/results-routes.test.js:20 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 342-10 | 342 | in | src/web/dashboard/ResultsPage.vue:47-56（ResultsArtistGroups 在总览之下）；tests/e2e/dashboard/results-artist-groups.spec.js:25、tests/integration/crawl/results-routes.test.js:20 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 344-01 | 344 | in | src/web/dashboard/ResultsPage.vue:346-351（toggleArtist 只增删自身）；tests/e2e/dashboard/results-artist-groups.spec.js:51 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 344-03 | 344 | in | src/web/dashboard/ResultsPage.vue:346-351（toggleArtist 只增删自身）；tests/e2e/dashboard/results-artist-groups.spec.js:51 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 345-01 | 345 | in | src/web/dashboard/ResultsPage.vue:346-351（splice 只移除该 artistId）；tests/e2e/dashboard/results-artist-groups.spec.js:51 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 345-03 | 345 | in | src/web/dashboard/ResultsPage.vue:346-351（splice 只移除该 artistId）；tests/e2e/dashboard/results-artist-groups.spec.js:51 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 345-06 | 345 | in | src/web/dashboard/ResultsPage.vue:346-351（splice 只移除该 artistId）；tests/e2e/dashboard/results-artist-groups.spec.js:51 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 348-01 | 348 | in | src/web/dashboard/ResultsPage.vue:22,32-39（成果页专用 ResultsSearchBar，仅本页挂载）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 348-02 | 348 | in | src/web/dashboard/ResultsPage.vue:22,32-39（成果页专用 ResultsSearchBar，仅本页挂载）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 348-07 | 348 | in | src/web/dashboard/ResultsPage.vue:136-139,42-45（无匹配→空态＋清空入口，不构造虚假成果）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 349-01 | 349 | in | src/web/dashboard/ResultsPage.vue:300-304（@input 即时 onSearch→load，无回车/按钮）；tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 349-03 | 349 | in | src/web/dashboard/ResultsPage.vue:305-309（clearSearch 即时恢复）；tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 351-09 | 351 | in | src/web/dashboard/ResultsPage.vue:300-309（即时筛选/清空恢复）；tests/unit/server/search-match.test.js:24、tests/integration/crawl/results-routes.test.js:55 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 353-08 | 353 | in | src/web/dashboard/ResultsPage.vue:300-309（即时筛选/清空恢复）；tests/unit/server/search-match.test.js:17、tests/integration/crawl/results-routes.test.js:55 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 356-01 | 356 | in | src/web/dashboard/ResultsPage.vue:42-45（results-search-empty：明确空态＋results-empty-clear）；tests/e2e/dashboard/results-search.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 356-03 | 356 | in | src/web/dashboard/ResultsPage.vue:42-45（results-search-empty：明确空态＋results-empty-clear）；tests/e2e/dashboard/results-search.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 356-04 | 356 | in | src/web/dashboard/ResultsPage.vue:305-309（clearSearch 即时恢复）；tests/e2e/dashboard/results-search.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 356-05 | 356 | in | src/web/dashboard/ResultsPage.vue:305-309（clearSearch 即时恢复）；tests/e2e/dashboard/results-search.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 357-01 | 357 | in | src/web/dashboard/ResultsPage.vue:18-30（总览→rp__toolbar（搜索）；tests/e2e/dashboard/results-search.spec.js:18 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 357-02 | 357 | in | src/web/dashboard/ResultsPage.vue:18-30（总览→rp__toolbar（搜索）；tests/e2e/dashboard/results-search.spec.js:18 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 357-06 | 357 | in | src/web/dashboard/ResultsPage.vue:21-22（独占一行、位于分组之前）；tests/e2e/dashboard/results-search.spec.js:18 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-01 | 358 | in | src/web/dashboard/ResultsPage.vue:21（v-scroll-visibility=getScrollContainer）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-05 | 358 | in | src/web/dashboard/ResultsPage.vue:22（:value="ui.q"，搜索词存会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-06 | 358 | in | src/web/dashboard/ResultsPage.vue:22（:value="ui.q"，搜索词存会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-07 | 358 | in | src/web/dashboard/ResultsPage.vue:21（只作用于 rp__toolbar，不动分组/总览/页签）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-10 | 358 | in | src/web/dashboard/ResultsPage.vue:21（v-scroll-visibility=getScrollContainer）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-12 | 358 | in | src/web/dashboard/ResultsPage.vue:21（v-scroll-visibility=getScrollContainer）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-13 | 358 | in | src/web/dashboard/ResultsPage.vue:21（只作用于 rp__toolbar，不动分组/总览/页签）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 358-14 | 358 | in | src/web/dashboard/ResultsPage.vue:22（:value="ui.q"，搜索词存会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 359-01 | 359 | in | src/web/dashboard/ResultsPage.vue:346-351（toggleArtist 只改 expanded）；tests/e2e/dashboard/results-search.spec.js:66 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 359-12 | 359 | in | src/web/dashboard/ResultsPage.vue:346-351（toggleArtist 只改 expanded）；tests/e2e/dashboard/results-search.spec.js:66 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 359-13 | 359 | in | src/web/dashboard/ResultsPage.vue:346-351（toggleArtist 只改 expanded）；tests/e2e/dashboard/results-search.spec.js:66 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 360-01 | 360 | in | src/web/dashboard/ResultsPage.vue:47-56（只渲染 ResultsArtistGroups，无匹配计数元素）；tests/e2e/dashboard/results-search.spec.js:80、tests/e2e/dashboard/results-source-filter.spec.js:120 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 360-02 | 360 | in | src/web/dashboard/ResultsPage.vue:47-56（只渲染 ResultsArtistGroups，无匹配计数元素）；tests/e2e/dashboard/results-search.spec.js:80、tests/e2e/dashboard/results-source-filter.spec.js:120 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 360-03 | 360 | in | src/web/dashboard/ResultsPage.vue:47-56（只渲染 ResultsArtistGroups，无匹配计数元素）；tests/e2e/dashboard/results-search.spec.js:80、tests/e2e/dashboard/results-source-filter.spec.js:120 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 360-07 | 360 | in | src/web/dashboard/ResultsPage.vue:42-45（无匹配→空态＋清空入口，不以 0/N 代替）；tests/e2e/dashboard/results-search.spec.js:80、tests/e2e/dashboard/results-source-filter.spec.js:120 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 363-01 | 363 | in | src/web/dashboard/ResultsPage.vue:311-328（toggleSource 多选增删，互不清除其他选中项）；tests/e2e/dashboard/results-source-filter.spec.js:26 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 363-02 | 363 | in | src/web/dashboard/ResultsPage.vue:311-328（toggleSource 多选增删，互不清除其他选中项）；tests/e2e/dashboard/results-source-filter.spec.js:26 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 366-01 | 366 | in | src/web/dashboard/ResultsPage.vue:214（allSources 时不带 sources 参数）；tests/e2e/dashboard/results-source-filter.spec.js:17 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 366-04 | 366 | in | src/web/dashboard/ResultsPage.vue:214（allSources 时不带 sources 参数）；tests/e2e/dashboard/results-source-filter.spec.js:17 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 366-06 | 366 | in | src/web/dashboard/ResultsPage.vue:214（allSources 时不带 sources 参数）；tests/e2e/dashboard/results-source-filter.spec.js:17 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 367-01 | 367 | in | src/web/dashboard/ResultsPage.vue:311-316（「全部」状态下点具体来源→取消全部并置为该来源）；tests/e2e/dashboard/results-source-filter.spec.js:26 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 367-02 | 367 | in | src/web/dashboard/ResultsPage.vue:311-316（「全部」状态下点具体来源→取消全部并置为该来源）；tests/e2e/dashboard/results-source-filter.spec.js:26 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 367-03 | 367 | in | src/web/dashboard/ResultsPage.vue:311-316（「全部」状态下点具体来源→取消全部并置为该来源）；tests/e2e/dashboard/results-source-filter.spec.js:26 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 367-04 | 367 | in | src/web/dashboard/ResultsPage.vue:329-334（点「全部」→清空具体来源）；tests/e2e/dashboard/results-source-filter.spec.js:26 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 368-01 | 368 | in | src/web/dashboard/ResultsPage.vue:316-324（取消最后一个→allSources=true、sources=null）；tests/e2e/dashboard/results-source-filter.spec.js:41 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 368-02 | 368 | in | src/web/dashboard/ResultsPage.vue:316-324（取消最后一个→allSources=true、sources=null）；tests/e2e/dashboard/results-source-filter.spec.js:41 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 368-03 | 368 | in | src/web/dashboard/ResultsPage.vue:317-320（仍有其他来源时只移除被点击项）；tests/e2e/dashboard/results-source-filter.spec.js:41 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 369-01 | 369 | in | src/web/dashboard/ResultsPage.vue:21-30（rp__toolbar 纵向：搜索栏一行、来源筛选下一行）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 370-01 | 370 | in | src/web/dashboard/ResultsPage.vue:21（rp__toolbar 同时包住搜索栏与来源筛选，共用同一 v-scroll-visibility）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 370-02 | 370 | in | src/web/dashboard/ResultsPage.vue:21（rp__toolbar 同时包住搜索栏与来源筛选，共用同一 v-scroll-visibility）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 370-04 | 370 | in | src/web/dashboard/ResultsPage.vue:22-29（:value/:selected 绑定会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 370-05 | 370 | in | src/web/dashboard/ResultsPage.vue:21（rp__toolbar 同时包住搜索栏与来源筛选，共用同一 v-scroll-visibility）；tests/e2e/dashboard/results-source-filter.spec.js:52 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 372-03 | 372 | in | src/web/dashboard/ResultsPage.vue:47-56（画师分组自然排在筛选区域之后）；tests/e2e/dashboard/results-source-filter.spec.js:73 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 377-01 | 377 | in | src/web/dashboard/ResultsPage.vue:47-56（无匹配计数元素）；tests/e2e/dashboard/results-source-filter.spec.js:120 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 377-05 | 377 | in | src/web/dashboard/ResultsPage.vue:47-56（无匹配计数元素）；tests/e2e/dashboard/results-source-filter.spec.js:120 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 378-02 | 378 | in | src/web/dashboard/ResultsPage.vue:125-135,215-217（筛选状态绑定 ui 并随请求发送）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来保留来源选择与滚动位置） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 379-01 | 379 | in | src/web/dashboard/ResultsPage.vue:165-170,189-200（readScrollState/applyRestore 按会话态恢复）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来恢复滚动位置） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 379-02 | 379 | in | src/web/dashboard/ResultsPage.vue:165-170,189-200（readScrollState/applyRestore 按会话态恢复）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来恢复滚动位置） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 380-01 | 380 | in | src/web/dashboard/ResultsPage.vue:180-187（currentAnchor 按 .rag__group[data-artist-id] 取稳定身份）；tests/e2e/dashboard/results-session.spec.js:55 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 380-02 | 380 | in | src/web/dashboard/ResultsPage.vue:188-199（按 artistId 定位；找不到回原 top）；tests/e2e/dashboard/results-session.spec.js:55 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 380-03 | 380 | in | src/web/dashboard/ResultsPage.vue:193-197（只设 scrollTop，不改筛选）；tests/e2e/dashboard/results-session.spec.js:55 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 381-01 | 381 | in | src/web/dashboard/ResultsPage.vue:194-197（原画师不可定位→回到 pending.top，不跳顶）；tests/e2e/dashboard/results-session.spec.js:73 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 381-02 | 381 | in | src/web/dashboard/ResultsPage.vue:193-197（仅改 scrollTop，不改筛选/排序）；tests/e2e/dashboard/results-session.spec.js:73 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 382-01 | 382 | in | src/web/dashboard/ResultsPage.vue:148-153,189-191（先置 loading 再取数；loading 时 applyRestore 直接返回）；tests/e2e/dashboard/results-session.spec.js:85（382 先加载提示、加载完成才恢复） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 382-05 | 382 | in | src/web/dashboard/ResultsPage.vue:148-153,189-191（先置 loading 再取数；loading 时 applyRestore 直接返回）；tests/e2e/dashboard/results-session.spec.js:85（382 先加载提示、加载完成才恢复） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 383-02 | 383 | in | src/web/dashboard/ResultsPage.vue:239-254（后台刷新只同步提示，不清改筛选）；tests/integration/crawl/results-routes.test.js:185、tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 383-03 | 383 | in | src/web/dashboard/ResultsPage.vue:201-207（keepAnchor 后台刷新保持阅读锚点）；tests/integration/crawl/results-routes.test.js:185、tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 383-04 | 383 | in | src/web/dashboard/ResultsPage.vue:255-262（新画师只入提示，不自动展开/滚动）；tests/integration/crawl/results-routes.test.js:185、tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 383-07 | 383 | in | src/web/dashboard/ResultsPage.vue:201-207（keepAnchor 后台刷新保持阅读锚点）；tests/integration/crawl/results-routes.test.js:185、tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 383-08 | 383 | in | src/web/dashboard/ResultsPage.vue:201-207（keepAnchor 后台刷新保持阅读锚点）；tests/integration/crawl/results-routes.test.js:185、tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 384-01 | 384 | in | src/web/dashboard/ResultsPage.vue:222-231（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 384-02 | 384 | in | src/web/dashboard/ResultsPage.vue:151（onCrawlChanged→load({background:true})，无需手动刷新）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 384-03 | 384 | in | src/web/dashboard/ResultsPage.vue:222-231（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 384-04 | 384 | in | src/web/dashboard/ResultsPage.vue:222-231（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 384-05 | 384 | in | src/web/dashboard/ResultsPage.vue:201-207（keepAnchor 保持正在阅读的画师位置）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 384-09 | 384 | in | src/web/dashboard/ResultsPage.vue:222-231（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 385-01 | 385 | in | src/web/dashboard/ResultsPage.vue:255-262（addToast 每位新画师一条）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 385-02 | 385 | in | src/web/dashboard/ResultsPage.vue:239-254（只对 knownArtists 之外的新画师 addToast，重复回传不重复提示）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 385-06 | 385 | in | src/web/dashboard/ResultsPage.vue:47-56（不显示匹配画师计数）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 385-10 | 385 | in | src/web/dashboard/ResultsPage.vue:239-254（只对 knownArtists 之外的新画师 addToast，重复回传不重复提示）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 386-02 | 386 | in | src/web/dashboard/ResultsPage.vue:289-298（locate：scrollIntoView 到对应 artistId，成功后只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 386-04 | 386 | in | src/web/dashboard/ResultsPage.vue:289-298（locate：scrollIntoView 到对应 artistId，成功后只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 386-05 | 386 | in | src/web/dashboard/ResultsPage.vue:289-298（不展开分组、不改排序、不清筛选）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 386-06 | 386 | in | src/web/dashboard/ResultsPage.vue:289-298（不展开分组、不改排序、不清筛选）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 386-08 | 386 | in | src/web/dashboard/ResultsPage.vue:289-298（不展开分组、不改排序、不清筛选）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 386-10 | 386 | in | src/web/dashboard/ResultsPage.vue:290-295（找不到→failed 原位反馈，不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 386-11 | 386 | in | src/web/dashboard/ResultsPage.vue:289-298（locate：scrollIntoView 到对应 artistId，成功后只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 387-01 | 387 | in | src/web/dashboard/ResultsPage.vue:249-253（逐 group 逐个 addToast）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 387-02 | 387 | in | src/web/dashboard/ResultsPage.vue:255-262（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 387-04 | 387 | in | src/web/dashboard/ResultsPage.vue:255-262（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 387-05 | 387 | in | src/web/dashboard/ResultsPage.vue:255-262（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 387-10 | 387 | in | src/web/dashboard/ResultsPage.vue:249-253（逐 group 逐个 addToast）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 387-22 | 387 | in | src/web/dashboard/ResultsPage.vue:255-262（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 388-01 | 388 | in | src/web/dashboard/ResultsPage.vue:259-261（渲染后 timers.add，5 秒后 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 388-05 | 388 | in | src/web/dashboard/ResultsPage.vue:259-261（渲染后 timers.add，5 秒后 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 388-15 | 388 | in | src/web/dashboard/ResultsPage.vue:259-261（渲染后 timers.add，5 秒后 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 389-01 | 389 | in | src/web/shell/tokens.json results.toastDurationMs=5000；src/web/dashboard/ResultsPage.vue:142-145,260-262；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 389-02 | 389 | in | src/web/shell/tokens.json results.toastDurationMs=5000；src/web/dashboard/ResultsPage.vue:142-145,260-262；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 389-03 | 389 | in | src/web/shell/tokens.json results.toastDurationMs=5000；src/web/dashboard/ResultsPage.vue:142-145,260-262；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 389-07 | 389 | in | src/web/dashboard/ResultsPage.vue:263-267（removeToast 只移除提示，不动分组/排序）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 389-08 | 389 | in | src/web/dashboard/ResultsPage.vue:260-262,284-293（出现/消失不滚动、不抢焦点、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 389-09 | 389 | in | src/web/dashboard/ResultsPage.vue:289-298（点击才定位，失败原位反馈）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 389-10 | 389 | in | src/web/dashboard/ResultsPage.vue:289-298（点击才定位，失败原位反馈）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 390-01 | 390 | in | src/web/dashboard/ResultsPage.vue:274-277（onToastHover→timers.pause/resume reason='hover'）；tests/e2e/dashboard/results-toasts.spec.js:86 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 390-09 | 390 | in | src/web/dashboard/ResultsPage.vue:274-277（onToastHover→timers.pause/resume reason='hover'）；tests/e2e/dashboard/results-toasts.spec.js:86 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 391-01 | 391 | in | src/web/dashboard/ResultsPage.vue:289-298（定位成功→removeToast 该条）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 391-02 | 391 | in | src/web/dashboard/ResultsPage.vue:263-267（removeToast 清计时并移除该条，其余不受影响）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 391-05 | 391 | in | src/web/dashboard/ResultsPage.vue:263-267（removeToast 清计时并移除该条，其余不受影响）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 391-06 | 391 | in | src/web/dashboard/ResultsPage.vue:290-295（定位失败→failed 原位反馈，不移除、不强制定位）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 391-08 | 391 | in | src/web/dashboard/ResultsPage.vue:290-295（定位失败→failed 原位反馈，不移除、不强制定位）；tests/e2e/dashboard/results-toasts.spec.js:48 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-01 | 392 | in | src/web/dashboard/ResultsPage.vue:239-254（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-02 | 392 | in | src/web/dashboard/ResultsPage.vue:239-254（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-03 | 392 | in | src/web/dashboard/ResultsPage.vue:239-254（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-06 | 392 | in | src/web/dashboard/ResultsPage.vue:241-247（首次/非后台加载不补发）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-13 | 392 | in | src/web/dashboard/ResultsPage.vue:239-254（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-14 | 392 | in | src/web/dashboard/ResultsPage.vue:239-254（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-17 | 392 | in | src/web/dashboard/ResultsPage.vue:244-246（不可见→移除该条）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 392-20 | 392 | in | src/web/dashboard/ResultsPage.vue:244-246（不可见→移除该条）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 393-01 | 393 | in | src/web/dashboard/ResultsPage.vue:257-261（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 393-02 | 393 | in | src/web/dashboard/ResultsPage.vue:257-261（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 393-05 | 393 | in | src/web/dashboard/ResultsPage.vue:257-261（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 393-10 | 393 | in | src/web/dashboard/ResultsPage.vue:257-261（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 393-11 | 393 | in | src/web/dashboard/ResultsPage.vue:257-261（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-01 | 394 | in | src/web/dashboard/ResultsPage.vue:239-254（按 knownArtists 差集产生提示，首次/非后台只同步不补发）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-02 | 394 | in | src/web/dashboard/ResultsPage.vue:239-254（按 knownArtists 差集产生提示，首次/非后台只同步不补发）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-03 | 394 | in | src/web/dashboard/ResultsPage.vue:241-247（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-04 | 394 | in | src/web/dashboard/ResultsPage.vue:241-247（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-06 | 394 | in | src/web/dashboard/ResultsPage.vue:241-247（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-13 | 394 | in | src/web/dashboard/ResultsPage.vue:249-253（只对真正新进入集合的 group 提示）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-14 | 394 | in | src/web/dashboard/ResultsPage.vue:241-247（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 394-15 | 394 | in | src/web/dashboard/ResultsPage.vue:249-253（只对真正新进入集合的 group 提示）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 395-01 | 395 | in | src/web/dashboard/ResultsPage.vue:244-246（visible 不含该画师→removeToast 立即移除）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 395-04 | 395 | in | src/web/dashboard/ResultsPage.vue:239-254（visible 由当前筛选后的 groups 计算）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 395-07 | 395 | in | src/web/dashboard/ResultsPage.vue:244-246（visible 不含该画师→removeToast 立即移除）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 395-10 | 395 | in | src/web/dashboard/ResultsPage.vue:239-254（visible 由当前筛选后的 groups 计算）；tests/e2e/dashboard/results-toasts.spec.js:114 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 396-01 | 396 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 位于来源筛选之后、画师分组之前）；tests/e2e/dashboard/results-toast-region.spec.js:137 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 396-02 | 396 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 位于来源筛选之后、画师分组之前）；tests/e2e/dashboard/results-toast-region.spec.js:137 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 396-04 | 396 | in | src/web/dashboard/ResultsPage.vue:21-30（搜索栏→来源筛选的层级）；tests/e2e/dashboard/results-toast-region.spec.js:137 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 397-01 | 397 | in | src/web/dashboard/ResultsPage.vue:249-253（按 groups 顺序 push，追加在末尾）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 397-09 | 397 | in | src/web/dashboard/ResultsPage.vue:249-253（按 groups 顺序 push，追加在末尾）；tests/e2e/dashboard/results-toasts.spec.js:28 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 406-04 | 406 | in | src/web/dashboard/ResultsPage.vue:41-46（零条时不渲染提示区，G419 回收占位）；tests/e2e/dashboard/results-toast-region.spec.js:36、tests/e2e/dashboard/results-source-filter.spec.js:73 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 407-08 | 407 | in | src/web/dashboard/ResultsPage.vue:41-46（无有效提示时整区不渲染）；tests/e2e/dashboard/results-toast-region.spec.js:106 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 407-10 | 407 | in | src/web/dashboard/ResultsPage.vue:164-207（主列表滚动状态与提示容器互不写入）；tests/e2e/dashboard/results-toast-region.spec.js:106 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 408-08 | 408 | in | src/web/dashboard/ResultsPage.vue:41-46（全消失时回收）；tests/e2e/dashboard/results-toast-region.spec.js:122 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 408-11 | 408 | in | src/web/dashboard/ResultsPage.vue:164-207（与主列表锚点/分页恢复互不覆盖）；tests/e2e/dashboard/results-toast-region.spec.js:122 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 409-12 | 409 | in | src/web/dashboard/ResultsPage.vue:274-277（单条悬停 pause(artistId,'hover')）；tests/e2e/dashboard/results-toast-region.spec.js:92、tests/e2e/dashboard/results-toasts.spec.js:86 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 409-15 | 409 | in | src/web/dashboard/ResultsPage.vue:255-261（5 秒自渲染后起算）；tests/e2e/dashboard/results-toast-region.spec.js:92、tests/e2e/dashboard/results-toasts.spec.js:86 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 409-16 | 409 | in | src/web/dashboard/ResultsPage.vue:274-277（单条悬停 pause(artistId,'hover')）；tests/e2e/dashboard/results-toast-region.spec.js:92、tests/e2e/dashboard/results-toasts.spec.js:86 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-01 | 411 | in | src/web/dashboard/ResultsPage.vue:364-371（onVisibility：hidden→clearToasts；visible→load）＋ :154-159（beforeDestroy 共用同一清除）；tests/e2e/dashboard/results-toasts.spec.js:226（hidden 清除／visible 不恢复／新事件可再生成）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-02 | 411 | in | src/web/dashboard/ResultsPage.vue:241-247（firstLoad/非后台分支只同步 knownArtists，不产提示）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-03 | 411 | 非义务 | — | 规则效力声明（更窄口径失效），行为由 411-01 判定 |
| 411-04 | 411 | 非义务 | — | 效力保留声明，无独立行为 |
| 411-05 | 411 | in | src/web/dashboard/ResultsPage.vue:154-159（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-06 | 411 | in | src/web/dashboard/toast/useToastTimers.js:106-113（clear 清条目 + 结束滚动计时 + 清 activeReasons）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-07 | 411 | in | src/web/dashboard/ResultsPage.vue:154-159（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-08 | 411 | in | src/web/dashboard/ResultsPage.vue:241-247（firstLoad/非后台分支只同步 knownArtists，不产提示）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-09 | 411 | in | src/web/dashboard/ResultsPage.vue:154-159（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-10 | 411 | in | src/web/dashboard/toast/useToastTimers.js:106-113（clear 清条目 + 结束滚动计时 + 清 activeReasons）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-11 | 411 | in | src/web/dashboard/toast/useToastTimers.js:106-113（clear 清条目 + 结束滚动计时 + 清 activeReasons）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-12 | 411 | in | src/web/dashboard/ResultsPage.vue:154-159（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-13 | 411 | in | src/web/dashboard/ResultsPage.vue:164-207（滚动位置/锚点会话态独立保存恢复）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-14 | 411 | in | src/web/dashboard/ResultsPage.vue:164-207（滚动位置/锚点会话态独立保存恢复）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-15 | 411 | in | src/web/dashboard/ResultsPage.vue:268-273（clearToasts 只动 timers 与 toasts，不碰 q/sources/expanded）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-16 | 411 | 非义务 | — | 明确未决项（PG147 另案），本轮无义务 |
| 411-17 | 411 | in | src/web/dashboard/ResultsPage.vue:241-247（firstLoad/非后台分支只同步 knownArtists，不产提示）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-18 | 411 | 非义务 | — | 解释边界（禁止外推），无独立行为 |
| 411-19 | 411 | 非义务 | — | 作用域排除（F17/端口异常/其他内页不受约束） |
| 411-20 | 411 | in | src/web/dashboard/ResultsPage.vue:41-46（零条时整区不渲染）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 411-21 | 411 | 非义务 | — | Grill 过程声明 |
| 412-01 | 412 | in | src/web/dashboard/ResultsPage.vue:239-254（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-02 | 412 | in | src/web/dashboard/ResultsPage.vue:239-254（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-05 | 412 | in | src/web/dashboard/ResultsPage.vue:239-254（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-06 | 412 | in | src/web/dashboard/ResultsPage.vue:239-254（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-07 | 412 | 非义务 | — | 与 G428 的分工说明，无独立行为 |
| 412-08 | 412 | in | src/web/dashboard/ResultsPage.vue:239-254（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-10 | 412 | in | src/web/dashboard/ResultsPage.vue:249-252（仅后台刷新且不在 knownArtists 才提示）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-11 | 412 | in | src/web/dashboard/ResultsPage.vue:164-207（筛选/阅读位置恢复）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-12 | 412 | in | src/web/dashboard/ResultsPage.vue:249-252（仅后台刷新且不在 knownArtists 才提示）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-13 | 412 | in | src/web/dashboard/ResultsPage.vue:239-254（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-14 | 412 | in | src/web/dashboard/ResultsPage.vue:268-273（不清空筛选、不跳转、不展开）；tests/e2e/dashboard/results-toasts.spec.js:99 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 412-19 | 412 | 非义务 | — | 明确不外推（最小化/失焦另核），本轮无义务 |
| 413-11 | 413 | in | src/web/dashboard/ResultsPage.vue:289-298（locate：仅命中真实分组才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 413-16 | 413 | in | src/web/dashboard/ResultsPage.vue:32-39（提示区位于搜索/来源筛选之后、成果分组之前）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 413-20 | 413 | in | src/web/dashboard/ResultsPage.vue:32-39（提示区位于搜索/来源筛选之后、成果分组之前）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-01 | 414 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-02 | 414 | in | src/web/dashboard/ResultsPage.vue:21（.rp__toolbar 绑定 v-scroll-visibility，仅搜索栏+来源筛选参与联动显隐）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-03 | 414 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-05 | 414 | in | src/web/dashboard/ResultsPage.vue:18-56（顺序：总览卡 → toolbar(搜索+来源) → 提示区 → 成果分组）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-09 | 414 | in | src/web/dashboard/ResultsPage.vue:21（.rp__toolbar 绑定 v-scroll-visibility，仅搜索栏+来源筛选参与联动显隐）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-12 | 414 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-13 | 414 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-15 | 414 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 414-17 | 414 | in | src/web/dashboard/ResultsPage.vue:18-56（顺序：总览卡 → toolbar(搜索+来源) → 提示区 → 成果分组）；tests/e2e/dashboard/results-toast-region.spec.js:137、tests/e2e/dashboard/results-search.spec.js:30 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 415-08 | 415 | in | src/web/dashboard/ResultsPage.vue:164-207（主列表阅读位置独立保存/恢复）；tests/e2e/dashboard/results-toast-region.spec.js:149 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 420-03 | 420 | in | src/web/dashboard/ResultsPage.vue:255-261（每条 5 秒后自动移除）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 420-04 | 420 | in | src/web/dashboard/ResultsPage.vue:255-261（每条 5 秒后自动移除）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 420-05 | 420 | in | src/web/dashboard/ResultsPage.vue:274-277（悬停暂停单条）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 420-06 | 420 | in | src/web/dashboard/ResultsPage.vue:289-298（点击且命中真实分组才移除该条；未命中只置 failed）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 420-08 | 420 | in | src/web/dashboard/ResultsPage.vue:289-298（点击且命中真实分组才移除该条；未命中只置 failed）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 420-10 | 420 | in | src/web/dashboard/ResultsPage.vue:239-254（筛选不可见即移除、不补发）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 420-11 | 420 | in | src/web/dashboard/ResultsPage.vue:255-261（每条 5 秒后自动移除）；tests/e2e/dashboard/results-toasts.spec.js:131 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-01 | 421 | in | src/web/dashboard/ResultsPage.vue:289-298（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-02 | 421 | in | src/web/dashboard/ResultsPage.vue:289-298（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-04 | 421 | in | src/web/dashboard/ResultsPage.vue:289-298（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-05 | 421 | in | src/web/dashboard/ResultsPage.vue:255-261（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-06 | 421 | in | src/web/dashboard/ResultsPage.vue:255-261（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-07 | 421 | in | src/web/dashboard/ResultsPage.vue:255-261（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-08 | 421 | in | src/web/dashboard/ResultsPage.vue:239-254（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-10 | 421 | in | src/web/dashboard/ResultsPage.vue:255-261（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-11 | 421 | in | src/web/dashboard/ResultsPage.vue:239-254（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-12 | 421 | in | src/web/dashboard/ResultsPage.vue:239-254（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-13 | 421 | in | src/web/dashboard/ResultsPage.vue:239-254（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-14 | 421 | in | src/web/dashboard/ResultsPage.vue:289-298（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-17 | 421 | in | src/web/dashboard/ResultsPage.vue:239-254（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-18 | 421 | in | src/web/dashboard/ResultsPage.vue:239-254（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 421-19 | 421 | in | src/web/dashboard/ResultsPage.vue:263-267（移除只按 artistId 删本条）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 422-07 | 422 | in | src/web/dashboard/ResultsPage.vue:289-298（失败只置 failed，不弹窗/不改筛选/不滚页）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 422-08 | 422 | in | src/web/dashboard/ResultsPage.vue:263-267（成功才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 422-09 | 422 | in | src/web/dashboard/ResultsPage.vue:263-267（成功才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 422-11 | 422 | in | src/web/dashboard/ResultsPage.vue:255-261（失败不新建计时器，沿用剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 422-12 | 422 | in | src/web/dashboard/ResultsPage.vue:255-261（失败不新建计时器，沿用剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 422-13 | 422 | in | src/web/dashboard/ResultsPage.vue:263-267（成功才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 422-19 | 422 | 非义务 | — | 作用域保持声明（G395—400/G428/G429 不受影响） |
| 423-05 | 423 | in | src/web/dashboard/ResultsPage.vue:263-267（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-06 | 423 | in | src/web/dashboard/ResultsPage.vue:289-298（失败只置 failed，不重启计时、不新增消息）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-07 | 423 | in | src/web/dashboard/ResultsPage.vue:263-267（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-12 | 423 | in | src/web/dashboard/ResultsPage.vue:289-298（失败只置 failed，不重启计时、不新增消息）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-13 | 423 | in | src/web/dashboard/ResultsPage.vue:239-254（G412 失配即移除，失败态不豁免）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-14 | 423 | in | src/web/dashboard/ResultsPage.vue:263-267（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-15 | 423 | in | src/web/dashboard/ResultsPage.vue:263-267（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-16 | 423 | in | src/web/dashboard/ResultsPage.vue:239-254（G412 失配即移除，失败态不豁免）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-17 | 423 | in | src/web/dashboard/ResultsPage.vue:239-254（G412 失配即移除，失败态不豁免）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 423-18 | 423 | in | src/web/dashboard/ResultsPage.vue:263-267（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-04 | 424 | in | src/web/dashboard/ResultsPage.vue:289-298（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-05 | 424 | in | src/web/dashboard/ResultsPage.vue:289-298（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-06 | 424 | in | src/web/dashboard/ResultsPage.vue:289-298（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-07 | 424 | in | src/web/dashboard/ResultsPage.vue:263-267（重试成功只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-08 | 424 | in | src/web/dashboard/ResultsPage.vue:289-298（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-09 | 424 | in | src/web/dashboard/ResultsPage.vue:255-261（重试不重启 5 秒、不新增条目）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-13 | 424 | in | src/web/dashboard/ResultsPage.vue:239-254（已按 G412 移除的条目不因旧点击复活）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-14 | 424 | in | src/web/dashboard/ResultsPage.vue:239-254（已按 G412 移除的条目不因旧点击复活）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 424-15 | 424 | in | src/web/dashboard/ResultsPage.vue:239-254（已按 G412 移除的条目不因旧点击复活）；tests/e2e/dashboard/results-toasts.spec.js:155 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 427-05 | 427 | in | src/web/dashboard/ResultsPage.vue:255-261（5 秒自 $nextTick 首次显示起算，淡入在生命期内）；tests/e2e/dashboard/results-toast-region.spec.js:161 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 427-06 | 427 | in | src/web/dashboard/ResultsPage.vue:255-261（5 秒自 $nextTick 首次显示起算，淡入在生命期内）；tests/e2e/dashboard/results-toast-region.spec.js:161 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 427-07 | 427 | in | src/web/dashboard/ResultsPage.vue:255-261（5 秒自 $nextTick 首次显示起算，淡入在生命期内）；tests/e2e/dashboard/results-toast-region.spec.js:161 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 428-10 | 428 | in | src/web/dashboard/ResultsPage.vue:255-261（5 秒自首次实际显示起算）；tests/e2e/dashboard/results-toast-region.spec.js:161 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 428-11 | 428 | in | src/web/dashboard/ResultsPage.vue:255-261（5 秒自首次实际显示起算）；tests/e2e/dashboard/results-toast-region.spec.js:161 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 428-12 | 428 | in | src/web/dashboard/ResultsPage.vue:255-261（5 秒自首次实际显示起算）；tests/e2e/dashboard/results-toast-region.spec.js:161 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-01 | 430 | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-02 | 430 | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-03 | 430 | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-04 | 430 | in | src/web/dashboard/ResultsPage.vue:18-56（层级：总览 → 搜索/来源 → 提示 → 分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-05 | 430 | in | src/web/dashboard/DashboardPage.vue:14（页签＝DashboardTabs，成果页内不渲染页签）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-06 | 430 | in | src/web/dashboard/DashboardPage.vue:14（页签机制未被本批改动）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-07 | 430 | in | src/web/dashboard/ResultsPage.vue:21（只有 .rp__toolbar 绑定 v-scroll-visibility，总览不在该组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-08 | 430 | in | src/web/dashboard/ResultsPage.vue:21（只有 .rp__toolbar 绑定 v-scroll-visibility，总览不在该组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-09 | 430 | in | src/web/dashboard/ResultsPage.vue:21（只有 .rp__toolbar 绑定 v-scroll-visibility，总览不在该组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-10 | 430 | in | src/web/dashboard/BatchKpiCards.vue:2-13（三卡来自 KPI_LABELS，值取服务端 summary.kpis）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-12 | 430 | in | src/web/dashboard/ResultsPage.vue:18-56（层级：总览 → 搜索/来源 → 提示 → 分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-13 | 430 | in | src/web/dashboard/ResultsPage.vue:18-56（层级：总览 → 搜索/来源 → 提示 → 分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-14 | 430 | in | src/web/dashboard/ResultsPage.vue:164-207（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-15 | 430 | in | src/web/dashboard/ResultsPage.vue:164-207（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-16 | 430 | in | src/web/dashboard/ResultsPage.vue:164-207（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-17 | 430 | in | src/web/dashboard/ResultsPage.vue:164-207（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-18 | 430 | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-19 | 430 | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 430-21 | 430 | 非义务 | — | R182 对 G428 的口径保留声明（G428 实现缺口登记在 411-01） |
| 430-26 | 430 | in | src/web/dashboard/ResultsPage.vue:17-19（总览在普通文档流，无 sticky／无新增动画）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-01 | 431 | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-02 | 431 | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-05 | 431 | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-06 | 431 | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-08 | 431 | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-14 | 431 | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-15 | 431 | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-19 | 431 | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-20 | 431 | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-23 | 431 | in | src/web/dashboard/BatchKpiCards.vue:63-83（只对变化卡 flash 150ms，不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-25 | 431 | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-26 | 431 | in | src/web/dashboard/BatchKpiCards.vue:140-146（核实时间辅助行）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 431-30 | 431 | 非义务 | — | R182 澄清保留声明（G428 缺口登记在 411-01） |
| 436-01 | 436 | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏 flex-direction:column、零间距、相邻改 border-top 横线）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 436-03 | 436 | in | src/web/dashboard/BatchKpiCards.vue:108（measure：clientWidth < NARROW_WIDTH(560) 置 narrow，按真实可用宽度判定）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 436-04 | 436 | in | src/web/dashboard/BatchKpiCards.vue:120-131（宽屏 gap:0 + 相邻 1px 竖线）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 436-05 | 436 | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏 flex-direction:column、零间距、相邻改 border-top 横线）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 436-06 | 436 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三卡顺序/名称/单位取 KPI_LABELS，不因重排改变）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 436-13 | 436 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三卡顺序/名称/单位取 KPI_LABELS，不因重排改变）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 436-14 | 436 | in | src/web/dashboard/BatchKpiCards.vue:108（measure：clientWidth < NARROW_WIDTH(560) 置 narrow，按真实可用宽度判定）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 437-08 | 437 | in | src/web/dashboard/BatchKpiCards.vue:120-139（宽/窄屏分隔线规则不变）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 438-01 | 438 | in | src/web/dashboard/BatchKpiCards.vue:124-127（.bkc__cell flex:1 1 0，三卡各占三分之一）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 438-02 | 438 | in | src/web/dashboard/BatchKpiCards.vue:120-131（零间距 + 两条竖线）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 438-03 | 438 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三独立指标，不合并）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 438-04 | 438 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三独立指标，不合并）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 438-06 | 438 | in | src/web/dashboard/BatchKpiCards.vue:133-139（空间不足切窄屏一列三行，不横向滚动）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 438-07 | 438 | in | src/web/dashboard/BatchKpiCards.vue:133-139（空间不足切窄屏一列三行，不横向滚动）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 438-08 | 438 | in | src/web/dashboard/BatchKpiCards.vue:124-127（.bkc__cell flex:1 1 0，三卡各占三分之一）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 440-03 | 440 | in | src/web/dashboard/BatchKpiCards.vue:124-131（等宽与分隔线不受内容对齐影响）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 440-05 | 440 | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏纵排时同样居中）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 440-09 | 440 | in | src/web/dashboard/BatchKpiCards.vue:124-131（等宽与分隔线不受内容对齐影响）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 441-01 | 441 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 441-02 | 441 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 441-05 | 441 | in | src/web/dashboard/BatchKpiCards.vue:68-72（数据立即更新，动画不延迟显示）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 441-06 | 441 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 441-09 | 441 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 441-11 | 441 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 441-14 | 441 | 非义务 | — | R182 口径保留声明（G428 缺口登记在 411-01） |
| 441-15 | 441 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 442-02 | 442 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三指标名称/顺序取 KPI_LABELS）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 443-09 | 443 | in | src/web/dashboard/BatchKpiCards.vue:63-83（千分位不触发高亮，只有真实值变化才触发）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 444-01 | 444 | in | src/web/dashboard/BatchKpiCards.vue:1-19（总览无标题行/无批次编号/无徽章，仅三卡 + 可选核实行）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 444-04 | 444 | in | src/web/dashboard/BatchKpiCards.vue:120-139（三卡零间距、宽窄屏分隔线不变）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 444-05 | 444 | in | src/web/dashboard/ResultsPage.vue:18-56（总览之后仍是搜索/来源/提示/画师分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 444-06 | 444 | in | src/web/dashboard/ResultsPage.vue:18-56（总览之后仍是搜索/来源/提示/画师分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 445-03 | 445 | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 445-04 | 445 | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 445-05 | 445 | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 445-07 | 445 | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 445-11 | 445 | in | src/web/dashboard/BatchKpiCards.vue:63-83（核实行显示不触发刷新/不高亮）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 445-13 | 445 | in | src/web/dashboard/BatchKpiCards.vue:63-83（核实行显示不触发刷新/不高亮）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 446-07 | 446 | in | src/web/dashboard/BatchKpiCards.vue:18（无可信时间整行不渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-01 | 447 | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"，无可信时间整行不渲染、不留高度）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-03 | 447 | in | src/web/dashboard/BatchKpiCards.vue:51-54（verifiedText 仅在 formatVerifiedAt 非 null 时生成）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-05 | 447 | in | src/web/dashboard/BatchKpiCards.vue:51-54（verifiedText 仅在 formatVerifiedAt 非 null 时生成）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-07 | 447 | in | src/web/dashboard/BatchKpiCards.vue:13-17（隐藏辅助行不影响三卡渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-08 | 447 | in | src/web/dashboard/BatchKpiCards.vue:13-17（隐藏辅助行不影响三卡渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-09 | 447 | in | src/web/dashboard/BatchKpiCards.vue:51-54（verifiedText 仅在 formatVerifiedAt 非 null 时生成）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-10 | 447 | in | src/web/dashboard/BatchKpiCards.vue:63-83（显示/隐藏不触发高亮或刷新）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 447-11 | 447 | in | src/web/dashboard/BatchKpiCards.vue:63-83（显示/隐藏不触发高亮或刷新）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 448-01 | 448 | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified text-align:right、淡色、无专用分隔线）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 448-03 | 448 | in | src/web/dashboard/BatchKpiCards.vue:18（辅助行独立于三卡之下）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 448-05 | 448 | in | src/web/dashboard/BatchKpiCards.vue:51-54（无可信时间 → 整行不渲染，不留右侧空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 448-06 | 448 | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified text-align:right、淡色、无专用分隔线）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 448-09 | 448 | in | src/web/dashboard/BatchKpiCards.vue:51-54（无可信时间 → 整行不渲染，不留右侧空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 448-10 | 448 | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified text-align:right、淡色、无专用分隔线）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 449-09 | 449 | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏一列三行）；tests/e2e/dashboard/results-artist-groups.spec.js:25 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-01 | 450 | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-02 | 450 | in | src/web/dashboard/BatchKpiCards.vue:74-79（timer 已存在则 continue：窗口内再次变化只换值、不重启、不延长）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-04 | 450 | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-06 | 450 | in | src/web/dashboard/BatchKpiCards.vue:76-79（150ms 到点熄灭后 timer 置 null，下一次变化可重新点亮）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-07 | 450 | in | src/web/dashboard/BatchKpiCards.vue:74-79（timer 已存在则 continue：窗口内再次变化只换值、不重启、不延长）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-08 | 450 | in | src/web/dashboard/BatchKpiCards.vue:74-79（timer 已存在则 continue：窗口内再次变化只换值、不重启、不延长）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-09 | 450 | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 450-10 | 450 | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 451-01 | 451 | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified 无 border-top，仅 padding + opacity）；tests/e2e/dashboard/results-kpi.spec.js:141 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 451-02 | 451 | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified 无 border-top，仅 padding + opacity）；tests/e2e/dashboard/results-kpi.spec.js:141 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 451-04 | 451 | in | src/web/dashboard/BatchKpiCards.vue:18,51-54（无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-kpi.spec.js:141（451 辅助行 borderTopWidth=0）、:157（447 无时间整行隐藏） | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 451-07 | 451 | in | src/web/dashboard/BatchKpiCards.vue:128-139（宽屏两条竖线、窄屏两条横线仍保留）；tests/e2e/dashboard/results-kpi.spec.js:141 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 451-09 | 451 | in | src/web/dashboard/BatchKpiCards.vue:18（辅助行独立一行，与三卡之间无分隔元素）；tests/e2e/dashboard/results-kpi.spec.js:141 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-01 | 452 | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 一圈共享外边框 border: 1px solid var(--kpi-outer) + 卡片圆角 + overflow:hidden）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-02 | 452 | 非义务 | — | 选项 B 未采用的决策记录 |
| 452-03 | 452 | in | src/web/dashboard/BatchKpiCards.vue:116-122（外框只在三卡容器）＋ :123-130（卡自身无框、gap:0）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-04 | 452 | in | src/web/dashboard/BatchKpiCards.vue:14-17（三卡仍各自独立 KpiCard，仅视觉连续）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-05 | 452 | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡 gap:0，仅相邻 1px 内竖线）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-06 | 452 | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡 gap:0，仅相邻 1px 内竖线）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-07 | 452 | 非义务 | — | 不擅定圆角/色号/宽度的声明 |
| 452-08 | 452 | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 一圈共享外边框 border: 1px solid var(--kpi-outer) + 卡片圆角 + overflow:hidden）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-09 | 452 | in | src/web/dashboard/BatchKpiCards.vue:13-18（.bkc__cards 只包三卡，.bkc__verified 为其后兄弟）＋ :116-119（框在容器）＋ :139-145（辅助行无边框）；tests/e2e/dashboard/results-kpi.spec.js:216（cards 1px／section 0px／verified 在框外／无分隔线）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-10 | 452 | in | src/web/dashboard/BatchKpiCards.vue:114-119（scoped 外框只作用于本组件三卡容器，不达他组件）；tests/e2e/dashboard/results-kpi.spec.js:177 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 452-11 | 452 | in | src/web/dashboard/BatchKpiCards.vue:63-83（高亮不变）＋ src/web/dashboard/KpiCard.vue:10-11,28-31（值/未知态不变）；tests/e2e/dashboard/results-kpi.spec.js:177、:168 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-01 | 453 | in | src/web/dashboard/BatchKpiCards.vue:128-131（.bkc__cell + .bkc__cell border-left: var(--kpi-line) solid var(--dash-border)）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-02 | 453 | in | src/web/dashboard/BatchKpiCards.vue:128-131（.bkc__cell + .bkc__cell border-left: var(--kpi-line) solid var(--dash-border)）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-03 | 453 | in | src/web/dashboard/BatchKpiCards.vue:136-139（窄屏同两条改横线，粗细不变）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-04 | 453 | in | src/web/dashboard/BatchKpiCards.vue:136-139（窄屏同两条改横线，粗细不变）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-05 | 453 | in | src/web/dashboard/BatchKpiCards.vue:120-123（gap:0，无卡间空白、无重复边框）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-06 | 453 | 非义务 | — | 外框与内线的边界区分说明 |
| 453-07 | 453 | 非义务 | — | 不决定外框像素/颜色的声明 |
| 453-08 | 453 | in | src/web/dashboard/BatchKpiCards.vue:141-146（辅助行无额外线）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-09 | 453 | in | src/web/dashboard/BatchKpiCards.vue:141-146（辅助行无额外线）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 453-10 | 453 | in | src/web/dashboard/BatchKpiCards.vue:128-131（.bkc__cell + .bkc__cell border-left: var(--kpi-line) solid var(--dash-border)）；tests/e2e/dashboard/results-kpi.spec.js:203-209 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 454-01 | 454 | in | src/web/dashboard/BatchKpiCards.vue:115-119（border-radius: var(--dash-radius)，取 tokens.layout.radiusPx=6，仅整组四角）；tests/e2e/dashboard/results-kpi.spec.js:192-193 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 454-02 | 454 | in | src/web/dashboard/BatchKpiCards.vue:115-119（border-radius: var(--dash-radius)，取 tokens.layout.radiusPx=6，仅整组四角）；tests/e2e/dashboard/results-kpi.spec.js:192-193 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 454-03 | 454 | 非义务 | — | 取用既有圆角的说明 |
| 454-04 | 454 | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡零间距、两条 1px 内线，内线为直线不弯）；tests/e2e/dashboard/results-kpi.spec.js:192-193 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 454-05 | 454 | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡零间距、两条 1px 内线，内线为直线不弯）；tests/e2e/dashboard/results-kpi.spec.js:192-193 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 454-06 | 454 | in | src/web/dashboard/BatchKpiCards.vue:115-119（border-radius: var(--dash-radius)，取 tokens.layout.radiusPx=6，仅整组四角）；tests/e2e/dashboard/results-kpi.spec.js:192-193 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 454-07 | 454 | 非义务 | — | 作用域排除声明 |
| 454-08 | 454 | in | src/web/dashboard/BatchKpiCards.vue:13-18 ＋ :116-119 ＋ :139-145（辅助行无 border-top）；tests/e2e/dashboard/results-kpi.spec.js:216（同一断言）；tests/e2e/dashboard/results-kpi.spec.js:192-193 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 454-09 | 454 | 非义务 | — | 明暗主题体系引用说明 |
| 455-01 | 455 | in | src/web/dashboard/BatchKpiCards.vue:55-61（外框色 --kpi-outer 取 tokens.results.kpiOuterBorderDark/Light）；tests/e2e/dashboard/results-kpi.spec.js:210-212 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 455-03 | 455 | in | src/web/dashboard/BatchKpiCards.vue:55-61（外框色 --kpi-outer 取 tokens.results.kpiOuterBorderDark/Light）；tests/e2e/dashboard/results-kpi.spec.js:210-212 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 455-05 | 455 | in | src/web/dashboard/BatchKpiCards.vue:115-119（恰好一圈外框，无每卡独立框）；tests/e2e/dashboard/results-kpi.spec.js:210-212 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |
| 455-06 | 455 | in | src/web/dashboard/BatchKpiCards.vue:139-145（辅助行无边框、无分隔线）；tests/e2e/dashboard/results-kpi.spec.js:210-212 | 本轮整改后按当前文件重核；原 out/旧指针已随实现迁移更新 |

---

## 四、必判 3 — 未受影响面一致性抽查（40 个 seq）

**方法**：从 1665 行未受影响行所属 seq 中按段抽取 40 个（`331-340` 全 10 个；`341-377` 取 12 个；`378-410` 取 12 个；`411-431` 取 4 个；`432-451` 取 `439`；`455` 无未受影响 seq，整段已全量重判）。逐条打开被引文件，核「文件存在 + 行号在文件内 + 该行语义与括号内说明一致」。

另对 **全部 1665 行** 做了机械校验（`D:/tmp/r9-check2.cjs`：路径解析 + 行号越界 + 空行）→ `BAD=0`。

| seq | 抽查结论 |
|---|---|
| 331 | 成立（`source-order.js:22` `orderSourceKeys`、`results.js:29` `sourceKeys`） |
| 332 | 成立（`OtherSourcesGroup.vue:8` `v-if="items.length > 0"`） |
| 333 | 成立（`:12` `data-open`、`:14` head 按钮） |
| 334 | 成立（`:9` `v-if` 真实来源才渲染） |
| 335 | 成立（`:25` 逐源 `v-for`、`:34` label/summary） |
| 336 | 成立（`other-sources-state.js:65` `createOtherSourcesState`、`OtherSourcesGroup.vue:37` 子详情 `v-if`） |
| 337 | 成立（`other-sources-state.js:74-76` `toggleOtherItem` 只收自身） |
| 338 | 成立（`other-sources-state.js:16` `otherDetailsAfterSwitch`、`TaskHistory.vue:112`） |
| 339 | 成立（`store.js:40` `otherOpen` 按面各持一份、`other-sources-state.js:22`） |
| 340 | 成立（`source-order.js:8` `sourceRank` 取登记序、`OtherSourcesGroup.vue:99` 纵向一行） |
| 343 | 成立（`ResultsArtistGroups.vue:24/28` 摘要 + `v-if isOpen`） |
| 347 | 成立（`results.js:82/89` 参与表 + 稳定序过滤） |
| 352 | 成立（`identity/repository.js:123` `searchArtists` LIKE 任意位置） |
| 354 | 成立（`search-match.js:62` `pinyinMatches` 只用真实 name 派生） |
| 355 | 成立（`search-match.js:30` `matchFrom` 首字母模式） |
| 361 | 成立（`search-match.js:90` `matchesTerms` `every`＝AND） |
| 362 | 成立（`ResultsSourceFilter.vue:5` 筛选区） |
| 364 | 成立（`results.js:94-95` 来源 OR 过滤） |
| 365 | 成立（`results.js:94-95` 来源 OR、`search-match.js:90` 文本 AND） |
| 371 | 成立（`ResultsSourceFilter.vue:76` `flex-wrap` 换行） |
| 373 | 成立（`ResultsSourceFilter.vue:47` `countText`） |
| 375 | 成立（`:62` `rsf__head` `flex-wrap`） |
| 376 | 成立（`:47` 全部来源文案分支） |
| 398 | 成立（`NewArtistToasts.vue:71` `listMaxHeight` 按 `min(count,3)`） |
| 399 | 成立（`:49` `MAX_VISIBLE = toastMaxVisible`=3） |
| 400 | 成立（`:94` `beforeUpdate` 读锚点、`:127-146` 恢复） |
| 401 | 成立（`:71` 高度随内容收缩） |
| 402 | 成立（`:9` `transition` + `v-if` 零条回收） |
| 403 | 成立（`:9`、`:255` 150ms 过渡） |
| 404 | 成立（`:254-260` `nat-enter/leave` 150ms Ease-out） |
| 405 | 成立（`:255/257` `ease-out`，非 Ease-in-out） |
| 410 | 成立（`useToastTimers.js:82` `beginScroll` 300ms 重置） |
| 416 | 成立（`NewArtistToasts.vue:213` 自定义细滚动条、`:28` 轨道条件渲染） |
| **417** | **不成立** → R9-E01（`tokens.json:32-33` 标 `toastThumbPx/HoverPx`，实为 `bodyFontSizePx`；正确 `68-69`） |
| **418** | **不成立** → R9-E01（`tokens.json:35` 标 `toastThumbHitPx`，实为 `exceptionBackgroundLight`；正确 `70`） |
| **419** | **不成立** → R9-E01（`tokens.json:36` 标 `toastThumbMinPx`，实为 `exceptionBackgroundDark`；正确 `71`） |
| 425 | 成立（`ToastItem.vue:55` `.ti:hover`） |
| 426 | 成立（`NewArtistToasts.vue:270` 单条淡入/补位 150ms） |
| **429** | **不成立** → R9-E01（`tokens.json:30` 标 `toastTrackPx`，实为 `titleFontSizePx`；正确 `67`） |
| 439 | 成立（`KpiCard.vue:28` 值 + 单位同一行、`:10` 数值主元素） |

**抽查结果：36/40 成立，4/40 不成立（seq 417、418、419、429）。** 按本轮判据「任一处失效即阻断」，记 R9-E01。

---

## 五、必判 4 — 新缺陷与五项

### 5.1 新缺陷清单

#### R9-E01（阻断｜记账／证据索引，非产品缺陷）— r8 判定表 10 行的 `tokens.json` 指针与所命名令牌不符

机械校验（`D:/tmp/r9-evcheck.cjs` 与专项正则）发现 10 行在证据里写了「`tokens.json:N（<令牌名>=…）`」，但该行实际不是该令牌：

| itemId | r8 写的指针 | 声称的令牌 | 该行实际内容 | 正确行号 |
|---|---|---|---|---|
| 417-01 | `tokens.json:32-33` | `toastThumbPx` / `toastThumbHoverPx` | `"bodyFontSizePx": 14` | `68-69` |
| 417-07 | `tokens.json:35` | `toastThumbMinPx` | `"exceptionBackgroundLight": "#FCE8E6"` | `71` |
| 418-01 | `tokens.json:35` | `toastThumbHitPx` | `"exceptionBackgroundLight": "#FCE8E6"` | `70` |
| 419-09 | `tokens.json:36` | `toastThumbMinPx` | `"exceptionBackgroundDark": "#3A2320"` | `71` |
| 419-15 | `tokens.json:36` | `toastThumbMinPx` | `"exceptionBackgroundDark": "#3A2320"` | `71` |
| 429-02 | `tokens.json:30` | `toastTrackPx` | `"titleFontSizePx": 18` | `67` |
| 429-09 | `tokens.json:30` | `toastTrackPx` | `"titleFontSizePx": 18` | `67` |
| 429-10 | `tokens.json:30` | `toastTrackPx` | `"titleFontSizePx": 18` | `67` |
| 429-11 | `tokens.json:30` | `toastTrackPx` | `"titleFontSizePx": 18` | `67` |
| 441-04 | `tokens.json:34` | `kpiHighlightMs` | `"rowState": {` | `63` |

- 令牌本身**真实存在且被真实使用**（`tokens.json:63 kpiHighlightMs=150`、`:66 toastMaxVisible=3`、`:67 toastTrackPx=14`、`:68 toastThumbPx=5`、`:69 toastThumbHoverPx=8`、`:70 toastThumbHitPx=14`、`:71 toastThumbMinPx=32`；`NewArtistToasts.vue:80-82` 逐项下发），故**判定结论 `in` 不变**，失效的是「行号可核」这一条。
- 但按 r8 自己定的口径「`file:line` 必须真的存在且语义对得上」，这 10 行**证据不可核**；本轮 40 seq 抽查中 seq 417/418/419/429 即因此不成立。
- 处置：不改产品代码；按上表把 10 行指针改为右列行号（本报告已给出，主控回填时一并修正）。

#### R9-E02（阻断｜记账，非产品缺陷）— seq 表 30 个 `ResultsPage.vue` 锚点随本轮整改失效

本轮整改改了 `ResultsPage.vue`（新增 `clearToasts` 6 行、`beforeDestroy` 收 1 行），但 `artifacts/B04/m5-seq-table.md`（mtime 14:03，早于源改动 15:20）只修了 seq 430 一处，其余锚点全部滞后。45 个 `ResultsPage.vue` 锚点中 15 个仍在 157 行以前（未受影响），**30 个已错位**：行号仍可解析（文件存在、未越界），但指向的是别的代码。典型：

- seq 390（悬停暂停）loc 写 `269-273`，该区间现在是 `clearToasts`（属 411 的实现）——按表核查会读到错误的实现。
- seq 339（父组开合继承）写 `348-350`，现为 `toggleArtist` 尾部；`toggleOther` 已到 `353-355`。
- seq 349 写 `295-300`，现跨 `locate` 尾部；`onSearch` 已到 `300-304`。
- seq 421/423（定位失败）写 `285-294`，现为 `onToastDragEnd` 尾部；`locate` 已到 `289-298`。

**修正规则**（与 3.2 同一映射）：`157 ≤ 旧 ≤ 267 → −1`；`旧 ≥ 268 → +5`；特例 `264-268 → 263-267`、`359-361 → 364-371`。逐条建议值：

```
336: 352-352 → 357-357        337: 353-358 → 358-363        339: 348-350 → 353-355
344: 342-347 → 347-352        345: 342-347 → 347-352        349: 295-300 → 300-305
359: 341-347 → 346-352        363: 306-324 → 311-329        367: 307-324 → 312-329
368: 313-316 → 318-321        378: 306-306 → 311-311        379: 172-201 → 171-200
380: 181-200 → 180-199        381: 196-199 → 195-198        383: 202-209 → 201-208
384: 226-232 → 225-231        385: 240-264 → 239-263        386: 284-294 → 289-299
387: 251-254 → 250-253        390: 269-273 → 274-277        391: 285-294 → 290-299
392: 241-256 → 240-255        393: 256-264 → 255-263        394: 243-249 → 242-248
395: 246-248 → 245-247        397: 258-258 → 257-257        412: 243-249 → 242-248
421: 285-294 → 290-299        423: 285-294 → 290-299        424: 284-294 → 289-299
```

（范围末端若落在空行／注释，按语义修剪 ±1。）

**为何算阻断**：最高要求 1 要求「落地有可运行证据（`文件:行`…）」；`m5-seq-table.md` 的「代码位置」列就是该证据指针。30 条指针指向无关代码，等于该 30 条 seq 的定位证据不可核——与本轮判 E03 同类，只是范围从 1 条扩到 30 条。

### 5.2 五项逐项表态

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **成立（产品侧）**，但记账不完整 | 三条 `out` 全部关闭且各有可运行 e2e；受影响 387 行重判 `out+partial=0`；`node --test` 871/870/0/1。缺口在证据索引：R9-E01（10 行）、R9-E02（30 锚点） |
| 2 模块化 | 成立 | 本轮仅改 2 个组件 + 2 个 spec，无新文件、无新层；`GT20000_COUNT=0`；无反向依赖（`grep -rn "src/web" src/server` 仅 1 命中，为 `platform/connection-state.js:3` 的注释，非 import） |
| 3 禁止补丁套补丁 | 成立 | 清除逻辑收敛为 `clearToasts()` 一处定义、两处调用（`grep` 3 命中＝1 定义 + 2 调用）；外框只有一处声明（`grep -c "^\.bkc {"` = 0，框只在 `.bkc__cards`）；未用负 margin／绝对定位／`box-shadow` 伪装 |
| 4 禁止给不存在的东西加判定 | 成立 | `clearToasts()` 两个真实调用方；`hidden` 分支是真实 `visibilitychange` 处理、非不可达；无新增公开面、无幻影键；`verify-readers` PASS `keys=823`（与 r8 同值，未增键） |
| 5 必须留下良好的修改空间 | 成立 | `toasts` 事实只在 `ResultsPage.vue:114` 一处持有；「一圈外框」只在 `BatchKpiCards.vue:116-119` 一处表示；改清除行为只需动 `clearToasts()`，改外框只需动一个规则块。**轻微耦合**（非阻断，见 O-02）：外框宽度与内线共用 `--kpi-line` 令牌 |

### 5.3 断言真实性扫描（本轮两条新用例 + 被改的既有用例）

| 用例 | 结论 |
|---|---|
| `results-toasts.spec.js:226`（E01 新增） | 真断言：`toHaveCount(0)`（hidden 后）→ `toHaveCount(0)`（visible 后）→ 新事件 `toHaveCount(1)` + `toContainText('新画师3')`。无 `if (count>1)` 包裹、无 `toBeTruthy` 代替具体值、非仅断言存在性 |
| `results-kpi.spec.js:216`（E02 新增） | 真断言：`cardsBorderTop==='1px'`、`sectionBorderTop==='0px'`、`verifiedTop >= cardsBottom-0.5`、`verifiedBorderTop==='0px'`，全部为具体值 |
| `results-kpi.spec.js:180`（改选择器） | 见 §二 E02 裁决：等价改写，断言值 1px×4 / 6px / 色深比较一字未改，且 `:216` 补上「section 无框」防止双框漏检 |
| 既有断言是否被删弱 | 无。`results-kpi.spec.js` 10 例、`results-toasts.spec.js` 11 例全绿，用例总数由 220 增至 222（只增不减） |

---

## 六、观察项（非阻断）

- **O-01**：`m5-seq-table.md` 表头仍写「`npx playwright test`（220 passed）」，本轮已 222。属表头文字滞后，主控回填时一并更新。
- **O-02**：外框宽度复用内部线令牌 `--kpi-line`（`BatchKpiCards.vue:117` 与 `:129` 同一个 `1px`）。G476（455-01）只要求「外框比内部两线略明显」，现由颜色令牌区分（`--kpi-outer` vs `--dash-border`）达成，故不违反；但若日后单独调整内线粗细，会连带改外框——记作轻度耦合，不阻断。
- **O-03**：`452-08`（「G474 只决定内部线 1px，不把该 1px 默认为外框宽度」）是**作用域声明**，实现取同一 1px 令牌不构成违反（外框宽度本就无 Locked 值），本报告判 `in` 并在 3.5 表内注明。
- **O-04**：r8 表中 `349-01` 与 `349-03` 的括号说明互换（`349-01` 指向的实为 `locate` 尾部、`349-03` 指向的实为 `clearSearch`）。本轮已按当前文件改正（`300-304` / `305-309`），不影响判定。
- **O-05**：`411-15` 旧指针 `295-350` 跨度过宽（覆盖 8 个方法），本轮收窄为 `268-273`（`clearToasts` 只动 timers 与 toasts）。

---

## 七、gate 汇总（自己跑，未引用主控数字）

```
node --test                                   : tests 871 / pass 870 / fail 0 / skipped 1   （15.09s）
node tools/verify-batch-plan.mjs              : PASS V1–V7
node tools/verify-schedule.mjs                : PASS S6 后发需求对应 — 19 条 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04         : 已实现 106 / 未实现 205 / 待依赖 4 / PASS BATCH-TABLE B04
node tools/verify-readers.mjs                 : PASS ZERO-READER keys=823
单文件 >20000 B（代码扩展名，src+tests）      : GT20000_COUNT=0
npm run build                                 : ✓ built in 15.13s   BUILD_EXIT=0
npx playwright test results-toasts.spec.js    : 11 passed (36.2s)   PIPE_EXIT=0
npx playwright test results-kpi.spec.js       : 10 passed (7.4s)    PIPE_EXIT=0
```

gate 全绿不改变结论：本轮两条阻断都在 gate 覆盖不到的地方（证据索引与账目锚点）。

---

## 八、结论

- 三条 `out`：**E01 关闭、E02 关闭、E03 关闭**（均为真关闭，非表面关闭）。
- 受影响面 387 行逐行重判：`out + partial = 0`（`in=368 / 非义务=19`）。
- 40 个未受影响 seq 抽查：**36/40 成立，4/40 失效**（seq 417、418、419、429）。
- 新阻断 2 条：**R9-E01**（10 行 `tokens.json` 指针与令牌不符）、**R9-E02**（seq 表 30 个 `ResultsPage.vue` 锚点滞后）。
- 产品代码缺陷：**0**。

按 PASS 条件「40 个抽查全成立 + 无新阻断」，本轮不通过；两条阻断均为记账／证据索引，修正只需改行号，不需改产品代码。

FINAL: FAIL/2
