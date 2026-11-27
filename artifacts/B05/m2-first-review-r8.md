FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r8

本轮基线为一审增量 r7（`artifacts/B05/m2-first-review-r7.md`，`FAIL/1`＝M2R7-01 两条恒假析取项；M2R7-02/03/04 非阻断），对象是整改 r6（`m2-fix-r6.md` ＋ `evidence/m2-fix-r6-{gate,probe,fp}.txt`）。只判 M2R7-01 的闭合、功能面未回归、五条非阻断落点、I1/I2/I3 与 gate；不重判 25 行全量表、不填 G 行终态。

**结论**：M2R7-01 **闭合**——`seekTo` 内只剩一个局部数值 `ownerVersion` 与两条同形判据（成功 `:170`／失败 `:176`），`payload.viewId`／`payload.version` 两条与「响应不属于发起视图」注释已删净；判据有真实消费（旧成功被整份丢弃、旧失败不写提示、锁不泄漏），注释与实物一致。功能面未回归（37 passed、原 4 例与两条 r5 新例全绿、双击仍 1 次请求、同视图失败仍提示、末页入口仍由模板 `:22` 管）。五条非阻断落点均已落地，其中 M2R7-02/03 落在 `m2-report.md` §13 而非派单写的 §12（内容齐、§12 留指针），见 §4。阻断 0，非阻断观察 3 条（§7）。

## §1 增量资格／指纹／改动面

### 1.1 增量资格

- 基线为同一审核链上一轮的 `FAIL/1`，不是整改自述；对象是 r7 §6.1 给出的最小修法与 §6.2—§6.4 的非阻断落点。
- 范围按派单限定：M2R7-01 三件事、功能面、五条落点、I1/I2/I3、gate。未自行扩大为全量复判。
- 方案未在本轮改动（`construction-plan.md` 仍 03:43／147006 B），故不涉方案语义。

### 1.2 指纹（开审）

亲跑 `node D:/tmp/b05-fp.cjs`：

~~~text
FILE=398 BYTES=26348
SHA=4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132
~~~

与 `m2-fix-r6.md` §4 报的值逐字相同；改前（r5 收工／r7 开审）为 `1e5589cb…42eabf`。

### 1.3 改动面（独立核）

`src,tests` 内 mtime ≥ 03:54 的文件**只有一件**：

| 文件 | 大小 | mtime | 变化 |
|---|---:|---|---|
| `src/web/waterfall/WaterfallPage.vue` | 11906 → **11626**（−280 B） | 03:59:15 | `stale` 三条件收为 `ownerVersion` 单判据，删两条析取项与半句注释 |

- `tests/` 零写入：`paging.spec.js` 仍 10408 B／mtime 03:43:59（r5 追加时点），`waterfall.spec.js` 仍 14284 B／02:57。
- 其余 `src` 文件均停 02:50（`waterfall-model.js`／`routes.js`／`main.js` 等）。
- `dist/web/assets/index-BgD0UntK.js` 构建于 **03:59:44**，晚于源码改动 29 秒 → 本轮 e2e 跑的是含单判据的新包（旧包 `index-CE7Dowom.js` 已不在目录内）。
- 记录层（按声明实核）：`m2-report.md` §12 两处加「（r6 更正）」＋新增 §13；`m2-fix-r5.md` §1.1 行号改准＋表后注、§6.4／§6.5 就地更正；`m2-seq-table.md` 仍 03:14（未改）。

## §2 M2R7-01 是否闭合

### 2.1 ① 删除是否净

~~~text
$ grep -rn "payload.viewId\|payload.version\|owner.viewId\|owner\.version" src tests
src/web/waterfall/WaterfallPage.vue:137:      setWaterfallView({ viewId: payload.viewId, version: payload.version, page: payload.page });

$ grep -n "stale\|响应不属于发起视图\|owner" src/web/waterfall/WaterfallPage.vue
161:      const ownerVersion = this.wf.version;
170:        if (this.wf.version !== ownerVersion) return;
176:        if (this.wf.version !== ownerVersion) return;
~~~

- `seekTo`（`:154-181`）内**零命中**：`owner`、`stale`、`payload.viewId`、`payload.version` 均不再出现；「响应不属于发起视图」半句已删。
- 全仓唯一残留 `:137` 是 `applyView` 里写 store 的那一句（`setWaterfallView({ viewId: payload.viewId, version: payload.version, page })`）——它是 `wf` 的唯一写入点，**不是**判据，也不可删。派单 §1.1 写「grep 应为 0」，实测为 1；按语义核（判据面 0、写入面 1）判删除已净，属派单口径与实况的差异，见 §7 N2。

### 2.2 ② 两个分支各一条判据，无恒假/等价冗余

改后 `seekTo` 原文（`:154-181`）：

~~~js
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
~~~

- 成功分支（`:170`）与失败分支（`:176`）各一条 `this.wf.version !== ownerVersion`，两条不在同一路径上，不构成互相等价；`ownerVersion` 只在 `:161` 赋值一次，是局部数值、非响应式字段。
- 该判据比较的是「当前 store 版本」与「请求发起时版本」，两者可因刷新/筛选重建而不同——不是上层已保证的不变量，也不存在恒假析取项。
- 上一轮被判的两条（`payload.viewId !== owner.viewId`、`payload.version !== owner.version`）已物理删除，不是注释掉或分支绕过。

### 2.3 ③ 判据有真实消费（本轮独立探针）

脚本 `D:/tmp/r8-probe.mjs`（仓外，真实服务＋Chrome `channel:'chrome'`，临时库与浏览器 `finally` 关闭）：

~~~text
STALE_SUCCESS={"version":2,"page":1,"items":40,"pendingPage":null,"refreshError":""}
REQ={"viewId":"wf-1-1700000000000","version":"1","page":"2"} RESP={"version":1,"page":2,"items":5}
NEW_VIEW_LOADMORE={"version":2,"page":2,"items":45,"pendingPage":null,"refreshError":""}
STALE_FAILURE={"version":4,"page":1,"items":40,"pendingPage":null,"refreshError":""} BANNER=0
~~~

- `STALE_SUCCESS`：旧视图（v1/page=2/5 张）的真实响应被整份丢弃——version 仍 2、page 仍 1、items 仍 40；若判据未生效，`applyView` 会把 items 变 45、page 变 2。判据命中即此分支。
- `NEW_VIEW_LOADMORE`：同一次交错后锁已释放（`pendingPage=null`），在新视图上再点「加载更多」得到 page=2／45 张——`finally` 未被早退绕过，正常分页能力保留。
- `STALE_FAILURE`：旧视图失败不写进新视图提示（`refreshError=""`、`BANNER=0`），失败分支的判据同样命中。

### 2.4 注释与实物是否一致

| 注释 | 实物 | 判定 |
|---|---|---|
| `:160`「记下请求发起时的视图版本（`setWaterfallView` 是唯一写入点，不另存视图状态）」 | `:161` 只取 `this.wf.version`；`setWaterfallView` 定义 `store.js:258`、唯一调用 `:137` | 一致 |
| `:168-169`「请求发起后视图已换代（刷新/筛选重建）：旧结果与旧错误都不写进新视图（不提交画面与页码、不回写锚点、不滚屏）」 | `:170` 早退在 `applyView`（含 `writeAnchor`）与 `scrollTo` 之前；失败侧由 `:176` 早退在 `refreshError` 之前 | 一致 |
| `:175`「失败保留旧页并给出原因——与刷新失败同一提示位」 | `:177` 写同一 `refreshError`，模板 `:13-15` 同一提示条 | 一致 |

### 2.5 结论

M2R7-01 **闭合**：三条判据收为一条有真实消费的判据，两条恒假项与误导性注释已删，未新增状态、未新增公开面、未留下第二条视图事实。第 4／5 项在本轮改动面成立。

## §3 功能面未回归

| 项 | 证据 |
|---|---|
| waterfall e2e 全量 | 本轮亲跑 **37 passed (18.1s)**（§6.2） |
| 原 4 例名与断言未改 | `--list`：`7`／`46`／`69`／`97`，与 r3 拆分、r4、r5、r7 记录逐字相同；`paging.spec.js` mtime 03:43:59（r6 未写） |
| 两条 r5 新例仍通过 | `:137`、`:178` 在 37 passed 之列（§6.2 原文） |
| 同视图双击仍 `pageRequests===1` | 探针 `SAME_VIEW_DOUBLE={"version":6,"page":2,"items":45,"pendingPage":null,"refreshError":""} UNIQUE=45 REQS=1`；e2e `:7` 绿 |
| 同视图失败仍写提示 | 探针 `SAME_VIEW_FAILURE={"version":5,"page":1,"items":40,"pendingPage":null,"refreshError":"HTTP 500"}`；e2e `:46` 绿 |
| 末页入口仍由模板 `:22` 管 | `:22` `v-if="pageCountKnown && page < pageCount"`、`:23` 唯一按钮，本轮未改；e2e `:7` 末段 `toHaveCount(0)` 绿 |
| `applyView` 仍是唯一 items/page 写入 | `:134` 未改，`grep "new Set" WaterfallPage.vue` → 0 |

## §4 五条非阻断落点

| # | 要求 | 实测 | 判定 |
|---|---|---|---|
| 1 | `m2-fix-r5.md` §1.1 两处行号按实改准 | 现为 `:169-175`（提交前判归属）与 `:179-183`（失败按归属），与 r7 §6.4 指出的实况一致；表后加注「r6 后同一块现行为 `:161`／`:170`／`:176`」 | 闭合 |
| 2 | 方案体积按 147006 B 记 | `m2-report.md` §13 记「实测 147006 B（sha256 前缀 `78da6a8b…`，无 BOM）」；本轮亲测 `wc -c` = 147006、sha256 前缀 `78da6a8b` | 闭合 |
| 3 | `m2-report.md` 登记 M2R7-02（两次刷新乱序可回退 version，既有行为、不改码、留 M3） | §13 有专条：`WaterfallPage.vue:186-199`（`onStrictChange` 无在途互斥）／`:203-219`（`refreshView` 无归属判），并写明「属既有行为（r4 起同形）、G-CAND-122 只覆盖跳页、本轮不改、留待 M3」 | 闭合（落点 §13，非派单写的 §12，见 §7 N3） |
| 4 | 同上登记 M2R7-03（在途锁吞掉一次新视图点击） | §13 有专条：`:158` `pendingPage` 吞点击、需再点一次、不错数据、留 M3 参考 | 闭合（同上落点说明） |
| 5 | `m2-fix-r5.md` §6.4／`m2-report.md` §12 自证句按 r6 结构改写，不留「未加不可达分支」这类相反表述 | 两处均已改为「判据消费的是 store 唯一写入的 `wf.version` 与请求发起时的版本值」，并附「（r6 更正）」说明原句与实物不符；整改件内仅 2 处且均为**被否定的引文**（`m2-fix-r5.md:172` 引原句并写明「与实物不符」；`m2-fix-r6.md:92` 列被删表述）；另 `m2-first-review-r7.md:270` 是本席上一轮报告原话、本报告因引用该串亦会出现一处，均无以现在时断言 | 闭合 |

补充：`m2-report.md` §12 的「（r6 更正）」共两处（红→绿条、五项自证第 4 条），第 5 条自证已改为「`ownerVersion`＋成功/失败两条同形早退」；§13 另有一条 M2R7-01 专条完整陈述现行判据。§12 首条 M2S3-01 段末未见更正句（`m2-fix-r6.md` §2 声称已加），列为 §7 N1，非阻断。

## §5 I1／I2／I3

| 项 | 判定 | 本席证据与边界 |
|---|---|---|
| I1 改动完备性 | **成立** | `src,tests` 仅 1 件（`WaterfallPage.vue`，11906→11626，mtime 03:59:15），`tests/` 零写入；其余 `src` 停 02:50；记录层三处与声明逐一对上（§1.3）。无暗改：判据面 grep 只剩 `ownerVersion` 三条，`stale`／`owner` 零残留。 |
| I2 红→绿 | **成立（按本条性质）** | M2R7-01 是**结构性**缺陷（两条恒假析取项），不存在行为红态——删它们不改变任何可观察行为。因此本条的「红」是 r7 的 grep/契约证明（两条件恒假），「绿」是删后 `seekTo` 零残留＋行为不变：本轮亲跑 37 passed、探针四态与 r5 绿态逐值相同。行为面的红→绿仍由 r5 证据（`m2-fix-r5-red.txt`／`-green.txt`，`items 45/2/1` → `40/1/2`、`banner 1` → `0`）承担；本轮**未改任何测试**（`paging.spec.js` mtime 03:43:59），不是改测试造绿。 |
| I3 消费端反证 | **成立** | `ownerVersion` 为请求内局部数值（`:161`），无新 `data` 字段、无时间戳、无缓存、无第二份视图状态；`wf.version` 的唯一写入点仍是 `setWaterfallView`（`store.js:258`，唯一调用 `:137`）。判据有真实消费：旧成功被丢弃（items 40／page 1／version 2）、旧失败不写提示（banner 0）、锁释放后新视图可正常加载（page 2／45）。 |

## §6 gate 亲跑原文

全部本轮亲跑；E2E 用 `--output=D:/tmp/b05-r8-pw`，未改 `playwright.config.js`、未用 `test-results/`。

### 6.1 `node --test`

~~~text
$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17173.7214
~~~

### 6.2 waterfall E2E

~~~text
$ export PATH="/c/Program Files/nodejs:$PATH"
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --reporter=line --output=D:/tmp/b05-r8-pw
[31/37] [chromium] › tests\e2e\waterfall\paging.spec.js:137:1 › 121/122 旧视图在途页不得回滚新筛选（G-CAND-122）
[36/37] [chromium] › tests\e2e\waterfall\paging.spec.js:178:1 › 121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）
  37 passed (18.1s)
~~~

一次跑完自行退出（exit 0），无 WebServer 收尾挂起。

### 6.3 四支校验器

~~~text
$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=863
~~~

### 6.4 体积（钩子口径）

~~~text
266981 src\server\pinyin-table.json
388749 src\server\tag-cn.json
ALL_COUNT=2 CODE_COUNT=0
~~~

两件超限均为登记数据文件（`.json`）；代码文件 `CODE_COUNT=0`，`WaterfallPage.vue` 11626 B。

### 6.5 指纹（收尾）

~~~text
FILE=398 BYTES=26348
SHA=4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132
~~~

与开审相同：审核期间候选未被改动。

## §7 新引入问题

**阻断：0。** 本轮改动只删判据、收窄注释，未新增状态、公开面、回退分支或第二处事实表示；无功能回归（§3）。以下三条为口径/记录层观察，均不影响五项判定。

### N1 · 非阻断（记录层）：`m2-fix-r6.md` §2 声称「§12 首条 M2S3-01 段末加同口径更正句」，实测该条末无更正句

- `m2-report.md` §12 的「（r6 更正）」实际只有两处：红→绿条、五项自证第 4 条。首条 M2S3-01 仍以现在时写「`:171-175` 提交前判『响应 viewId/version ≠ 归属，或当前 `wf.version` 已不是归属』」，行号与判据形态都已被 r6 取代（现行 `:161`／`:170`／`:176`，单判据）。
- 影响有限：§12 是 r5 时点记录、紧邻的红→绿条已写明两条恒假并指向 §13，§13 完整陈述现状，读者不致误读为现行实现。
- 建议（不代写）：在该条末补一句与 §13 同口径的更正，或把该条改为过去时并注明「r5 时点」。属记录层，改后不需重跑 gate。

### N2 · 非阻断（口径）：派单要求 `grep "payload.viewId\|payload.version\|owner.viewId" src` 为 0，实测 1

- 唯一命中是 `WaterfallPage.vue:137` 的 `setWaterfallView({ viewId: payload.viewId, version: payload.version, page: payload.page })`——`applyView` 写 store 的那一句，是 `wf` 的唯一写入点，既非判据也不可删。
- 判据面为 0（`seekTo` 内无 `payload.viewId`／`payload.version`／`owner.viewId`），故 M2R7-01 的删除已净；本条只说明派单的 grep 口径未区分「判据」与「写入」。

### N3 · 非阻断（落点）：M2R7-02／03 登记在 `m2-report.md` §13，非派单写的 §12

- 内容齐（§4 第 3／4 行），§12 保留 r5 时点记录并以「（r6 更正）」指路；整改方在 `m2-fix-r6.md` §6 说明了为何另起 §13（避免同号两用、保留 r5 数字与探针作证据）。
- 判为可接受：同一事实只有一处完整陈述（§13），§12 不重复承载 r6 内容；若主控要求严格按 §12 落点，可只改标题指针，不需移动内容。

## §8 自检

- **判定范围**：只判 M2R7-01 闭合、功能面、五条落点、I1/I2/I3、gate；未重判 25 行全量表、未填 G 行终态、未审方案语义。
- **只读**：除本报告外零写入。`find src tests -newermt "2026-11-16 03:54"` 仅 1 件（整改 r6 的 `WaterfallPage.vue`，03:59:15），本轮无新增；`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告未动；未执行 `git commit`／`checkout`／`stash`；未改 20 KB 阈值与 `playwright.config.js`。
- **红态**：引既有 `evidence/m2-fix-r5-red.txt`（行为红态）与 r7 的契约/grep 证明（结构红态），未改产品代码造红；本轮探针 `D:/tmp/r8-probe.mjs` 在仓外运行，临时库与浏览器 `finally` 关闭。
- **gate**：`node --test`、waterfall e2e、四校验器、体积、指纹（开审/收尾）均亲跑；e2e 未改配置。
- **副作用**：e2e 的 `fixtures/proof.js` 按其既有逻辑写出 **37 张**截图到 `artifacts/B03/screenshots/`（04:06，覆盖同路径）；`dist/web` 未由本席重建（03:59:44 为整改方构建，晚于 03:59:15 的源码改动）。
- **落点**：`artifacts/B05/m2-first-review-r8.md`（新文件；r1—r7 未覆盖）。
- **判定含义**：本轮 `PASS/0` 只针对 M2R7-01 的闭合与本轮改动面，**不构成 M2 收口**；按 AGENTS.md §5，增量 PASS 后仍需补一次全量，全量 PASS 才算收口。
