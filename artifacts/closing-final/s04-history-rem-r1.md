# S04 端口历史计数整改 r1

状态：整改完成，待独立审核

## 候选、根因和同类路径

- 候选 HEAD 为 `7b0c4d4d858271f692ed1614250638d1b18668c6`，待验工作矩阵 SHA-256 为 `0B438935B8A86D9B19AF5DFA8B862B3C5914AF0763654A17168F98F91B46029D`。开始前 src/tests 无差异。
- 同类路径检索覆盖 `port_observation`、`runStart`、端口窗口消费者与运行状态聚合。S04 主卡经 `GET /api/dashboard/ports → portsView → buildPortView`。目前每口运行前仅取最近一行，用来保留时间和历史节点；`summarizeWindow` 的现行五分钟覆盖判据刻意过滤当前运行之前的行。运行状态聚合也使用本次运行，但不展示历史窗口。主卡 `PortCard.vue:43–55` 只能识别当前 `window.covered`，不可从该组件已有数据拯救旧计数。把历史值伪装成当前 window 会污染零请求、可用性和时间口径。
- 原件 G227、G232 要在当前不可证时保留过去已可靠的值。G228 保留真实当前窗口和本次运行，禁止把旧值合并进入。对未覆盖原始历史、缺可靠采样边界、当期尚不足五分钟都须区分。先落各 seq 的可复现红态。

## 用例红态和边界

| seq | 命令与实际红态 | 路径归属 |
| --- | --- | --- |
| 219 / G-CAND-227 | `node --test --test-concurrency=1 tests/integration/crawl/219-port-window-restart.test.mjs`，1 fail、退出 1。重启前覆盖窗为成功 1、5xx 1；重启后保留原 lastUpdateAt、过期、未知当前、当前累计归零后，可信历史的采样时间断言期望 1700000305001，实际 undefined。见 `s04-history-rem-r1-red-node.log`。 | 真 SQLite，经 `createCrawlRepository` 组合 `src/server/crawl/port-observation-repository.js` 与 `createPortObserver`；原始记录持久化与历史证据读面真实可达。 |
| 224 / G-CAND-232 | `node node_modules/@playwright/test/cli.js test --config <隔离>/playwright-local.mjs --reporter=line 224-port-window-evidence.spec.js`，1 fail、退出 1。S04 真页面收到含独立历史统计的接口夹具，当前未知与过期、最后更新时间已出现，缺少应显示的成功 1。见 `s04-history-rem-r1-red-ui.log`。 | `PortMonitorPage.vue` 从同源端点读取真实视图形状，经 `src/web/dashboard/PortCard.vue` 使用状态词源 `src/web/dashboard/labels.js` 并渲染供测试断言的卡片。 |

按白名单，产品侧先停在仓储、组件、词源三条边界。现有观测表可兼容存放记录所属运行的来源证据，现有旧行无此事实，单凭时间间隔无法断定多条旧记录来自同一运行。若采用真实运行边界，旧未证样本须保留原始历史及时间，窗口明确未知。不能将历史结果填进当前 window 回避组件改动。

## 实现及绿态

已按同轮扩单 `dispatch-s04-history-rem-r1-scope.md` 增补端口观测仓储、端口卡和文案三处写入。产品范围仍限 S04 的端口历史读面。

- **采集来源**。组合根创建唯一真实 `portObserver`。`port-observer.js:73–85,90–113` 的闭包生成一次 UUID，作为当前观测器采集身份，与已有行一起写入 `detail_json.collectionId`。请求 attempt 行与 done 翻转维持同一来源；翻转仍只更新 pending 行。各进程独立标识，同一毫秒的前次记录不能成为新运行的请求状态或当前节点证据。非正常退出留下的 pending 记录不能作为历史窗口终点。并发多口各据自身端口和采集身份取证，仍走同步 SQLite 观测写面，读面不写库。
- **历史读面**。`port-observation-repository.js:35–61` 按端口和采集身份提供最早在场证明与最后一条有结论观测的时间。`port-observer-query.js:38–67` 以同一个覆盖判据选中最近可证采集窗口，当前和历史共用 `summarizeWindow`。历史界限为选中采集身份的 `[asOf-5分钟, asOf]`；未见可靠终点或未满足完整窗口时沿用更早已证窗口，无任何证据则 null。本次运行详情、分类计数、请求与节点状态使用其各自现有入口，历史计数独立经 `lastReliableWindow` 返回，不参与当前口径。
- **查询边界**。每次观测器装配执行一次 SQL GROUP BY，结果为每口每次有结论采集的一对边界，不读全量旧事件正文回 JS。只对每口一个入选窗口以索引范围取数。完成后固定只读映射供端口 GET 复用，运行状态与页面重复读不重新聚合历史。未以固定回看时长或固定条数截断历史。真实 SQLite 试取 100,000 原始行，SQL 产 1,000 个边界组，10 个已覆盖口仅取 510 事件行。EXPLAIN 显示初始聚合 SCAN 现有 port/ts 索引及临时 B-tree，切片为 SEARCH (port=? AND ts>? AND ts<?)。本机 SQL 113 ms，连十个切片 118 ms。此是一次装配成本实测，非通用性能保证。证据 `s04-history-rem-r1-query-plan.log`。恒久无上限保留历史时，装配扫描成本随持久记录量增长。
- **卡片呈现**。`PortCard.vue:43–62,177–186` 当当前窗缺证、历史窗有证时保留「未知／未采集（近5分钟）」，另示上次可靠窗、独立采样时间与该时点分类计数；当前窗覆盖后恢复当前数值，历史不占首层。G-CAND-227 要求的最新更新时间和过期标记独立保留。`labels.js:84–86` 复用同一现行五分钟口径与绝对日期格式。
- **[选择]** 比较了跨运行直接拼接原始时间戳、在 GET 持久化快照、用已有观察记录附加来源三种做法。采用第三种，因它能区分短运行与可靠采样，不改变 GET 的只读性质，不需要迁移，也不复制统计写入。此前数据库的无来源行仍可供最后更新时间等原观测事实。无跨次覆盖证据的旧行保持历史窗未知。历史采样截止选有结论观测时间（例如出口检查或请求结果）；仅因浏览器查询时钟走过五分钟且其后无采集结论，无法回溯证明该时间点已采样。留存与过期判断无新增统一时间阈值。

定向 Node 37 条全绿，含 seq 219 两条真实 SQLite 用例：同毫秒重启、历史 1/1、旧库缺来源、真实新观测从不足覆盖到完整覆盖；上一有结论的 0 值窗口在更新但不足覆盖的运行后仍保留，并断言三次装配三次 SQL 查询，portsView/runtimeView 复读不增加。seq 224 的浏览器用例首次组跑中已绿，复验记录见下节。

## 门禁、S04 复验和逐 seq 回填证据

### 浏览器同库重启

- `s04-history-rem-r1-real-restart.log` 的首个真实 app 实例在隔离子进程用 IPC 将合成 HTTP 200／503 送到真实 `taskRecorder.attempt/done`。fixture 的模块钩子只捕获生产装配完成的同一 observer 输出，未替换其计数逻辑、SQL 或页面请求。首进程置钟快进 310 秒，覆盖窗成功 1、5xx 1。关闭后使用同一数据库，第二实例正常装配并在真实 Chromium 上从 GET 渲染上次可靠历史，结论仍为成功 1、5xx 1，同时当前未知、本次运行 0 和原 lastUpdateAt。前后 PNG 为 `s04-history-rem-r1-real-window-before-restart.png` 和 `s04-history-rem-r1-real-window-after-restart.png`。probe 退出 0。
- `s04-history-rem-r1-legacy-restart.log` 原始 SQLite 确有按时间排列的 200、503，缺少已固化的采集身份。后续重启保留原始记录和最后更新时间，历史窗口明确未知，未把形式上跨度超过五分钟的独立行并为可信历史。两张 legacy PNG 与日志同目录。probe 退出 0。
- 两个探针共用首次取证的回环端口 15199，禁止测试进程连接其他本机端口或外部主机。临时 `src`、`dist/web`、SQLite 和浏览器会话均由候选副本独立运行。保存夹具全源码于 `s04-history-rem-r1-fixture-source.log`。复跑时按初检报告创建隔离当前源码目录及同一 Playwright/Node 路由边界，还原对应夹具文件，把 S04_EVIDENCE 指向本轮证据目录。执行 `node <隔离目录>/s04-real-writer-restart.mjs`（有证）与 `node <隔离目录>/s04-window-restart.mjs`（无证）。SQLite 查询计划执行 `node <隔离目录>/history-query-plan.mjs`。

### gate 与回填索引

| seq | 归属与可运行证据 |
| --- | --- |
| 219 | `port-observation-repository.js:35–61`、`port-observer.js:73–85,283–327`、`port-observer-query.js:38–67`。新增 `219-port-window-restart.test.mjs`，真实 SQLite 重启测试 2/2。 |
| 220 | 回归义务。`port-observer-query.js:51–78` 的统一聚合，`port-observer.js:283–287` 的当前范围。现有 `port-observer-query.test.js` 的 PT09、PT15 和本次运行边界，本轮 219 的当前转有证与真实重启前后对照均运行。 |
| 224 | `port-observer-query.js:284–314` 的未知与过期界限，`PortCard.vue:43–62,177–186` 和 `labels.js:84–86` 的历史/当前分开展示。新增 `224-port-window-evidence.spec.js:4`，首次组跑该例通过。 |
| 253 | 关联复验义务。以实际 app 的 S04 入口 `GET /api/dashboard/ports`、两次正常装配与真实浏览器对照复跑。见本节两份同库重启日志与截图。终局状态仍由主控和独立审核处理。 |

四校验器 `verify-batch-plan`、`verify-schedule`、`verify-batch-table B04`、`verify-readers` 都退出 0，零读者末行 `PASS ZERO-READER keys=2143`。钩子后缀按 1642 个代码文件实扫 `CODE_COUNT=0`。候选文件散列与 `git diff --check` 退出 0 见 `s04-history-rem-r1-candidate.log`。构建退出 0；实际修复项 219/224 的归属快照 522 模块、31 状态持有者、missing=0。`219,220,224,253` 检索快照报告 220、253 未有独立文件名前缀，二者在本轮为回归与关联实机取证，运行证据见上表。

初次 32 例浏览器组 31 通过、1 超时，失败为现有 seq 277 在点击「抓取任务」时被主容器或全局顶栏拦截。日志保留于 `s04-history-rem-r1-initial-ui.log`。同模块旧候选在并行运行负载下用相同 Chrome 与视口重复运行 3 次均超时，其中两次打印相同点击拦截，一次只记录超时，见 `s04-history-rem-r1-baseline-277.log`。两次定位到点击拦截的运行未进入 277 的关闭/重开状态断言。同候选第二遍 32/32 通过，21.7 秒，见 s04-history-rem-r1-green-ui.log。保留原断言，等全仓 Node 命令结束后无并行负载复跑组测。全仓 `node --test --test-concurrency=1` 实际退出 0，3304 tests / 3303 pass / 0 fail / 1 skipped（776901.3789 ms），见 `s04-history-rem-r1-full.log`。唯一跳过项仍是被占用监听口环境下无法构造的 r5 B1。最终无竞争浏览器复验在 Node 退出后启动，实测 31 通过、1 超时。

### 既有 seq 277 定向分诊

`s04-history-rem-r1-ui-isolated.log` 为 Node 退出后的 32 条组跑，224 等 31 条通过，仅既有 277 在 `dashboard-shell.spec.js:98` 的任务页签点击被拦。相同隔离条件下旧候选独跑 277 两次，2/2 在同一点击处被同一主容器或顶栏拦截，见 `s04-history-rem-r1-baseline-277-isolated.log`。原用例的 scrollTop=300、299 两次赋值相邻，未等待首个下滚的页签隐藏。生产方向指令按动画帧读取位置（`scroll-visibility.js:26–38`），相邻两次赋值可能在同一采样前合并。日志定位到测试点击前的页签状态，未进入产品关闭、重开和恢复断言。

保持原用例及断言，使用同一真实应用的隔离分步探针分别对照旧、新候选。等端口卡可见，先到 y=300 观察 `hidden=true/pointer=none`，再上滚到 y=299 观察 `hidden=false/pointer=auto`，点击任务后关闭并重开。两端都恢复端口页和正的滚动位置，探针先观察到保存位置 299，再读取时两端均为 305。两份日志 `s04-history-rem-r1-277-phase-old.log`、`s04-history-rem-r1-277-phase-new.log` 均退出 0。该前置时序超时在候选前已存在，本轮历史计数改动未引入。原 277 测试的时序修缮可另派，现有残余结果如上。

## 最高要求 2—5

2. **模块化**。仓储提供证据边界和指定窗口原始行，观测器装配只负责采集来源与端口读链，纯聚合只负责将输入变成可信读模型，组件只呈现同一读模型。所有新调用都走现有仓储组合入口、导出方法或已存在的端口接口，不深引用对方内部字段。未增加继承和可变全局。装配期确定的历史映射只读。最大变更代码文件 18234 B，实测代码后缀超限 0。
3. **禁止补丁套补丁**。当前和历史重复使用同一覆盖判据与请求分类聚合，历史证据附在同一观测行，未引入覆盖链、替代当前窗口或写 GET。旧库不回填来源数据。
4. **禁止多余判定**。历史查询和窗口呈现各有真实生产调用方。有来源、来源不足、当前已覆盖、当前未证但历史可用均有可运行证据。未新增没有调用方的端点。
5. **必须留下良好的修改空间**。窗口时长、计数分类与覆盖判定分别沿用已有常量和函数，历史采样文案复用日期和窗口格式。四页、左 ≡ 和状态指令未改；工作矩阵与批次账保持候选版本。

S04_HISTORY_REM_R1: READY
