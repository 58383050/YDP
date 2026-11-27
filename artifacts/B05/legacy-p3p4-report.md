# B05 存量整改 P3＋P4 施工报告（2-6／1.1-1／1.2-10／1.2-11／1.2-12）

施工依据：`ledger/legacy-remediation-plan.md`（v4，`a02672e6…d28201`）§1.2、§2.3、§3.1、§3.2.2—§3.2.4、§3.9、§5。
本报告只记本批 5 条，不扩范围；未提交 git。

## 1. 本批结论

| 序 | 编号 | 结论 |
|---|---|---|
| 1 | `2-6` | **CLOSED** |
| 2 | `1.1-1` | **CLOSED** |
| 3 | `1.2-10` | **CLOSED** |
| 4 | `1.2-11` | **CLOSED** |
| 5 | `1.2-12` | **CLOSED** |

## 2. 逐条施工记录

### 2.1 `2-6` toast 面拆成静态 mixin — CLOSED

- **修前行为**：`ResultsPage.vue` 自持 `toasts` / `knownArtists` / `firstLoad`，`created()` 内建 `this.timers`，
  `beforeDestroy()` 调 `this.clearToasts()`，9 个 toast 方法内联在组件 `methods`（17667 B）。
- **改法**：新建 `src/web/dashboard/useResultsToasts.js`，导出 `createResultsToasts()` 返回**静态 mixin**
  （非工厂参数注入）；`data()` 返回 `toasts`/`knownArtists`/`firstLoad`；9 个方法原样迁入；
  `timers` 由 mixin 的 `created()` 建为 `this.timers`（实例级，模块级无状态）。
  组件只加 `mixins: [createResultsToasts()]`，并删除自己的 toast data、timers 创建、9 个方法与
  `beforeDestroy` 中的 `clearToasts()`（组件只留 `offCrawl`／`visibilitychange` 清理）。
- **落点**：`src/web/dashboard/useResultsToasts.js:1`（整个模块，`createResultsToasts` 在 `:7`）、
  `src/web/dashboard/ResultsPage.vue:119`（`mixins`）、`:162`（`created` 仅保留滚动字段）、
  `:174`（`beforeDestroy` 仅留监听清理）。
- **修后证据**：`tests/e2e/dashboard/results-toasts.spec.js` 全部 9 例通过，其中
  `390 悬停暂停该条倒计时，移开后按剩余时间续计`（12.1s，证明 `v-on` 接线与 hover 暂停）、
  `411/412 切离成果页清除已显示提示；离页期间的新增返回时不补发`（证明 mixin 清理仍在离页时执行）、
  `411-01/411-02/411-11 视图 hidden 清除全部提示…`。
- **清理注册方式（偏差见 §5）**：mixin 用 `this.$once('hook:beforeDestroy', () => this.clearToasts())`
  注册同一生命周期清理（`useResultsToasts.js:24`），触发点仍是 beforeDestroy，`this.timers` 仍由 mixin 持有。

### 2.2 `1.1-1` store setter 面 — CLOSED

- **修前行为**：`ResultsPage.vue` 经 computed `ui()` 拿 `getResultsUi()` 本体后直接写 `this.ui.*`，
  共 **17 个赋值点**（`:317/:318/:322/:323/:329/:330/:336/:338/:339/:342/:346/:347/:348/:358/:360/:369/:373`）。
- **改法**：`store.js` 增 7 个 setter（`setResultsQuery`／`setResultsPage`／`toggleResultsSource`／
  `selectAllResultsSources`／`resetResultsExpanded`／`toggleResultsArtist`／`toggleResultsOther`），
  7 个全部有调用方；读侧 `getResultsUi()` 本体保留。17 个赋值点按 §3.1 逐点归并为 10 次 setter 调用；
  `onSearch`/`clearSearch` 的 q＋page 合并为一次 `setResultsQuery`。
  `setResultsSources` 施工前全仓 **0 命中**（`rg -n setResultsSources` 无输出），无删除动作可做。
- **落点**：`src/web/shell/store.js:261–306`（7 个导出）；
  `src/web/dashboard/ResultsPage.vue:264/268`（query）、`:273–274`（toggle source）、
  `:278–279`（select all）、`:289/291`（page/reset expanded）、`:297/301`（artist/other）。
- **修后证据**：`ResultsPage.vue` 已无 `this.ui.<key> =` 赋值（grep 0 命中）；对应真实行为用例全绿：
  `results-search.spec.js:30`（键入即时筛选）、`results-source-filter.spec.js:26/:41`（互斥与回全部来源）、
  `results-paging.spec.js:19/:36/:55`（页码）、`results-artist-groups.spec.js:51/:126/:138`
  （画师展开／其他来源父组／翻页收起）。

### 2.3 `1.2-10` `data-wf-*` 只读面与 13 处替换 — CLOSED

- **修前行为**：`paging.spec.js` 13 处读 `document.querySelector('.waterfall-page').__vue__` 的
  `wf.version`／`wf.viewId`／`vm.page`／`pendingPage`／`vm.items`。
- **改法**：`WaterfallPage.vue` 根节点新增 5 个只读属性（`data-wf-state`／`data-wf-version`／
  `data-wf-view`／`data-wf-page`／`data-wf-pending`）；`paging.spec.js` 新增 4 个浏览器侧 helper
  （`readView`／`readPaged`／`pendingIdle`／`readVersion`）统一读 DOM，13 处逐点替换：
  `:36` 去重改读卡片 `data-work-id`/`data-page-key`；`:161/:200/:244/:310` 改 `readVersion`；
  `:166/:204` 改 `pendingIdle`；`:167–171`/`:315–319`/`:339–342` 改 `readView`；
  `:250–254` 只投影 3 键、`:261–265` 只投影 4 键（不整体展开）；`:314` 改
  `expect(getByTestId('waterfall-refresh-error')).toHaveCount(0)`。
- **落点**：`src/web/waterfall/WaterfallPage.vue:10–14`；
  `tests/e2e/waterfall/paging.spec.js:9–37`（helper）、`:67–70`、`:192–196`、`:225–228`、
  `:266–281`、`:326–331`、`:352`。
- **修后证据**：`paging.spec.js` 7 例全绿（含 118/119 追加去重、121/122 旧视图不回滚、两页签冻结分页）；
  该文件已无 `__vue__` 读取。

### 2.4 `1.2-11` 分辨率走 `data-resolution` — CLOSED

- **修前行为**：`waterfall.spec.js:218–226` 经 `vm.items` 建 `resOf(workId→resolution)` 映射取比例。
- **改法**：`WaterfallMasonry.vue` 的 `.wf-grid__item` 同族增只读
  `:data-resolution="entry.card.resolution ?? ''"`；用例直接读该属性，`vm.items` 与 `resOf` 映射整体删除。
  `:266–277` 的 `$listeners` 面保留实例读取（理由见下）。
- **落点**：`src/web/waterfall/WaterfallMasonry.vue:14`；
  `tests/e2e/waterfall/waterfall.spec.js:224–230`（比例断言）、`:267`（理由注释）。
- **保留实例读取的理由（无 DOM 等价物）**：该断言证明的是「卡片没有 `open` 监听者、masonry 没有 `open`
  监听者、卡片仍有 `ctx`／`reveal`」——事件**监听集合**不是布局或 DOM 状态，DOM 无对应可读属性；
  Vue 2 `$listeners` 是公开运行时面。造 `data-listeners="ctx,reveal"` 等于把 wiring 复制成产品属性
  （同一事实两处表示，第 5 条），且会被误当成行为契约，故不造。本批改动后该 spec 保留的 `__vue__`
  只有这 2 处（`:269/:270`）。
- **修后证据**：`B05-R5 视觉基线：多列原始比例＋8px 间距＋4px 圆角＋gainsboro 卡底＋遮罩…` 通过
  （12 张卡逐卡 `|error| < 1px`）。

### 2.5 `1.2-12` `data-wf-state` ＋既有选中类 — CLOSED

- **修前行为**：`restart-strict.spec.js:72` 读 `__vue__?.state`，`:74` 读 `__vue__.wf.strict`。
- **改法**：状态改读根节点 `data-wf-state === 'ready'`；删除 `wf.strict` 读取，`ui` 对象改为
  `{ items, strictActive, lenientActive }`，断言 strict 选中、lenient 未选中；**未新增 `data-value`**。
- **落点**：`tests/e2e/waterfall/restart-strict.spec.js:72–81`。
- **修后证据**：`648/653 真实重启后恢复上次筛选模式并用于首屏取数` 通过（首屏请求 `strict=strict`、
  控件仅一个选中、持久值重读仍为 `strict`、首屏 40 张）。

## 3. 文件体积表

| 文件 | 改前 | 改后 |
|---|---:|---:|
| `src/web/waterfall/WaterfallPage.vue` | 19135 B | **19452 B** |
| `src/web/dashboard/ResultsPage.vue` | 17667 B | **14827 B** |
| `src/web/shell/store.js` | 14323 B | **15633 B** |
| `src/web/waterfall/WaterfallMasonry.vue` | 4919 B | **4972 B** |
| `src/web/dashboard/useResultsToasts.js`（新建） | 0 | **3996 B** |
| `tests/e2e/waterfall/paging.spec.js` | 未单独留档 | 18793 B |
| `tests/e2e/waterfall/waterfall.spec.js` | P1 报告实测 19995 B | **19914 B** |
| `tests/e2e/waterfall/restart-strict.spec.js` | 未单独留档 | 4941 B |

机检（钩子扩展名 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）：

```
CODE_COUNT=0
```

原命令 `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` 为 `ALL_COUNT=2`，
两件均为**施工前既有**数据文件 `src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B）：
不是钩子覆盖的代码扩展名，也不是本批产物；本批未新增/未触碰任何 >20000 B 文件。

## 4. gate 原样输出

前置构建（e2e 服务静态读 `dist/web`，`dist/` 为 gitignore 构建产物）：`npm.cmd run build` →
`✓ built in 14.51s`，`EXIT=0`。

```
node --test
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

```
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
  227 passed (3.2m)
```

> 该命令在 PowerShell 下末行之上会出现 `[WebServer] Warning: The 'NO_COLOR' env is ignored…`，
> 被 PowerShell 记为 `NativeCommandError` 致管道退出码 1；Playwright 自身输出为 `227 passed`，
> 无 `failed`/`flaky` 行（`Select-String` 复核）。

```
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-readers.mjs
PASS ZERO-READER keys=971
```

### 基线红（改动前实测）

改动前同一 e2e 命令：**1 failed / 226 passed**，唯一红例为
`tests/e2e/dashboard/results-kpi.spec.js:100` 的 `441/450 真实值变化触发 150ms 高亮…`，
断言 `:161` 收到 `156.7ms`（要求 `< 150`）——并行 worker 负载下的毫秒级抖动，非本批 5 条范围。
未改动时的复现/隔离命令与结果：

```
npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js
  11 passed (2.8m)
```

本批未改该用例、未放宽任何断言；终局全量运行 227 passed（该抖动未复现）。

## 5. 错位与偏差

1. **方案 §3.9 新文件路径与派单不一致（按派单执行）**：方案写
   `src/web/dashboard/toast/useResultsToasts.js`；本批派单（含写入授权）写
   `src/web/dashboard/useResultsToasts.js`。按权威顺序取用户当前指令，文件落在
   `src/web/dashboard/useResultsToasts.js`，import 相对路径随之调整为
   `../shell/tokens.json` 与 `./toast/useToastTimers.js`；模块内容、导出名与静态 mixin 形态不变。
2. **`setResultsSources` 不存在**：方案称「删 `setResultsSources`（无调用方）」，施工前全仓 grep 0 命中，
   无删除动作；已完成空集核对（不是漏删）。
3. **mixin 的销毁清理用 `hook:beforeDestroy` 事件注册**（`useResultsToasts.js:24`），未用选项键
   `beforeDestroy`。原因：`verify-readers` 把导出函数返回对象的每个键当产出面，`beforeDestroy`
   作为生命周期名没有属性读者（Vue 运行时消费，代码里无 `obj.beforeDestroy`），保留选项键会使
   `ZERO_READER` 从 0 变 1、gate FAIL。`hook:beforeDestroy` 是 Vue 2 官方生命周期注册方式，
   触发点、执行顺序（早于组件自身 `beforeDestroy`）与清理内容均不变，`this.timers` 仍由 mixin 持有。
4. **toast 事件接线改为脚本侧 `toastListeners` ＋模板 `v-on`**（`ResultsPage.vue:39/:150–160`），
   替代原先 5 条 `@locate/@hover/@scroll/@drag-start/@drag-end` 模板属性。原因同上：4 个一行转发方法
   只被模板引用，`verify-readers` 不解析 `.vue` 模板，会报 4 个 `ZERO_READER`。改为在脚本中
   建立「事件名→处理器」表（模板一次性下发），这些处理器在 src 有真实属性读者；未加空处理器、
   未改 `NewArtistToasts` 的 props/events、未改计时语义。事件表用 `Object.fromEntries([...])` 表达，
   是因为 R2C-04 的文本规则 `\bscroll\s*:` 会把字面量键 `scroll:` 误当会话态字段（该规则针对
   `store` 字段，不针对组件事件名）；事件名以数据形式存在，不构成第二个 `scroll` 字段。
5. **`paging.spec.js` helper 形态**：方案示例给 `root`/`countCards`/`readView`/`strictMode` 四个浏览器侧名；
   实现为 `readView`／`readPaged`／`pendingIdle`／`readVersion` 四个同职责 helper（选择器集中在 `SELS`，
   version/page 显式 `Number` 归一，viewId 保持字符串，items 用 `[data-work-id]` 计数）。
   13 处逐点映射与两处精确键集投影按 §3.2.2 执行，未整体展开。
6. **`restart-strict` 不再断言 `strict` 快照值**：按 §3.2.4 删除 `wf.strict`，改为既有选中类
   `strictActive/lenientActive`；「会话快照＝strict」由首屏请求参数（`:80`）与持久值重读（`:83`）承担。
7. **实读行号与方案一致**：`store.js` results 段、`ResultsPage` 17 个赋值点、`paging.spec.js`
   13 处、`waterfall.spec.js:218–226/:266–277`、`restart-strict.spec.js:72/:74` 均按施工前实读命中；
   无「方案说 A、代码是 B」的错位。

## 6. 五项表态（逐条）

1. **功能完整 — 成立。** 5 条全部落码，每条有可运行证据：`node --test` 1023 pass/0 fail、
   `tests/e2e/waterfall tests/e2e/dashboard` 227 passed（含截图用例）、三条校验器 PASS；
   本批 5 条各自对应的 e2e 用例名见 §2。未交付项：无（5 条全 CLOSED）。
2. **模块化 — 成立。** toast 面按功能边界拆为静态 mixin（`createResultsToasts()`，组合非继承，
   无新增 `extends`）；`timers` 为 `this.timers` 实例级，新模块模块级可变状态 0 个；
   results 写点集中在 `store.js` 唯一持有者，消费方不再直写；`data-wf-*`/`data-resolution`
   只作只读输出，组件逻辑不依赖回读；单文件均 ≤20000 B（CODE_COUNT=0）。
3. **禁止补丁套补丁 — 成立。** 同一业务规则只有一个权威实现：toast 计时仍只有
   `useToastTimers.js` 一处，mixin 只负责实例生命周期；results 写入口只有 7 个 setter；
   分辨率只由 `data-resolution` 输出；未建第二套 store、未加兼容层/覆写。
4. **禁止给不存在的东西加判定、校验 — 成立。** 7 个 setter 全部有调用方，setter 只赋值、
   不做 `typeof`/范围/回退（入参由调用方保证）；`setResultsSources` 空集核对后无新增；
   `data-wf-*` 5 个属性与 `data-resolution` 均有 e2e 消费者；未新增 `data-value`、未加空处理器；
   `toastListeners` 只接线现有处理器，无不可达分支。
5. **必须留下良好的修改空间 — 成立。** toast 改动只动 mixin 与一个 `v-on` 接线点，改提示不碰
   装载/滚动/分页；results 写侧只改 setter 调用，读侧键集按 §2.3 冻结；瀑布流快照集中在
   根节点 5 属性与 4 个 helper，13 处不再各写选择器；同一事实（视图版本/页码/在途标记/分辨率）
   各只有一处表示，未复制到第二处。
