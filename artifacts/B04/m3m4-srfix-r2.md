# B04 · M3+M4 整改 r2 报告（关闭复核 r1 的 10 条阻断）

判据＝项目最高要求五项（功能完整／模块化＋单文件 ≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定校验／良好修改空间）。
基线＝当前工作树（未回退、未 `git stash`）；未改 `artifacts/B04/fill.json`、`rule-table.md`、`m3-report.md`、`m4-report.md`、`m3m4-srfix-r1.md`。
本轮只做复核报告 §3 列出的 10 条，未重跑全量 25 条排查、未复述已关闭项。

## 0. 本轮 gate 实跑（各一次，全量）

| 检查 | 命令 | 实际输出 | 证据 |
|---|---|---|---|
| 领域测试 | `node --test`（仓库根，全量） | `tests 812 / pass 811 / fail 0 / skipped 1`，EXIT=0 | `evidence/m3m4-srfix-r2-node.txt` |
| 浏览器验收 | `node node_modules/@playwright/test/cli.js test --workers=1` | `149 passed (2.0m)`，EXIT=0 | `evidence/m3m4-srfix-r2-e2e.txt` |
| 反例复跑 | `node D:/tmp/b04r2-probe.mjs` | 见 §1 各行「修复后」 | `evidence/m3m4-srfix-r2-probe.txt` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SIZE_OVER_20000=0` | `evidence/m3m4-srfix-r2-gate.txt` |
| 批次计划／排期／批次表／零读者 | 四个校验器 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B04`／`PASS ZERO-READER keys=798` | 同上 |

> 浏览器验收首次以默认 7 worker 起跑时，Playwright 进程在 1.5 s 处 `FATAL ERROR: Zone Allocation failed - process out of memory`（EXIT=134），随后端口 15199 残留服务进程。清理残留进程后以 `--workers=1` 全量跑完 `149 passed`。OOM 是沙箱并发内存限制，不是产品失败，也未用任何既存记录替代本轮实跑。

## 1. 10 条逐条关闭表

「修复前」＝复核报告 `artifacts/B04/m3m4-second-review-r1.md` §3 记录的旧态输出（旧代码已被本轮覆盖，不能原地回退复跑，故逐条引用其原文）；「修复后」＝本轮同一反例的实跑输出。

| 编号 | 改法（文件:行） | 反例复跑（修复前 → 修复后） | 状态 |
|---|---|---|---|
| M3-SR-E07 | `port-observer-query.js:174-193` `deriveStates`：`observedAt` 只取最近一条**已有结论**记录（`outcome !== 'pending'`）的时间；无结论即 `null`；两状态仍按最新请求行判 | `pending@900 + ok@200`：`observedAt:900` → `observedAt:200`；仅 `pending@900`：`observedAt:900` → `observedAt:null`（`evidence/m3m4-srfix-r2-probe.txt` L1–L2）。用例 `port-observer-query.test.js:160-168` 期望改 `null` 并新增「最新在途＋更早有结论」反例 | 已关闭 |
| M3-SR-E10 | ①`port-monitor.spec.js:134-150` 逐条比较相邻事件时间（后者不得晚于前者）；②`_port-payload.js:5-7,73-83` 加长错误 `LONG_ERROR`，`port-card-states.spec.js:84-105` 断言主卡 `nowrap/ellipsis/hidden`＋`scrollWidth>clientWidth` 真实溢出、详情 `toHaveText(LONG_ERROR)` 完整原文；③新增 `port-live.spec.js:44,65` 两例（可见时 `crawl-changed` 重取并渲染新值／不可见时暂停、恢复可见取最新）；④`dashboard-shell.spec.js:171-181` 与冻结原件比对（`primary`/`accent` 明暗逐字取自 `sources/frozen/…:1354-1366`，`border` 明暗逐字出现在原件样式块） | ①旧断言只判两个时间串非空 → 现逐对比较顺序；②旧载荷无长错误、无截断断言 → 现主卡真实溢出且详情完整原文；③旧无 `crawl-changed`／`visibilitychange` 路径断言 → 现两例实跑（隐藏期 `fetches` 不增、恢复可见后渲染 9）；④旧与当前 tokens 互证 → 现与冻结原件字面比对 | 已关闭 |
| M3-SR-E11 | `port-observer.js:26-52` 改 IANA 特殊用途段全表（0/8、10/8、100.64/10、127/8、169.254/16、172.16/12、192.0.0/24、192.0.2/24、192.88.99/24、192.168/16、198.18/15、198.51.100/24、203.0.113/24、224/4、240/4），按前缀位比较；`port-observer.test.js:176-217` 逐段取样并改掉「TEST-NET-3 可验证公网」的错误语义 | `198.51.100.1`/`203.0.113.1`：`registered:true, isolation:"unique"` → `registered:false, ip:null`；对照 `8.8.8.8` 仍 `registered:true`（probe L3） | 已关闭 |
| M4-SR-E01 | `TasksPage.vue:79,172-203` 请求身份改单调递增 `detailSeq`，任务 ID 不再充当身份；404／失败／成功三条路径共用同一序号守卫 | `1→2→1` 且最早一次 1 的 503 最后返回：旧态 `{"detail":null,"unavailable":true,"requestId":1}`（清掉最新详情） → 现 `任务 #1` 详情保留、`task-detail-unavailable` 计数 0（e2e `task-identity.spec.js:33`） | 已关闭 |
| M4-SR-E08 | `counters.js:40-53,69-101` 来源级新增 `deduped`（去重）与 `pendingPages`（待确认图片页），未知集合的 `completeWorks/partialWorks/pendingPages` 一律 `null`；`task-view.js:123-135`、`labels.js:299-309`、`TaskLastRound.vue:31-33` 同步；`task-routes-round.test.js:61-84` 用真库未知集合断言 | 未知 P 来源：`completeWorks:0, partialWorks:0` → `completeWorks:null, partialWorks:null, pendingPages:null`，并新增 `deduped:0`（probe L4）。「基本详情／逐页完成情况」是**作品级**面（G-CAND-217 要求保留 G211 逐页进度），本轮无作品级承载，见 §3 | 已关闭 |
| M4-SR-E09 | `TasksPage.vue:214-241` `settleScroll` 按分量解耦：左栏一渲染出列表行即应用并结束；右栏只在自身渲染完成时应用，无选中任务／404 不可用时清右栏并置 0；`restoreScroll` 复制分量、不持有 store 本体；404 分支补 `settleScroll` | 未选任务：旧态恢复后 `pending:{left:240,right:0}` 永久残留、后续刷新拉回 240 → 现滚到底部后刷新位置不变（e2e `task-scroll.spec.js:132`）；404：旧态恢复可用后被拉回旧位置 → 现保持 0（`task-scroll.spec.js:155`） | 已关闭 |
| M4-SR-E10 | `DashboardPage.vue:86-103` hub 只上报**哪个容器**（`scrollSource`）与该容器当次位置（事件时快照）；`scroll-visibility.js:13-31` 每容器各自 `lastTop`（`Map`，键＝`scrollSource ?? 容器`），方向判定仍只在该指令内一处 | 左栏 240（停住）→ 右栏 0→200：旧态 `hidden:false`（跨容器 200<240 判成上滑） → 现 `hidden:true`；右栏 200→120 上滑重现、左栏 240→100 上滑重现（e2e `task-scroll.spec.js:96`） | 已关闭 |
| M4-SR-E11 | 新增 `task-split-ratio.spec.js:37,49`：同次切页（不重载）比例保持、关闭 S04 从顶栏重开比例保持；均为真实鼠标拖动＋真实 `ui_pref` GET/PUT | 旧态只有 `page.reload()` 一条路径、无切页／重开比例断言 → 现两例通过（`149 passed` 中 `[120/149]`、`[121/149]`） | 已关闭 |
| M3M4-SR2-E01 | 整条移除 `unknownWorks`：`counters.js:40-53`（汇总）、`task-view.js:123-135`、`labels.js:299-309`、`TaskLastRound.vue:31-33`、`_task-payload.js:63-70`、`task-page.spec.js:187-194`（改断言「不得出现待核实作品」）、`task-routes-round.test.js:83`（断言键不存在） | `src` 全仓 `unknownWorks` 命中：`["src/server/crawl/task-view.js", "src/server/crawl/counters.js"]` → `[]`（probe L5）；详情字段集＝`newCount/checked/newPages/completeWorks/partialWorks/deduped/pendingPages`（probe L6）。D013／G-CAND-217 的「不得新增总页数未知作品数汇总指标」由这两处负向断言拦住 | 已关闭 |
| M3M4-SR2-E02 | `_port-payload.js` 删除 `export const FIXTURE = { NOW };`（`NOW` 仍被同文件 8 处使用，不降级为模块内常量） | `export FIXTURE` 命中：`true` → `false`（probe L7）；全仓 `FIXTURE` 仅剩 review 侧既有用法 | 已关闭 |

## 2. 本轮改动文件清单（字节数）

`src/`（均为 r1 已建文件，本轮按功能边界就地修改，未新建文件）：

| 文件 | 当前字节 | 本轮变化 |
|---|---|---|
| `src/server/crawl/port-observer-query.js` | 18285 | `deriveStates` 增「有结论」采样（+约 300 B） |
| `src/server/crawl/port-observer.js` | 14184 | `isPublicIpv4` 改 15 段前缀表（约等量替换） |
| `src/server/crawl/counters.js` | 11450 | 删 `unknownWorks`、增 `deduped`/`pendingPages`/未知源置空 |
| `src/server/crawl/task-view.js` | 10531 | 来源字段换为 `deduped`/`pendingPages` |
| `src/web/dashboard/labels.js` | 14566 | 详情字段集 7 项（删 `unknownWorks`，增 `deduped`/`pendingPages`） |
| `src/web/dashboard/TaskLastRound.vue` | 5821 | 仅注释与字段集口径同步 |
| `src/web/dashboard/TasksPage.vue` | 12470 | `detailSeq` 单调序号；`settleScroll` 分量解耦；404 分支补结算 |
| `src/web/dashboard/DashboardPage.vue` | 8824 | hub 改「容器＋当次位置」快照 |
| `src/web/shell/scroll-visibility.js` | 3028 | 方向采样改按容器 `Map` |

`tests/`：

| 文件 | 当前字节 | 本轮变化 |
|---|---|---|
| `tests/integration/crawl/task-routes.test.js` | 16040 | 20661 → 16040（−4621）：超出 20 KB，按功能边界拆出「最近一轮成果／历史轮次」投影用例 |
| `tests/integration/crawl/task-routes-round.test.js` | 5216 | 新增（E02/E03/E07/E08 四例，夹具仍 `_task-fixture.js` 唯一来源） |
| `tests/unit/crawl/port-observer-query.test.js` | 17983 | E07 期望改 `null` ＋ 新增「最新在途＋更早有结论」反例 |
| `tests/unit/crawl/port-observer.test.js` | 11175 | E11 改逐段取样；冲突读面样本 IP 由 TEST-NET 改真实全局地址 |
| `tests/integration/crawl/port-observer.test.js` | 9321 | 样本 IP `203.0.113.x` → `8.8.8.8`/`9.9.9.9`（不再把文档地址当可验证出口） |
| `tests/e2e/dashboard/_port-payload.js` | 4343 | 删无消费者 `FIXTURE`；导出 `portView` 供 `port-live` 复用；长错误夹具；出口示例改 `203.0.114.x`（避开特殊用途段） |
| `tests/e2e/dashboard/_task-payload.js` | 7533 | 来源字段换 `deduped`/`pendingPages` |
| `tests/e2e/dashboard/port-card-states.spec.js` | 6751 | 246 长摘要截断＋详情完整原文 |
| `tests/e2e/dashboard/port-monitor.spec.js` | 10222 | 221/233 事件倒序改真实先后比较 |
| `tests/e2e/dashboard/port-live.spec.js` | 3909 | 新增（`crawl-changed` 重取／不可见暂停两例） |
| `tests/e2e/dashboard/task-identity.spec.js` | 3691 | 新增 `1→2→1` 反例 |
| `tests/e2e/dashboard/task-scroll.spec.js` | 11406 | 275 改跨容器反例；新增未选任务／404 两例；274/277 补上滑露出页签 |
| `tests/e2e/dashboard/task-split-ratio.spec.js` | 3272 | 新增（281 同次切页／282 关闭重开两例） |
| `tests/e2e/dashboard/task-page.spec.js` | 19334 | 详情 6→7 行断言（19046 → 19334；余 666 B，下次新增须按功能拆分） |
| `tests/e2e/dashboard/dashboard-shell.spec.js` | 10963 | 251 加冻结原件字面比对 |

r1 未存盘基线字节数，故上表「变化」只对本次实测到的两个文件给出精确前后值，其余按当前值登记（体积 gate `SIZE_OVER_20000=0`）。

## 3. 未能验证项（如实登记）

1. **进程级重启（282）未验**：本沙箱无法重启服务进程后再进浏览器核对分栏比例。替代证据＝`ui_pref` 跨 reader 持久化 integration 用例（`task-routes.test.js:214`）＋本轮「关闭 S04 再打开」e2e（`task-split-ratio.spec.js:49`）。不声称进程重启路径已验证。
2. **`crawl-changed` 的传输层用浏览器边界替身**：`port-live.spec.js` 以假 `EventSource` 注入事件，`main.js:49` 的订阅、`PortMonitorPage` 的可见性判定与重取走真实代码；真实 SSE 网络流在浏览器内未单独验证。
3. **「修复前」不能原地复跑**：旧代码已被 r1 覆盖，旧态输出逐条引自复核报告 §3 原文，未伪造本轮旧态实跑。
4. **暗色 tokens 的 `surface`/`appBar`（`#252525`）在冻结原件样式块无字面来源**：属 AGENTS.md §0 已登记的 `tokens.json` 缺口，不在本轮 10 条内，未改 `tokens.json`；本轮 251 只对 `primary`/`accent`/`border` 与冻结原件做字面比对，并断言暗色取另一取值而非第二套配色。
5. **G-CAND-217 的「基本 PID 详情与逐页完成情况」无本轮承载**：原件要求该信息保留在**作品详情／逐页完成情况**中，且明令不得在 Pixiv 来源成果区新增汇总卡或数量汇总行；M4 的「最近一轮成果」是**来源级**投影，作品级逐页进度属后续批次的作品详情面，本轮不建新面，登记为未交付（不得以来源级数字代替）。
6. **Playwright 默认并发不可用**：7 worker 触发 V8 `Zone Allocation failed`，仅 `--workers=1` 能跑完；不据此判定任何产品缺陷。

## 4. 五项逐条表态

1. **功能完整**：10 条每条都有可复跑证据——服务端 5 条给 probe 实跑输出（`m3m4-srfix-r2-probe.txt` L1–L7），UI 5 条给 spec 文件:行与 `149 passed` 全量实跑；每条断言在旧态下都会失败（E07 的 900、E11 的 `registered:true`、E01 的详情被清、E08 的 0/0、E09 的拉回、E10 的 `hidden:false`、SR2-E01 的字段存在、SR2-E02 的导出存在）。未交付面（§3-5）明确登记，不以判定措辞替代实现。
2. **模块化**：改动全部落在既有职责文件，未新建层、未新增产品文件；`task-routes.test.js` 超出 20 KB 时按功能边界（最近一轮／历史轮次投影）拆出 `task-routes-round.test.js`，不是压缩、不是为拆而拆的命名空间；`SIZE_OVER_20000=0`。
3. **禁止补丁套补丁**：同一规则仍只有一处权威实现——可靠观测时间只在 `deriveStates`、公网判定只在 `isPublicIpv4` 前缀表、来源级计数只在 `counters.metricsFor`、详情请求身份只在 `TasksPage.loadDetail` 的 `detailSeq`、滚动方向只在 `scroll-visibility`；hub 不再自带方向语义（改为纯转交容器与位置）。没有覆写、兼容层或旁路。
4. **禁止给不存在的东西加判定、校验**：删掉 D013 禁止的 `unknownWorks` 汇总与词条、删掉无消费者的 `FIXTURE` 导出；`observedAt` 不再拿在途请求的开始时间充当结论（删判定而非加判定）；`detailSeq` 单调序号替代按任务 ID 的伪身份；hub 删掉 `scrollTop` 的「最后滚动者」动态读取，改为事件时快照。
5. **良好的修改空间**：来源详情字段集仍只在 `LAST_ROUND_DETAIL_FIELDS` 一处声明（7 项由数据驱动渲染，加字段不改模板）；滚动恢复的两栏分量各自结束，后续加第三栏不牵动他栏；`scrollSource`＋按容器 `Map` 使显隐指令对任意数量滚动容器成立，壳只转交不复制逻辑；`deduped`/`pendingPages` 与既有 `checked`/`newPages` 同源（`metricsFor`），不引入第二套统计口径。

M3M4 SR-FIX R2 DONE closed=10/10 tests=812 fail=0 size=0
