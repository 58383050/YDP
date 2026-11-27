LEGACY_BUILD_FIRST_REVIEW: PASS/0

# 存量整改施工 一审（全量 r1）

| 项 | 值 |
|---|---|
| 审核对象 | 45 条存量整改（模块化四子条）施工成果，P0—P5；工作区未提交状态 |
| 唯一判据 | `ledger/legacy-remediation-plan.md` **v4**：实测 `100557 B / 867 行 / SHA-256 a02672e6fcf6380ae1b9eafc30f3635dd607a097ac856e07269c76c623d28201`，与 `ledger/legacy-remediation-plan-closeout.md` §1 逐字一致 |
| 审结 | 45/45 CLOSED；阻断 0；观察 5 条（不占阻断数） |
| 审核边界 | 只判「代码是否照方案落地、是否真解决问题」；不重审方案，不以施工报告自述为证据 |

## 0. 证据基准

1. **原件与判据**：方案 v4 指纹见上表（本报告自行复算）。45 条的编号／判定标签／改法取自方案 §1.2（L70—L122），登记载体取自 §2.1（状态持有者）、§2.3（键集冻结）、§3.1—§3.10（逐点映射）。
2. **「未改动」的判定基准**：`D:\tmp\legacy-snapshot2`（`ledger/legacy-audit.md:11` 记的冻结副本，`:13` 清单哈希 `1cf334d5…46f7b`）。对每条 A／B 类，先用 `Get-FileHash` 与冻结副本逐文件比对；文件级有差异时，再对「本条涉及代码面」做 `git diff --no-index` 的 hunk 级复核。**不用 `git diff HEAD`**：本仓 `src/`、`tests/` 绝大多数文件从未提交，HEAD 无比较意义。
3. **本批实际改动集**（按 mtime `2026-11-17 09:01—11:22` 实测，共 22 个文件）：
   - P5：`rename-undo.js`、`renamer.js`、`attribution/undo.js`、`review.js`、`accounts/browser.js`、`login.js`、`platform/authorization.js`、`main.js`
   - P1：`_results-payload.js`、`results-kpi.spec.js`、`dashboard-shell.spec.js`、`review-workbench-failure.spec.js`、`waterfall.spec.js`
   - P2：`http-get.js`、`path-config.js`
   - P3：`store.js`、`ResultsPage.vue`、`useResultsToasts.js`
   - P4：`WaterfallPage.vue`、`WaterfallMasonry.vue`、`paging.spec.js`、`restart-strict.spec.js`
   该集合之外的产品文件在本批为零改动；`waterfall/domain.js`、`waterfall/routes.js`、`waterfall/repository.js` 的 mtime 均为 `01:15`（早于本批 09:01），其与冻结副本的差异属 M4 预览期改动。

## 1. 45 条逐项判定

```
1.1-1 | 方案判定=D | 实际=符合 | 证据=store.js:263/269/273/288/293/297/304 七 setter 全有调用方；ResultsPage.vue:264/268/273/274/278/279/289/291/297/301 十调用点闭合 17 写点（17→10 映射见方案 §3.1 表）；组件内 ui.* 赋值与 splice/push 写 0 命中；setResultsSources 全仓 0 命中 | 结论=CLOSED
1.1-2 | 方案判定=B | 实际=符合 | 证据=方案 §2.3 panel 键集在案（L164—178）；ArtistPanel.vue 与审计冻结副本 SHA-256 相等（Get-FileHash 实测）；store.js:101 getPanelUi 本体未改（本批 store.js diff 只增 results setter） | 结论=CLOSED
1.1-3 | 方案判定=B | 实际=符合 | 证据=§2.3 L164—178；DashboardPage.vue 同哈希；登记读点实测在 :158 | 结论=CLOSED
1.1-4 | 方案判定=B | 实际=符合 | 证据=§2.3 task 键集在案（L180—189）；TasksPage.vue 同哈希 | 结论=CLOSED
1.1-5 | 方案判定=B | 实际=符合 | 证据=§2.3 L180—189；TaskGroups.vue 同哈希 | 结论=CLOSED
1.1-6 | 方案判定=B | 实际=符合 | 证据=§2.3 panel 段 `dashboardScroll` 行在案；store.js:178 setDashboardScroll 不在本批 diff hunk 内；三读方 DashboardPage.vue:158／ResultsPage.vue:183／TasksPage.vue:215 均同哈希 | 结论=CLOSED
1.1-7 | 方案判定=B | 实际=符合 | 证据=§2.3 L168/176/177/189 四行在案；App.vue:90（panelOpen）/93（logsOpen）、PortMonitorPage.vue:64（portExpanded）、TaskHistory.vue:121（historyOtherOpen）四处只读，四文件同哈希 | 结论=CLOSED
1.1-8 | 方案判定=B | 实际=符合 | 证据=§2.3 L187—188 在案；other-sources-state.js:27/53 读 getTaskUi().otherOpen/.mainSourceOpen，写经 store.js:234/240 导出面；文件同哈希 | 结论=CLOSED
1.2-9 | 方案判定=C | 实际=符合 | 证据=results-kpi.spec.js:41—56 换序改走 openResults({overview})、:100—186 高亮窗用例；判别断言 :168（δ≥30）/:170（assign2.flash）/:173（点亮上升沿=1）/:175（≥120ms）/:177（<200ms）/:180（off−assign2<140）；_results-payload.js:101/140 支持 overview 与 queue；命令 `npx playwright test tests/e2e/dashboard/results-kpi.spec.js --repeat-each=10`（默认 7 worker）实测 `110 passed`，其中 441/450 跑满 10 次全 ok | 结论=CLOSED
1.2-10 | 方案判定=D | 实际=符合 | 证据=WaterfallPage.vue:10—14 五属性（wf-state/version/view/page/pending）；WaterfallMasonry.vue:14 data-resolution；paging.spec.js:11—35 四个 DOM 读函数，:271—273 与 :280—281 分别精确投影 3 键／4 键；`rg __vue__ tests/e2e/waterfall/paging.spec.js` 0 命中 | 结论=CLOSED
1.2-11 | 方案判定=D | 实际=符合 | 证据=waterfall.spec.js:227 改读 data-resolution；:280—281 精确键集断言；仅 :269—270 两处 $listeners 实例读，:267 已写明「事件无 DOM 等价物」理由；`rg "vm\.items"` 0 命中 | 结论=CLOSED
1.2-12 | 方案判定=D | 实际=符合 | 证据=restart-strict.spec.js:73 读 data-wf-state=ready；:76—77 读既有 wf-filter__mode--active 类；未新增 data-value；`rg __vue__` 0 命中 | 结论=CLOSED
1.2-13 | 方案判定=C | 实际=符合 | 证据=三个 spec 各一处 ensureTheme（waterfall.spec.js:9、dashboard-shell.spec.js:13、review-workbench-failure.spec.js:12，均先读 aria-pressed 再点）；`rg '\$vuetify' tests` 代码命中 0（仅 3 处注释） | 结论=CLOSED
1.3-14 | 方案判定=B′ | 实际=符合 | 证据=§3.3 L431—432 两行在案；undo.js:5 import、:35 unbindAccount、:40 writeBinding；`rg "from './review.js'" src` 0（无反向边）；review.js:11—17 已不再 import binding 两符号 | 结论=CLOSED
1.3-15 | 方案判定=B′ | 实际=符合 | 证据=§3.3 L433 在案；confirm.js:8 import、:169 调用；文件同哈希 | 结论=CLOSED
1.3-16 | 方案判定=B | 实际=符合 | 证据=§3.3 L434 在案；waterfall/repository.js:7 import parseImageName、:43 调用；该文件与冻结副本差异只在 :98 之后的 previewFacts（M4 期），本条代码面零改动 | 结论=CLOSED
1.3-17 | 方案判定=B | 实际=符合 | 证据=§3.3 L435—437 三行在案；实际 import 与装配落在 waterfall/domain.js:6—8（三符号）/:15/:22—23，routes.js:22 只收 {domain,reveal}；两文件 mtime 01:15（早于本批 09:01）→ 本批零改动；符号、调用方与被调方关系与登记一致（文件归属字面偏差见观察 O-1） | 结论=CLOSED
1.3-18 | 方案判定=B′ | 实际=符合 | 证据=§3.3 L438 在案；danbooru.js:7、konachan.js:8 从 yandere.js 取符号；两文件同哈希 | 结论=CLOSED
2-1 | 方案判定=E | 实际=符合 | 证据=authorization.js:5—57 含 4 个导出面函数＋私有 activePixivAccountUids＋isolationAccountUid；main.js:50 先声明、:54 惰性包装、:148 在 portQualifier(:139) 之后实例化；调用点 :125／:210／:281—285 全改接；publishLoginFact 留组合根 :237；`rg "function (qualifyPixivPorts|pixivAuthorization|onArtistAccountBound|activePixivAccountUids)" src/server/main.js` 0 命中；main.js 15592 B | 结论=CLOSED
2-2 | 方案判定=E | 实际=符合 | 证据=rename-undo.js:6/21/34 定义三符号；renamer.js:8 仅 import、4 处 instanceof（:146/:183/:217/:307）；`rg "class UndoFailure|function undoMoves|function moveAll" src/server/library/renamer.js` 0 命中（无再导出）；renamer.js 19133→17393 B，rename-undo.js 2022 B | 结论=CLOSED
2-3 | 方案判定=E | 实际=符合 | 证据=undo.js:3—5 只 import errors/ownership/binding；review.js:17 import createUndo、:244—251 注入 repairExecuted（定义留 :183）、:256 返回面 undoDecision；`rg "from './review.js'" src` 0；review.js 16514→13283 B，undo.js 3920 B | 结论=CLOSED
2-4 | 方案判定=E | 实际=符合 | 证据=browser.js:6 持 CHROME_CANDIDATES、:13 puppeteerLauncher；login.js:17 单向 import、:94 作默认注入；`rg CHROME_CANDIDATES src` 仅 browser.js 3 行（无第二份）；PROTOCOLS 留 login.js:20/:107/:152/:255/:299；login.js 15567→14290 B | 结论=CLOSED
2-5 | 方案判定=A | 实际=符合 | 证据=不改理由成立：纯读模型在 crawl/port-observer-query.js:268 buildPortView／:310 buildRuntimeView；port-observer.js 与冻结副本同哈希（未改）、14184 B | 结论=CLOSED
2-6 | 方案判定=E | 实际=符合 | 证据=useResultsToasts.js:7—90（88 行，工厂返回静态 mixin；toasts/knownArtists/firstLoad 在 data()、timers 在 created()，无模块级可变状态；:24 单点注册销毁清理）；ResultsPage.vue:88 import、:119 mixins，9 个 toast 方法定义 0 命中（仅 :244 syncToasts／:314 clearToasts 调用） | 结论=CLOSED
2-7 | 方案判定=A | 实际=符合 | 证据=ArtistPanel.vue:489—500 守卫仍在（modalOpen／panelPopover／document.activeElement／$el），:497—505 定时器体；文件同哈希 | 结论=CLOSED
2-8 | 方案判定=A | 实际=符合 | 证据=TasksPage.vue:32/45 同一 detail 下发、:70 data.detail；文件同哈希、12798 B | 结论=CLOSED
2-9 | 方案判定=A | 实际=符合 | 证据=WaterfallPage.vue 与冻结副本 diff 无 applyView／consumeSeek／clearIntent／commit／loadMore／onBlacklistChanged／openCtx 任何 hunk（差异仅 data-wf-* 与 M4 预览块）；clearIntent 实测 7 个调用点 :173/250/262/274/279/293/339 | 结论=CLOSED
2-10 | 方案判定=A | 实际=符合 | 证据=ReviewWorkbench.vue:209 字面量 fetch('/api/review/records/import') 仍在（守卫前提不变）；文件同哈希、15981 B | 结论=CLOSED
2-11 | 方案判定=A | 实际=符合 | 证据=waterfall/routes.js 不在本批改动集（mtime 01:15）；端点表 :25—27 起；本批零改动，未新建 services.js | 结论=CLOSED
2-12 | 方案判定=A | 实际=符合 | 证据=ReviewItem.vue 与冻结副本同哈希、18545 B；未拆分、未改 | 结论=CLOSED
3-1 | 方案判定=A′ | 实际=符合 | 证据=class UndoFailure extends Error 原样迁入 rename-undo.js:6（:8 super／:9 name／:10 cause），renamer.js 不再定义；性质（语言内置错误子类）不变 | 结论=CLOSED
3-2 | 方案判定=A | 实际=符合 | 证据=tests/unit/web/exit-flow.test.js:51 CountingSource extends FakeEventSource（:8 本文件假件）；文件同哈希 | 结论=CLOSED
4-1 | 方案判定=C | 实际=符合 | 证据=http-get.js:23 K_CAP=PORT_CANDIDATES.length+4；:25—45 命中续期（delete/set）＋超限删最早并 close?.()；全仓仅此一份 proxyAgents | 结论=CLOSED
4-2 | 方案判定=A | 实际=符合 | 证据=login.js:95 flows 保留、:129 id 仍 flows.size+1；与冻结副本 diff 仅删 launcher 段与 fs import（本条代码面零改动） | 结论=CLOSED
4-3 | 方案判定=A | 实际=符合 | 证据=login.js:96 inflightByPlatform 未动（同上 diff 证据） | 结论=CLOSED
4-4 | 方案判定=B | 实际=符合 | 证据=§2.1 S-04 在案；refresh.js:42 let round=null（工厂内），:144/:176 置空、:173 赋值；文件同哈希 | 结论=CLOSED
4-5 | 方案判定=B | 实际=符合 | 证据=§2.1 S-05 在案；renamer.js:77 单槽（P5 迁出后行号前移）、:185 建立、:213/:219/:333 清空；`rg "\.pending\(\)" src` 0 命中、tests 命中 11 处 → 无 HTTP 读面 | 结论=CLOSED
4-6 | 方案判定=C | 实际=符合 | 证据=path-config.js:8 MAX_HISTORY=200；:32—35 唯一 record()（push＋超限 shift）；:37—38 pause/resume 各只调 record，无第二处 push | 结论=CLOSED
4-7 | 方案判定=A | 实际=符合 | 证据=http.js:92 let inflight=0／:95 +=1／:139 −=1／:143 只读暴露；与冻结副本 diff 仅 :123 error payload 一行 | 结论=CLOSED
4-8 | 方案判定=A | 实际=符合 | 证据=db.js:23 WeakMap、:25 读、:28 写、:39 恢复入栈前深度；文件同哈希 | 结论=CLOSED
4-9 | 方案判定=A | 实际=符合 | 证据=artist-panel/stream.js 与冻结副本同哈希（clients Set，close 时移除） | 结论=CLOSED
4-10 | 方案判定=A | 实际=符合 | 证据=src/web/shell/scroll-visibility.js 同哈希（unbind :89—95、:93 cancelAnimationFrame＋delete） | 结论=CLOSED
4-11 | 方案判定=A | 实际=符合 | 证据=shell/error-report.js 同哈希（buffer :8／installed :9／pagehide flush :31—33） | 结论=CLOSED
4-12 | 方案判定=B | 实际=符合 | 证据=§2.1 S-13 在案；main.js:61 library、:88 platformClients、:89 platformClient()、:102 recordFetcher、:110 portObserver、:111 observeSeam 六槽在位；observeSeam 用于 :135/:169；authorization 声明 :50、赋值 :148 | 结论=CLOSED
4-13 | 方案判定=B′ | 实际=符合 | 证据=§2.1 S-14 在案；snapshot.js:14 MAX_DOCUMENTS=8、:17 nextId、:18 documents、:58 超限淘汰；文件同哈希 | 结论=CLOSED
```

## 2. 关键项深核

### 2.1 `1.2-9`（本轮重点，两轮整改后的最终形态）

**（a）判据确有鉴别力。** 产品侧 `src/web/dashboard/BatchKpiCards.vue:88—103`：值变化才点亮，计时器已存在则 `continue`（`:99`，不复位），窗长 `tokens.results.kpiHighlightMs=150`（`src/web/shell/tokens.json:63`）。测试侧三条结构事实分别对应三类错误实现：

| 错误实现 | 触发后果 | 拦住它的断言 |
|---|---|---|
| 立刻派发第二次载荷（窗口内不含更新） | `dispatch2At-on` 只能到 0—16ms | `:168` `≥30`（页面内同钟差，不含假路由往返） |
| 第二次赋值重启窗口 | 窗口延到 `assign2+150`，或先灭再亮 | `:180` `off−assign2<140`；`:173` 点亮上升沿必须为 1 |
| 窗口被截短（20/60/119ms） | `off−on` 变小 | `:175` `≥120` |
| 窗口被拉长（≥200ms） | `off−on` 变大 | `:177` `<200` |

`:168` 明确标注为「驱动自检（不是产品判据）」，作用是不让后两条退化成永真；`:170` 以「第二次赋值的同一回调里高亮仍亮」取态，不比较两个回调先后，避免把并发调度误判成产品错误。

**（b）默认并发真绿，无掩盖。** `playwright.config.js` 无 `workers`／`retries`／`timeout` 键；`results-kpi.spec.js` 无 `test.slow`／`configure({timeout})`／长硬等；本轮以默认 7 worker 跑 `--repeat-each=10`，`Running 110 tests using 7 workers` → `110 passed (1.5m)`，`441/450` 用例出现 10 次全部 ok（`D:\tmp\kpi-rep10.log`）。相对首轮实现，r2 是**新增**四条上／下界（`:173/:175/:177/:180`），并把 Node 侧派发改为页面内 40ms 定时派发（消除 7 worker 下 IPC 抖动把第二次赋值挤出窗口的假红），不是放宽容差。

**（c）同文件 `243-05` 改动属「不修则验收不可达」。** `git diff --no-index` 显示该用例只改读法：原 `evaluate` 一次性读 DOM（`refreshWith` 只派发 visibilitychange、不等载荷往返，满载时读到上一帧旧文案）→ 改 `await expect(meta).toContainText('统计范围不足/未知')` 后再取文本；三条断言文本与语义不变，未删断言、未改产品代码。该文件是 gate 必跑文件，不做此改动则 7 worker 下 `243-05` 会以旧文案假红，文件无法稳定全绿。

### 2.2 P5 四个拆分面

| 项 | 结论 | 复核命令与输出 |
|---|---|---|
| renamer 拆分 | `UndoFailure` 只在 `rename-undo.js:6` 定义 | `rg -n "UndoFailure" src` → 主文件仅 `:8` import、`:146/:183/:217/:307` instanceof 与注释；无 `export.*UndoFailure` |
| undo 循环依赖 | `undo.js` 不 import `review.js` | `rg -n "review\.js" src/server/attribution/undo.js` → 0 命中；依赖方向 `review.js:17 → undo.js:3—5 → errors/ownership/binding` |
| browser 拆分 | `CHROME_CANDIDATES` 单份在 `browser.js` | `rg -n "CHROME_CANDIDATES" src` → 仅 `browser.js:2/:6/:14` |
| main 拆分 | 4 个函数迁出、组合根留装配 | `rg -n "function (qualifyPixivPorts|pixivAuthorization|onArtistAccountBound|activePixivAccountUids)" src/server/main.js` → 0 命中；`authorization.js:57` 返回 4 面 |

### 2.3 `1.1-1`（17 写点 → 7 setter）

方案 §3.1 的 17→10 映射逐点核对通过：`setResultsQuery`（并入 `:317/:318`、`:322/:323`）、`toggleResultsSource`（`:329/:330/:336/:338/:339`）、`setResultsPage`（`:342/:348/:358`）、`selectAllResultsSources`（`:346/:347`）、`resetResultsExpanded`（`:360`）、`toggleResultsArtist`（`:369`）、`toggleResultsOther`（`:373`）。组件内旧写法已消失（不是并存），`setResultsSources` 无残留。

## 3. 必跑验证（原样输出）

### 3.1 `node --test`

```
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 31452.2046
```

同一命令连跑三次：第一次出现 1 条与本批无关的时序红（`tests/integration/platform/refresh.test.js:166` 用例「90(3) 同轮去重」，`:175` 实际 0 ≠ 1），随后两次全绿；单文件 8/8 通过。详见观察 O-3。

### 3.2 `npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard`（默认并发，无 `--workers`）

```
Running 227 tests using 7 workers
  ok   2 [chromium] › tests\e2e\dashboard\port-live.spec.js:44:1 › 218 页面可见时 crawl-changed 触发重取…
  …（中略：日志共 227 行 "  ok "，0 行失败；完整日志 D:\tmp\e2e-full-r3.log）
  227 passed (2.6m)
```

停服记录：用例已全部 `ok`（227/227）后 runner 停在 teardown，`netstat -ano` 查 `:15199` → `LISTENING 48652`（`node src/server/main.js`），`Stop-Process -Id 48652 -Force` 后打印末行 `227 passed (2.6m)`。全日志 `D:\tmp\e2e-full-r3.log`：`ok` 行 227、`failed` 行 0。

补充（`1.2-9` 单文件默认并发稳定性）：

```
Running 110 tests using 7 workers
  110 passed (1.5m)      ← 441/450 用例 10/10 ok
```

停服：`:15199` → `LISTENING 40648`，停后打印末行。

### 3.3 四个校验器末行

```
PASS V1–V7
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=971
```

### 3.4 单文件体积

```
COUNT=0
```

命令：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }`。本批新增／改后最大值：`renamer.js 17393 B`、`main.js 15592 B`、`ResultsPage.vue 14827 B`、`login.js 14290 B`。

### 3.5 拆分面复核（P5）

```
rg -n "class UndoFailure|function undoMoves|function moveAll|export .*UndoFailure" src/server/library/renamer.js   → 0 命中
rg -n "function (qualifyPixivPorts|pixivAuthorization|onArtistAccountBound|activePixivAccountUids)" src/server/main.js → 0 命中
rg -n "from './review.js'" src/server/attribution src/server/main.js                                              → 0 命中
rg -n "from './renamer.js'" src/server/library/rename-undo.js                                                     → 0 命中
rg -n "from './main.js'|from '../main.js'" src/server/platform/authorization.js src/server/platform/accounts/browser.js → 0 命中
```

## 4. 观察项（不阻断，不占阻断数）

**O-1 · `1.3-17` 登记的文件归属与现行代码错位（行号／文件漂移）**

方案 §3.3 记 `waterfall/routes.js → crawl/gates#createGates`／`platform/priority#createPriorityResolver`／`crawl/ui-prefs#createUiPrefs`；实际 import 与实例化在 `waterfall/domain.js:6—8/:15/:22—23`，`routes.js:22` 只收 `{domain, reveal}`。两文件 mtime `01:15`，早于本批 09:01，属方案 W-08 所记 M4 期漂移的延续，不是本批施工造成的。

**为什么不阻断**：该条是 B 类「只登记、不改码」，被登记的调用事实（瀑布流域装配 → 三个 crawl/platform 工厂，单向、单点）与代码完全一致，只是载体文件名字面过时；本批零改动，无功能或结构后果。修订应落在方案下一版索引，不应靠改代码迁就文档。

**O-2 · `2-6` 拆分产物落点与方案字面不一致**

方案 §3.9 写 `src/web/dashboard/toast/useResultsToasts.js`，实际为 `src/web/dashboard/useResultsToasts.js`；清理钩子由方案的 `beforeDestroy` 改为 `created(){ this.$once('hook:beforeDestroy', ...) }`（`useResultsToasts.js:24`）。

**为什么不阻断**：职责边界（toast 状态与 9 个方法全在静态 mixin、timers 实例级、组件零定义）、单向依赖、无模块级可变状态均与方案一致；`ResultsPage.vue` 现无自有 `beforeDestroy` 的 toast 清理，`$once` 与 `beforeDestroy` 语义等价，不存在双清理点或重复表示。属落点命名偏差，不影响五项判据。

**O-3 · `refresh.test.js` 在全量并发下偶发时序红（与本批无关）**

一次 `node --test` 出现 `tests/integration/platform/refresh.test.js:166`「90(3) 同轮去重」`:175` 实际 0 ≠ 1（`profileAllRequests(fakeP).length`），同批其余 1022 通过；单文件 `node --test tests/integration/platform/refresh.test.js` → `8 pass / 0 fail`，随后两次全量 `1023 pass / 0 fail / 1 skip`。

**为什么不阻断**：`src/server/platform/refresh.js` 与审计冻结副本 SHA-256 完全相同（本批 4-4 仅登记），测试文件不在本批改动集；失败点是测试对「轮内已发起 profile/all」的时序假设，属既有测试在 13 路并发下的稳定性问题，不影响 45 条任何一条的落地判定。但它是 gate 稳定性的真实风险，建议主控在 M 收口前定位（例如在断言前等待该轮 `done` 与请求日志一致），并保留本次失败输出作为复现线索。

**O-4 · `results-restart.spec.js:14—15` 断言次序脆弱（既有测试）**

`:14` 用自动重试的 DOM 断言等 `data-page=3`，`:15` 立刻一次性读 `routes.requests.at(-1).page`，中间无等待／重试；该文件不在 45 条内、未被本批修改。

**为什么不阻断**：本批全量 e2e 实测 227/227 绿；该写法是既有测试的时序假设问题，不构成对本批代码的否定。若后续偶发，修法应落在测试自身（等请求日志而非抢读），不需改产品。

**O-5 · P2 两处无落盘单测，证据为代码实读**

`4-1`（LRU 上界／命中续期／close 淘汰）与 `4-6`（`MAX_HISTORY=200` 单点 `record`）在仓内无对应单元测试；施工报告里的 inline Node 脚本输出不可复跑（未留脚本文件）。

**为什么不阻断**：两处实现均可在 20 行内实读闭合（本报告 §1 已给 `文件:行`），且 P3／P4／P5 的改动有 `node --test` 与 e2e 覆盖；无功能风险。仅提示后续若要回归这两条，需补可复跑的断言载体，而不是引用一次性脚本输出。

## 5. 现场事实（与本批判定无关，供主控接手）

- 工作区大量文件未提交（`git status` 显示 `src/`、`tests/` 多为 untracked），因此本报告一律以冻结副本＋mtime＋hunk 级 diff 作「未改」证据，未使用 `git diff HEAD`。
- 本次审核未改任何 `src/`、`tests/`、`ledger/` 文件，唯一交付物是新本报告；`npx playwright test` 运行时 `tests/e2e/fixtures/proof.js` 的自动截图会写入 `artifacts/B03/screenshots/*`（测试自带产物，运行前工作区已存在同批改动）。
