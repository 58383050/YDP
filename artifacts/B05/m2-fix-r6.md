# B05 M2 · 整改 r6（闭合一审增量 r7 `FAIL/1`：M2R7-01；并入 M2R7-04，登记 M2R7-02/03）

判据 = 项目最高要求（五项，原文见派单与 `AGENTS.md` 顶部）——逐条自证见 §5。
一审依据：`artifacts/B05/m2-first-review-r7.md` §6.1（M2R7-01 阻断＋最小修法）、§6.2（M2R7-02 观察）、§6.3（M2R7-03 观察）、§6.4（M2R7-04 记录层）、§2.2／§3.3（探针与覆盖力边界）。
基线指纹：`FILE=398 BYTES=26348 SHA=1e5589cb…42eabf`（r5 收工／一审 r7 开审）。
证据原文：`evidence/m2-fix-r6-{gate,probe,fp}.txt`。

## §1 M2R7-01 修法（`stale` 三条件 → 单一 `ownerVersion`）

### 1.1 被删条件原文（r5 版本，`src/web/waterfall/WaterfallPage.vue`）

```js
      // G-CAND-122：请求归属＝发起时的视图（viewId＋version；setWaterfallView 是唯一写入点，
      // 不另存「当前视图」）。
      const owner = { viewId: this.wf.viewId, version: this.wf.version };
      ...
        // 旧视图的等待中跳页已失效：响应不属于发起视图，或新视图已提交 → 整份丢弃
        // （不提交画面与页码、不回写锚点、不滚屏）。
        const stale =
          payload.viewId !== owner.viewId ||
          payload.version !== owner.version ||
          this.wf.version !== owner.version;
        if (stale) return;
      ...
        // 旧视图的失败与当前视图无关，不写进当前提示。
        if (this.wf.version !== owner.version) return;
```

删掉的两条：`payload.viewId !== owner.viewId`、`payload.version !== owner.version`；连同 `owner` 的 `viewId` 字段、注释「响应不属于发起视图」半句、「旧视图的失败与当前视图无关」一行（与上一行注释重复表示同一事实）。

**未写反证即停的理由（派单 §1.4 的前置条件）**：`payload.version` 在现有契约下不可能不同于 `ownerVersion`——请求串由 `pageQuery(this.wf, page)`（`:163`）与 `ownerVersion`（`:161`）同 tick 读同一 `this.wf`；服务端 `snapshot.js:53-62` 对不符一律 `{ok:false,'stale_view'}`、`routes.js:64` 转 **409**，只有校验通过才 `head(current)`，而 `head` 的 `viewId/version` 只取自刚校验的那份。本席探针复跑亦证：`COND MISS payload.version !== owner.version`、`COND_HITS=1`（§3）。

### 1.2 改后落点

| 步骤 | 位置 | 实现 |
|---|---|---|
| 记请求归属 | `WaterfallPage.vue:160-161` | `// G-CAND-122：记下请求发起时的视图版本（setWaterfallView 是唯一写入点，不另存视图状态）。` ＋ `const ownerVersion = this.wf.version;` |
| 成功分支判 | `:168-170` | 注释「请求发起后视图已换代（刷新/筛选重建）：旧结果与旧错误都不写进新视图（不提交画面与页码、不回写锚点、不滚屏）。」＋ `if (this.wf.version !== ownerVersion) return;` |
| 失败分支判 | `:176` | 同一条 `if (this.wf.version !== ownerVersion) return;`（`catch` 内，早于写 `refreshError`） |
| 未新增 | — | 无时间戳、无请求序号、无页缓存、无第二份视图状态、无 `items` 后置清洗；`applyView`（`:129`）仍是唯一 items/page 写入 |

改后 `seekTo` 原文（`:154-181`）：

```js
    async seekTo(page, { append = false } = {}) {
      // G121 原子提交：在途期由 pendingPage 拦下重复发起（不另存分页状态、不在追加后
      // 清洗 items）；「已完成不重复追加」由模板末页入口保证——提交后 page 追上
      // pageCount，按钮随 v-if="pageCountKnown && page < pageCount" 消失。
      if (this.pendingPage !== null) return;
      this.pendingPage = page;
      // G-CAND-122：记下请求发起时的视图版本（setWaterfallView 是唯一写入点，不另存视图状态）。
      const ownerVersion = this.wf.version;
      try {
        const qs = pageQuery(this.wf, page);
        const payload = await fetch(`/api/waterfall/page?${qs}`).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        });
        // 请求发起后视图已换代（刷新/筛选重建）：旧结果与旧错误都不写进新视图
        // （不提交画面与页码、不回写锚点、不滚屏）。
        if (this.wf.version !== ownerVersion) return;
        this.applyView(payload, { append });
        this.refreshError = '';
        if (!append) window.scrollTo(0, 0); // 加载更多保留当前滚动位置（连续浏览）
      } catch (err) {
        // G121/G122：失败保留旧页并给出原因——与刷新失败同一提示位（不建第二套错误状态机）。
        if (this.wf.version !== ownerVersion) return;
        this.refreshError = String(err?.message ?? err);
      } finally {
        this.pendingPage = null;
      }
    },
```

### 1.3 既有保证未回归

| 保证 | 位置 | 状态 |
|---|---|---|
| 同视图双击只发起一次 | `:158` `pendingPage` 在途守卫 | 保持（e2e `paging.spec.js:7` 绿：`REQS=1`／45 张） |
| 末页入口收起 | 模板 `:22` `v-if="pageCountKnown && page < pageCount"` | 保持（`:23` 仍是唯一按钮） |
| 同视图失败提示 | `:177` 写同一 `refreshError` | 保持（`paging.spec.js:46` 绿） |
| 旧成功/旧失败被挡 | `:170`／`:176` | 保持（`paging.spec.js:137`／`:178` 两条 r5 新例绿） |

## §2 五条非阻断落点

| 编号 | 位置（改后） | 处理 |
|---|---|---|
| M2R7-04a | `artifacts/B05/m2-fix-r5.md` §1.1 表 | `:168-175` → **`:169-175`**；`:178-182` → **`:179-183`**（一审核定的 r5 时点实况）。表后加一句：r6 已把三条件收成 `ownerVersion`，同一块现行为 `:161`／`:170`／`:176` |
| M2R7-04b | `artifacts/B05/m2-report.md` §13 | 记「方案实测 **147006 B**（sha256 前缀 `78da6a8b…`，无 BOM）；派单 147098 为主控笔误，已按实测改记」 |
| M2R7-02 | `m2-report.md` §13 | 观察登记：两次刷新响应乱序可回退 `wf.version`（`:186-199` `onStrictChange` 无在途互斥、`:203-219` `refreshView` 的 `applyView` 无归属判）；属既有行为，G-CAND-122 只覆盖「等待中的旧快照跳页」，本轮不改代码，留待 M3 页码面一并判 |
| M2R7-03 | `m2-report.md` §13 | 观察登记：旧分页在途时新视图「加载更多」被 `pendingPage`（`:158`）吞掉，需再点一次；不错数据，留待 M3 参考 |
| M2R7-01 自证同步 | `m2-fix-r5.md` §6.4、§6.5；`m2-report.md` §12 第 4／5 条 | 删去「服务端响应的 `viewId/version` 是判据事实」「未加不可达分支」「`owner`＋一处 `stale`」三处与实物不符的表述，改为现状：唯一判据＝`ownerVersion`；`§12` 首条 M2S3-01 段末加同口径更正句 |

三条自证更正均**就地改**，未留追加式「更正段」（第 5 项）：`m2-fix-r5.md` 的两处在段内直接替换；`m2-report.md` §12 的两处以「**（r6 更正）**」紧随原句说明被取代的事实，因为 §12 是 r5 时点记录、其数字与探针仍属 r5 证据，删掉会破坏证据链。

## §3 gate 与探针原文

见 `evidence/m2-fix-r6-gate.txt`、`evidence/m2-fix-r6-probe.txt`。摘要：

| 组 | 命令 | 结果 |
|---|---|---|
| 单测 | `node --test` | `936 tests / 935 pass / 0 fail / 1 skip`（EXIT=0） |
| E2E | `node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r6pw` | **37 passed (18.2s)**；原 4 例仍 `7/46/69/97`，r5 两例仍 `137/178` |
| 校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B05` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B05` / `PASS ZERO-READER keys=863` |
| 体积 | `src,tests` >20000 B | `ALL_COUNT=2 / CODE_COUNT=0`（两件 `.json` 为登记数据） |
| 指纹 | `node D:/tmp/b05-fp.cjs` | 见 §4 |
| 探针 | `node r6-probe.tmp.mjs`（仓外脚本，跑后删） | `COND_HITS=1`（只 `this.wf.version !== ownerVersion` 命中）；`AFTER_OLD_PAGE_RESPONSE={"version":2,"viewId":"wf-1-1700000000000","page":1,"items":40}` |

探针原文：

```text
REQ={"viewId":"wf-1-1700000000000","version":1,"page":"2"}
RESP={"viewId":"wf-1-1700000000000","version":1,"page":2,"items":5}
BEFORE_REFRESH={"version":1,"viewId":"wf-1-1700000000000","page":1,"pendingPage":2}
FRESH={"version":2,"viewId":"wf-1-1700000000000","page":1}
AFTER_OLD_PAGE_RESPONSE={"version":2,"viewId":"wf-1-1700000000000","page":1,"items":40}
COND MISS  payload.viewId !== owner.viewId
COND MISS  payload.version !== owner.version
COND HIT   this.wf.version !== ownerVersion
COND_HITS=1
```

## §4 新指纹

```text
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132
```

改前 `SHA=1e5589cb18de82a3c4a6f6e58786c69eaf67bc111d695dfddf6c51828542eabf`；变化仅 `WaterfallPage.vue` **11906 → 11626 B**（−280 B，删两条析取项与重复注释半句）。`tests/` 零写入，文件数 398 与清单字节 26348 未变。

## §5 五项自证（逐条表态）

1. **功能完整**：M2R7-01 的修法有落点（`:161`／`:170`／`:176`）＋探针（`COND_HITS=1`、`AFTER_OLD_PAGE_RESPONSE` 未回滚）＋e2e（r5 两例 `137`／`178` 绿、原 4 例绿）；未丢 seq，25 行判定不变（13/12/0）。**成立。**
2. **模块化**：只改既有 `seekTo` 内的判据形态，无新文件、无新层；领域与 UI 分层未变；`CODE_COUNT=0`。**成立。**
3. **禁止补丁套补丁**：同一规则仍只有一个提交点（`seekTo`），判据由三条收为一条，`applyView` 仍是唯一 items/page 写入；无覆写、无旁路、无兼容层。**成立。**
4. **禁止给不存在的东西加判定**：本轮是**减少**判定——删去两条在本契约下不可能为真的析取项（一审已实证恒假）与两处重复/失实注释；未新增任何判据、公开面或回退分支。**成立。**
5. **必须留下良好的修改空间**：归属事实只由一个局部数值 `ownerVersion` 表示（不再两处表示同一事实）；M3 页码面在同一处复用；记录层就地改，无追加式更正段。**成立。**

## §6 记录层同步清单

| 文件 | 处理 |
|---|---|
| `artifacts/B05/m2-report.md` | 新增 **§13**（r6 节：修法、四条非阻断、gate、五项自证）；§12 两处自证与首条 M2S3-01 段末就地加「（r6 更正）」句 |
| `artifacts/B05/m2-fix-r5.md` | §1.1 两处行号改准＋表后一句 r6 注；§6.4／§6.5 两处自证就地更正 |
| `artifacts/B05/m2-seq-table.md` | **未改**：25 行不含 121/122（义务随 seq 114/115），判定仍 13/12/0 |
| `artifacts/B05/m2-fix-r6.md`、`evidence/m2-fix-r6-{gate,probe,fp}.txt` | 本单新建 |

派单写「`m2-report.md` §12 追加本节」；因 §12 已是 r5 节（保留其数字与探针作 r5 证据），本单把 r6 节落在 **§13**，并在 §12 内就地标明被取代处——避免同号两用造成同事实重复表示。

## §7 与五项冲突

无。唯一阻断项的修法与第 3／4／5 项同向（减少判定、消掉两处表示），M2R7-02/03 属既有行为且不在 G-CAND-122 强制子句内，按观察登记不改代码。

---

**范围声明**：本轮只改 `src/web/waterfall/WaterfallPage.vue`（`:160-161`、`:168-170`、`:176`）与 `artifacts/B05/` 下的报告/证据/记录层三个 md（`m2-report.md`、`m2-fix-r5.md`、新建 `m2-fix-r6.md` 与三份证据）。`tests/` 零写入；`src/server/main.js`、方案、`fill.json`、`rule-table.md`、`sources/frozen/`、既有审核报告、20 KB 阈值、`playwright.config.js` 均未动；未执行 `git commit`／`checkout`／`stash`；`dist/web` 因 `WaterfallPage.vue` 改动**已重建**（`index-BgD0UntK.js`，e2e 跑的是新包）。
