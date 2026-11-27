# B05 M2 · 整改 r5（闭合二审增量 r3 `FAIL/1`：M2S3-01）

判据 = 项目最高要求（五项，原文见派单）——逐条自证见 §6。
二审依据：`artifacts/B05/m2-second-review-r3.md` §3.1（M2S3-01 阻断）、§3.2（修法边界）、§3 尾部（M2S3-02 非阻断）。
基线指纹：`FILE=398 BYTES=26348 SHA=53d0105a…d01e9615`（r4 收工／二审 r3 记录）。
证据原文：`evidence/m2-fix-r5-{red,green,gate,probe,fp}.txt`。

## §1 M2S3-01 修法与归属判据

### 1.1 修法（只落既有 `seekTo`，不新增状态）

| 步骤 | 位置 | 实现 |
|---|---|---|
| 记请求归属 | `src/web/waterfall/WaterfallPage.vue:160-162` | `const owner = { viewId: this.wf.viewId, version: this.wf.version };`——取自既有 `wf`（`shell/store.js` 的 `setWaterfallView` 仍是唯一写入点），不新造第二份「当前视图」，无时间戳。 |
| 提交前判归属 | `:169-175` | `const stale = payload.viewId !== owner.viewId \|\| payload.version !== owner.version \|\| this.wf.version !== owner.version; if (stale) return;`——旧视图的等待中跳页整份丢弃：不写 `items`／`pageCount`／`page`，不 `writeAnchor`，不 `scrollTo`。 |
| 失败同样按归属 | `:179-183` | `catch` 内 `if (this.wf.version !== owner.version) return;`——旧视图的失败不写进新视图的 `refreshError`。 |
| 既有保证保留 | `:158`／模板 `:22`／`:188`（`loadMore` 唯一调用方） | 同视图双击仍由 `pendingPage` 拦一次发起；末页入口仍由 `pageCountKnown && page < pageCount` 收起；同视图失败仍按 G121/G122 写同一提示位并保留旧页。 |

（上表行号按 r5 时点；r6 已把三条件收成单一 `ownerVersion` 判据，同一块的现行为 `:161`／`:170`／`:176`，见 `m2-fix-r6.md` §1。）

改后 `seekTo` 原文（`:154-190`，r5 时点）：

```js
    async seekTo(page, { append = false } = {}) {
      // G121 原子提交：在途期由 pendingPage 拦下重复发起（不另存分页状态、不在追加后
      // 清洗 items）；「已完成不重复追加」由模板末页入口保证——提交后 page 追上
      // pageCount，按钮随 v-if="pageCountKnown && page < pageCount" 消失。
      if (this.pendingPage !== null) return;
      this.pendingPage = page;
      // G-CAND-122：请求归属＝发起时的视图（viewId＋version；setWaterfallView 是唯一写入点，
      // 不另存「当前视图」）。
      const owner = { viewId: this.wf.viewId, version: this.wf.version };
      try {
        const qs = pageQuery(this.wf, page);
        const payload = await fetch(`/api/waterfall/page?${qs}`).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        });
        // 旧视图的等待中跳页已失效：响应不属于发起视图，或新视图已提交 → 整份丢弃
        // （不提交画面与页码、不回写锚点、不滚屏）。
        const stale =
          payload.viewId !== owner.viewId ||
          payload.version !== owner.version ||
          this.wf.version !== owner.version;
        if (stale) return;
        this.applyView(payload, { append });
        this.refreshError = '';
        if (!append) window.scrollTo(0, 0); // 加载更多保留当前滚动位置（连续浏览）
      } catch (err) {
        // G121/G122：失败保留旧页并给出原因——与刷新失败同一提示位（不建第二套错误状态机）；
        // 旧视图的失败与当前视图无关，不写进当前提示。
        if (this.wf.version !== owner.version) return;
        this.refreshError = String(err?.message ?? err);
      } finally {
        this.pendingPage = null;
      }
    },
```

### 1.2 修法边界逐条对照（二审 §3.2 / 派单 §1）

| 边界要求 | 落地 |
|---|---|
| 发起前用既有事实记归属（不新造「当前视图」） | `:162` 只读 `this.wf.viewId/version`；`setWaterfallView` 未改、仍唯一写入 |
| 提交前判「响应归属不一致」或「当前版本已变」→ 丢弃，不写 items/pageCount/page、不 `writeAnchor`、不 `scrollTo` | `:171-175` 单一 `stale` 判据后 `return`，`applyView`（`:176`，内含 `writeAnchor`）与 `scrollTo`（`:179`）均在其后 |
| 失败反馈同样按归属判 | `:182` |
| 保留同视图双击拦截、同视图失败提示、正常加载下一页/跳页 | 探针 `SAME_VIEW_DOUBLE`、`SAME_VIEW_FAILURE`；e2e 既有 4 例全绿 |
| 禁止：分页缓存、`items` 后置清洗、第三个页码状态、时间戳机制 | 均未引入（无新字段、无 `Set` 清洗、无第三个 page 变量） |

## §2 新用例与红→绿

### 2.1 新用例（追加在既有 `tests/e2e/waterfall/paging.spec.js`，未新建 spec）

| 行 | 用例名 | 断言要点 |
|---|---|---|
| `:137` | `121/122 旧视图在途页不得回滚新筛选（G-CAND-122）` | 真实 UI 交错：45 张首屏 → 点「加载更多」（`page.route` 里 `route.fetch()` 让服务端真实生成第 2 页，再挂起不送）→ 点 `filter-strict` → 等 `/api/waterfall/refresh` 提交 → 放行旧响应 → `{version, viewId, page, items}` 必须等于新快照 `{fresh.version, fresh.viewId, 1, 40}`，且 DOM 卡数仍 40 |
| `:178` | `121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）` | 同一交错，旧响应改为 500 → `waterfall-refresh-error` 计数 0，卡数仍 40 |

两条都只用真实可见控件（`waterfall-load-more`、`filter-strict`）与真实 HTTP，不调组件方法、不伪造 JSON。

### 2.2 红态（未修代码；dist 为 r4 构建产物）

原文见 `evidence/m2-fix-r5-red.txt`：

```text
  1) [chromium] › paging.spec.js:137:1 › 121/122 旧视图在途页不得回滚新筛选（G-CAND-122）
    Error: expect(received).toEqual(expected) // deep equality
    - Expected  - 3
    + Received  + 3
      Object {
    -   "items": 40,
    -   "page": 1,
    -   "version": 2,
    +   "items": 45,
    +   "page": 2,
    +   "version": 1,
        "viewId": "wf-1-1700000000000",
      }
    at paging.spec.js:171:19

  2) [chromium] › paging.spec.js:178:1 › 121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）
    Error: expect(locator).toHaveCount(expected) failed
    Locator:  getByTestId('waterfall-refresh-error')
    Expected: 0
    Received: 1
  2 failed
```

### 2.3 绿态（修后 `npm run build` 再跑同两例）

```text
[1/2] › paging.spec.js:137:1 › 121/122 旧视图在途页不得回滚新筛选（G-CAND-122）
[2/2] › paging.spec.js:178:1 › 121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）
  2 passed (6.6s)
```

### 2.4 行为探针（三类关系同时验证）

原文见 `evidence/m2-fix-r5-probe.txt`：

```text
SAME_VIEW_DOUBLE={"version":1,"page":2,"items":45,"unique":45,"pendingPage":null,"refreshError":""} REQS=1
BEFORE_REFRESH={"version":1,"page":1,"items":40,"unique":40,"pendingPage":2,"refreshError":""}
AFTER_REFRESH={"version":2,"items":40}
AFTER_STALE_SUCCESS={"version":2,"page":1,"items":40,"unique":40,"pendingPage":null,"refreshError":""}
SAME_VIEW_FAILURE={"version":1,"page":1,"items":40,"unique":40,"pendingPage":null,"refreshError":"HTTP 500"}
AFTER_STALE_FAILURE={"version":3,"page":1,"items":40,"unique":40,"pendingPage":null,"refreshError":""}
```

- 同视图双击：仍 1 次请求、45 张、无重复（原 G121 义务不回归）。
- 旧成功响应：version/page/items 全部保持新快照值（G-CAND-122 目标）。
- 同视图失败：仍提示 `HTTP 500`（对照组，未被本轮改坏）。
- 旧视图失败：新视图提示为空（第二段义务）。
- `version=3` 是该段先 `page.reload()` 后建立的新快照版本，与旧分页请求的归属（1）不同，判据成立。

## §3 既有用例零改动证明

| 证据 | 原文 |
|---|---|
| `paging.spec.js` 原 4 例行号不变 | `--list`：`7`／`46`／`69`／`97`，与 r3 拆分、r4 记录逐字相同；新例只在 `137`／`178`（若在文件头中部改动，行号必平移） |
| 用例总数 | waterfall e2e 由 r4 的 **35 passed** 增至 **37 passed**（+2＝新增两例，无删改） |
| `waterfall.spec.js` 未写 | mtime `11-16 02:57`（r3 拆分时点），本轮为 `03:43` 之后的编辑只在 `paging.spec.js` |
| 断言语义未变 | 原 4 例在 r5 全量中全部通过（`paging.spec.js:7/:46/:69/:97` 三处可见于 gate 原文的 waterfall 清单） |

`paging.spec.js` 体积：6790 → **10408 B**（仍 < 20000，钩子口径 `CODE_COUNT=0`）。

## §4 gate（六组，均本轮亲跑）

1. `node --test`：`tests 936 / pass 935 / fail 0 / skipped 1`（EXIT=0）。
2. `node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r5-pw`：**37 passed (18.6s)**（先 `export PATH="/c/Program Files/nodejs:$PATH"`；未改 `playwright.config.js`；未用 `test-results/`）。
3. 红→绿：见 §2.2／§2.3（红 EXIT=1，绿 EXIT=0）。
4. 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=863`。
5. 体积：`ALL_COUNT=2 / CODE_COUNT=0`（两件均为登记数据文件 `tag-cn.json`、`pinyin-table.json`）。
6. 指纹：见 §5。

另：`npm.cmd run build` 成功（`index-CE7Dowom.js` 354.20 kB），`dist/web` 已按本轮源码重建——e2e 跑的是含归属判据的新包。

## §5 新指纹

```text
FILE=398 BYTES=26348
SHA=1e5589cb18de82a3c4a6f6e58786c69eaf67bc111d695dfddf6c51828542eabf
```

改前 `SHA=53d0105a98e6e9e47b98984539a4958995fe0db6b417036154112312d01e9615`；变化仅两件：`WaterfallPage.vue` 11160 → 11906 B、`paging.spec.js` 6790 → 10408 B；文件数不变。

## §6 五项自证

1. **功能完整**：G-CAND-122 的「等待中旧快照跳页必须失效」有落地位置（`:162`／`:171-175`／`:182`）＋红→绿两段实测＋探针四个状态；同视图既有义务（双击一次、失败提示、正常加载）均有对照证据，未丢 seq。**成立。**
2. **模块化**：改动落在既有 `seekTo` 一处，无新文件（新例进既有分页 spec）、无新层；领域与 UI 分层未变；`CODE_COUNT=0`。**成立。**
3. **禁止补丁套补丁**：不是「追加后再清洗」或「覆写回滚」，而是让唯一提交点按请求归属拒绝过期结果；`applyView` 仍是唯一写入 items/page 的函数。**成立。**
4. **禁止给不存在的东西加判定**：判据消费的是 store 唯一写入的 `wf.version` 与请求发起时的版本值；未加时间戳猜测、未新增公开面。**（r6 更正）** 原句「服务端响应的 `viewId/version` 也是判据事实、未加不可达分支」与实物不符——服务端对版本不符一律 409、成功载荷必然回显请求值，故 `payload.viewId/version` 两条析取项恒假，已由 r6 删除，现只剩 `this.wf.version !== ownerVersion` 一条判据（见 `m2-fix-r6.md` §1）。
5. **必须留下良好的修改空间**：归属判据＝一个局部数值 `ownerVersion`＋成功/失败两条同形早退（r6 收窄后的现状），M3 页码面在同一处复用；记录层只在 `m2-report.md` 加一节，seq 表未改，无重复表示。**成立。**

## §7 记录层同步

| 文件 | 处理 |
|---|---|
| `artifacts/B05/m2-report.md` | 追加 §12（本节摘要＋证据指针＋五项目证）；旧段不改 |
| `artifacts/B05/m2-seq-table.md` | **未改**：25 行不含 121/122（其义务随 seq 114/115，方案跟随行），行 42 的 `paging.spec.js` 指针 r3 已就位；判定仍 13/12/0。改即凭空加行/重复表示 |

## §8 与五项冲突

无。修法边界与最高要求 1（G-CAND-122 明文）与第 4 项（判真实存在的事实、不写不可达分支）同时成立，无需变通；M2S3-02 属方案表头措辞，方案由主控改，与本轮实现无关。

---

**范围声明**：本轮只改 `src/web/waterfall/WaterfallPage.vue`（r5 时点 `:160-162`、`:169-175`、`:179-183`；r6 起三条件已收为 `ownerVersion` 单判据，见 `m2-fix-r6.md` §1）、`tests/e2e/waterfall/paging.spec.js`（文件尾追加两例，原 4 例逐字未动）、`artifacts/B05/{m2-report.md,m2-fix-r5.md}` 与 `evidence/m2-fix-r5-*.txt`。`tests/e2e/waterfall/waterfall.spec.js` 未写；`src/server/main.js`、方案、`fill.json`、`rule-table.md`、`sources/frozen/`、既有审核报告均未动；`dist/web` 因 `WaterfallPage.vue` 改动**已重建**。
