# B03 · 第6阶段真实实机异常定位与红态补证

执行席：Group（节省额度链）

执行日期：2026-12-19

派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase6-live-red-reproduction.md`

## 0. 结论

- 已稳定复现两个真实代码机制红态，均来自真实生产入口的实际组合路径，不是固定墙钟断言：
  1. **作品步进边界反复全量扫描排队任务**：48 个作品边界各扫一次 1703 个 queued 任务，共 `81,744` 行；伴随 `81,746` 次账号读取和 `83,447` 次任务/进度读取。三次连跑均红，计数完全一致。
  2. **启动扫描对同一图库重复两次全量存在性核查**：150 个虚拟本地文件产生 `2` 次 `listAllFiles()` 和 `450` 次 `stat`，构成为扫描 150 次 + 两次全量 presence 各 150 次。三次连跑均红，计数完全一致。
- 已保留两个绿态对照：tier1 边界快速放行仍为 `queuedScans=0`；无待核样本的启动扫描只做一次全量 presence。
- Y 口 57 个 catalog 请求在隔离 `site-ports` 层全部按 800 ms 口窗排空，**生产“57 排队、idle、5 分钟零发起”未在口窗层复现**。当前证据只能把嫌疑继续指向请求入队前的 admission/取数、事件循环被同步工作阻塞或生产观测口径，不能归因成站点口窗算法。
- 06-03 的动态封面/高清同源地址新增绿态补证；只覆盖 `fetchCoverBlob` 地址构造和实际 `fetch` 目标，不是完整浏览器、真实图库或动态加载验收。
- Python 进程频繁创建退出未新增红态。现有 594 定向 6/6 绿，证明当前复用键、空闲 24 上限、60 秒空闲淘汰和超时后换连接均按现有实现工作；生产异常目前只能列为“活跃会话/键分布/生命周期观测不足”，不能据此宣判产品 bug。
- 抓取 `done` 零增量、`failed_retryable` 增长、P 图片无观测、待绑定 74 不动、重扫 done 仍为 1、封面仅 +10、本地 HTTP 慢仍是真实缺口或待分诊项，不能把本报告的局部合成红态当作第6阶段或 L3 已通过。
- 本单未修改共享产品、测试、配置、工具、矩阵、台账、`dist` 或运行库；未启动/停止生产、未访问生产库或外站、未运行全量 Node/构建/Playwright、未提交推送。

## 1. 交付物与隔离基线

| 项目 | 内容 |
|---|---|
| 隔离 worktree | `D:\tmp\codeg-r275-phase6-live-red` |
| HEAD | `2d4370e2e5655b51630f535dd990c8209cab083b`（`baseline: current working tree for phase6 supplemental`） |
| 基线补丁 | `phase6-supplemental-baseline-tests.patch`，SHA256 `469F15524A1E2CA1B3CB2BE4A88545C6E46EFD4B077158383FADC87A9F5F8FA2` |
| 增量补丁 | `phase6-live-red-reproduction-tests.patch`，15,162 B，SHA256 `42BD8237C061F362B0693DC0195710436BE6E11DE855820DDBA9AA37F558C088` |
| 应用顺序 | 先 `phase6-supplemental-baseline-tests.patch`，再本增量补丁 |
| 补丁范围 | 仅 `tests/`，4 个新增文件、352 行新增、0 个修改产品文件 |
| 干净应用核验 | `D:\tmp\codeg-r275-phase6-live-red-patchcheck2`；基线/增量 `git apply --check --whitespace=error-all` 与实应用均 exit 0；4/4 文件 SHA256 与执行副本一致 |
| 证据目录 | `artifacts/B03/circle-y123-20261218/phase6-live-red-reproduction/` |
| 报告 | `artifacts/B03/circle-y123-20261218/report-group-phase6-live-red-reproduction.md` |

实际补丁应用核验见 `phase6-live-red-reproduction/patch-apply-check.txt`。测试文件大小均远低于 20 KB，最大 4,958 B，见 `test-sizes.txt`。

隔离边界：

- 未读取或复制生产库、账号、Cookie、真实图片；启动 presence 测试只用内存数据库与虚拟文件系统。
- 未访问真实外站；唯一网络相关绿态只访问 `127.0.0.1` 回环或测试替身。
- 未启动生产实例、未停止现有服务、未写共享 `dist`。
- 未运行全量 Node、生产构建、Playwright 或真实桌面。
- 未修改共享产品/测试/配置/工具/矩阵/台账，未提交、未暂存、未推送。

### 1.1 实际命令

以下命令均在隔离 worktree `D:\tmp\codeg-r275-phase6-live-red` 执行；Node 为 `v24.21.0`，测试数据为内存库、虚拟文件或 `127.0.0.1` 回环：

```powershell
node --test --test-concurrency=1 tests/integration/crawl/phase6-live-boundary-fanout.test.mjs
node --test --test-concurrency=1 tests/integration/library/phase6-live-startup-presence-duplicate.test.mjs
node --test --test-concurrency=1 tests/integration/platform/phase6-live-y-backlog-control.test.mjs
node --test --test-concurrency=1 tests/integration/platform/phase6-live-local-image-address.test.mjs
node --test --test-concurrency=1 `
  tests/integration/library/presence.test.js `
  tests/unit/crawl/scheduler.test.js `
  tests/integration/platform/phase6-performance-baseline.test.mjs `
  tests/integration/platform/phase6-supplemental-scheduling.test.mjs
node --test --test-concurrency=1 `
  tests/integration/platform/594-persistent-transport.test.mjs `
  tests/integration/platform/594-worker-idle.test.mjs
git diff --check
```

红态命令各运行 3 次；Y/同源/594/相邻回归均在此隔离副本定向运行。补丁检查在独立 worktree
`D:\tmp\codeg-r275-phase6-live-red-patchcheck2` 中按“基线与增量”两次 `git apply --check --whitespace=error-all` 后实际应用。

## 2. 来源实机事实（定位输入，不在本轮重新采样）

依据 `report-group-phase2-final-build-live.md`、`phase2-final-live/`、`docs/site-rate-limits.md` 与维护台账 06-01..06-04：

| 维度 | 已取得的真实事实 | 本轮处理 |
|---|---|---|
| 启动/首屏 | 快捷方式到 HTTP 200 `10.5027 s`；初始首屏等待 60 s 超时；T5 首卡/首封面 `25.923/30.730 s`；T15 后仍 `14.166/18.987 s` | 已定位启动 presence 重复成本；完整桌面仍未验收 |
| 规模 | 922 画师、345,423 作品、190,710 封面 | 边界夹具采用 1703 queued（T15 实际 queued），作品数取可控中间量 48 |
| 抓取 | `done` 四轮均 488，约 46 h 无完成；`failed_retryable 648→880`；`queued 1342→1953→1828→1703`；`running 766→140→170→207` | 已证明边界扫描存在乘法成本；零 done 全链未闭合 |
| 待绑定/重扫/封面 | `binding_candidate.pending=74` 四轮不动；`rescan done=1`；cover T15 仅 +10 | 未新增稳定红态，留 L3 缺口 |
| Y | T15 排队 57，T10→T15 零发起，8377 为 idle | 口窗层 57/57 绿态对照；上游/主线程仍待测 |
| P 图片 | 三个窗口均无 P image 观测 | 观测缺口，不能判“没有请求” |
| Node/Python | Node 主线程 `94.5/99.1/95.1%`；Python 数 `13→47→39→49`，窗口内多次创建/退出 | 边界扫描可造成主线程阻塞候选；Python 无新红 |
| 本地 HTTP | health 冷样本最高约 3057 ms；waterfall 约 2.2 s；artist-panel 4.55–4.70 s；notifications 1.84 s；ports 最大 3.25 s | 尚无分段 SQL/序列化/事件循环延迟证据，留 L3 |
| 下载 ID7 | 分辨率 `1551x1080` 反复拒绝、尝试数持续增长 | 已归第三阶段，本单不重复整改或造红 |

## 3. 红态一：作品边界的全量排队扫描

### 3.1 测试

文件：`tests/integration/crawl/phase6-live-boundary-fanout.test.mjs`

夹具走真实：

- `createEngine`
- `createScheduler`
- 真实 crawl repository 与内存 SQLite
- 48 个 Y 作品记录
- 1703 个 queued D 任务
- 一个非 tier1、非勾选的任务作为当前执行任务

测试不设墙钟阈值，只统计真实调用：

- `queuedPriorities` 调用次数与实际返回行数
- 每个候选调用 `accountsOf` 的次数
- 每个候选读取其他任务 `progress_json` 前的 `getTask` 次数

### 3.2 实际红率

| 轮次 | 退出码 | 进程耗时 |
|---|---:|---:|
| 1 | 1 | 1256 ms |
| 2 | 1 | 987 ms |
| 3 | 1 | 865 ms |

三轮原始输出完全一致：

```text
queuedScans=48
queuedRows=81744
accountCalls=81746
progressReads=83447
```

断言要求每个作品边界不得重新枚举全部 queued 任务；实际 48 个作品产生 48 次全队列查询、81,744 行返回，并继续对每行做账号读取与进度解析。3/3 次红，不是偶发环境错误。

证据：

- `phase6-live-red-reproduction/boundary-fanout-scale-run1.log`
- `phase6-live-red-reproduction/boundary-fanout-scale-run2.log`
- `phase6-live-red-reproduction/boundary-fanout-scale-run3.log`
- `phase6-live-red-reproduction/red-runs.csv`

### 3.3 实际调用路径

1. `src/server/crawl/engine.js:189-223`：`processCatalog` 每处理一个作品，先持久化进度，再调用 `scheduler.atBoundary(current, { competes, defer: true })`。
2. `src/server/crawl/scheduler.js:112-121`：`atBoundary` 每次调用 `repository.queuedPriorities(snapshot, task.tier)`，再对结果逐行执行 `reTier(...) < task.tier && competes(row)`。
3. `src/server/crawl/engine.js:199-201`：`competes` 对每个候选调用 `accountsOf(other.artist_id)`、`repository.getTask(other.id)` 和 `JSON.parse(progress_json)`。
4. `src/server/crawl/repository.js:168-177`：`queuedPriorities` 每次查询当前全部 queued（或无 boundaryTier 时 queued+yielding）任务，没有按“当前作品边界所需竞争集合”做增量索引或复用。

因此真实规模下，单个任务执行的成本不是 `O(records + queued)`，而是每次作品边界都要重新支付一次全队列查询与候选解析成本，形成近似 `O(records × queued × accounts)` 的组合。

### 3.4 绿态对照

同文件第二个用例使用相同 1703 个排队任务，但当前任务为 tier1。三轮均通过，`queuedScans=0`，证明 `scheduler.js:113` 的 tier1 快速返回没有被新测试破坏。该绿态只证明已选/高档快速路径保留，不证明真实高负载下的边界成本正常。

## 4. 红态二：启动 presence 重复全量核查

### 4.1 测试

文件：`tests/integration/library/phase6-live-startup-presence-duplicate.test.mjs`

夹具走真实：

- `createLibraryServices`
- 真实 scanner、presence、repository
- 150 个虚拟图库文件
- fake `fsOps` 只记录 `listAllFiles` 与 `stat`
- 不读取任何真实图片或生产目录

### 4.2 实际红率

| 轮次 | 退出码 | 进程耗时 |
|---|---:|---:|
| 1 | 1 | 764 ms |
| 2 | 1 | 990 ms |
| 3 | 1 | 752 ms |

三轮原始计数一致：

```text
listAllFiles=2
fileStats=450
```

构成：

- 扫描阶段每文件一次 `stat`：150
- `presence.verifyPresence()` 第一次全量：150
- 返回时第二次 `presence.verifyPresence()`：150

即同一启动轮对同一批文件做两次全量存在性核查。测试断言一次启动核查不得重复列全量 `local_file`，实际 3/3 红。

证据：

- `phase6-live-red-reproduction/startup-presence-duplicate-run1.log`
- `phase6-live-red-reproduction/startup-presence-duplicate-run2.log`
- `phase6-live-red-reproduction/startup-presence-duplicate-run3.log`
- `phase6-live-red-reproduction/red-runs.csv`

### 4.3 实际调用路径

1. `src/server/wiring/startup-jobs.js:57-68`：存在待核画师样本时，启动阶段传入 `onIndexed`。
2. `src/server/library/routes.js:36-56`：
   - 扫描非冻结且存在 `deferred` 时，先 `await presence.verifyPresence()`；
   - 再执行 `onIndexed`、核实剩余 `deferred` 项；
   - 返回结果时又执行 `presence: await presence.verifyPresence()`。
3. `src/server/library/presence.js:20-43`：`verifyPresence` 先 `repo.listAllFiles()`，再逐文件异步 `stat`，并在循环中读回当前文件行。

真实生产已确认封面目录约 190,710 个文件，但本轮没有单独取得 `local_file` 行数，不能把“封面数”直接等同于 presence 行数。若真实 `local_file` 规模同阶，则该重复路径会把启动 I/O 和主线程/异步队列压力放大一倍以上。

### 4.4 绿态对照

同文件第二个用例不传 `onIndexed`：启动扫描只做一次最终 presence，`listAllFiles=1`，三轮均通过。它证明无待核样本路径正常，不能抵消待核样本路径的重复成本。

## 5. Y 口 57 排队：口窗层绿态，生产零发起未复现

文件：`tests/integration/platform/phase6-live-y-backlog-control.test.mjs`

- 使用真实 `createSitePorts`、真实优先级注册、单 Y 口 8377、Y 的 800 ms 间隔。
- 57 个 catalog 形态请求全部从同一口排队。
- 可控 fake timer 下实际起发时间为 `10000, 10800, 11600, ...`, 最后一个为 `54800 ms`。
- 57/57 排空，退出 0。

结论：

- `site-ports.js` 的队列、口窗、`nextStart` 和 `signal` 重排在隔离条件下能正确排空 57 个 Y catalog 请求。
- 生产 T15 的“57 排队、idle、5 分钟零发起”不能归因成站点口窗算法本身。
- 下一层应按顺序检查：
  1. 请求是否真正到达 `site-ports.run`；
  2. `fetchRecords`/Y 目录取数是否卡在 `waitingForPort`、`pendingGroups` 或 admission；
  3. Node 主线程是否被边界全量扫描等同步工作长期占用，使 `setTimeout(signal)` 无法执行；
  4. 生产 `port_observation` 的 `idle`、排队计数与 `pending` 集合是否同一口径。

证据：`phase6-live-red-reproduction/y-backlog-control.log`、`green-runs.csv`。

## 6. 抓取零 done、failed_retryable 增长与队列流转

本轮不能把“648→880”单独判成产品 bug，也不能把边界红态直接宣称是唯一根因。已取得的代码事实是：

- `src/server/crawl/scheduler.js:138-155`：失败任务落 `failure` 事件后置 `failed_retryable`，增加 `fail_count`，没有完成即不代表 done。
- `src/server/crawl/task-drain.js:118-124`：drain 在没有可领取任务时，会把当前 `run()` 生命周期内未见过的 `failed_retryable` 全部改回 `queued`；失败再次发生后进入下一轮。
- `src/server/crawl/task-drain.js:59-85`：领取前还要按账号、站点和 `progress_json` 计算 pending groups、站点占用和 waitingForPort。
- `src/server/crawl/engine.js:189-223`：每次作品步进还要支付第3节的边界竞争成本。

这说明以下组合具备真实代码基础：

- 失败重试会持续改写 queued/running/failed_retryable；
- 单任务大量作品会持续触发边界全队列扫描；
- 高并发下 Node 主线程可能被同步 SQLite 查询、账号读取和 `JSON.parse` 占满，拖慢端口定时器和封面/查询响应；
- 但“为什么具体任务失败、失败类型分布、外站网络/429/4xx 是否占主导”仍需 L3 只读取证，不能用本轮合成红态替代。

未新增 `failed_retryable` 退避测试：现有规则只要求失败任务独立可重试，未规定固定重试间隔或单轮次数；无明确业务裁决时制造此类红态会构成新义务。L3 应先按失败类型、来源、连续失败次数和重试间隔采样，再由主控决定是否形成下一轮授权整改。

## 7. Python 进程频繁创建退出

本轮没有从真实生产时间线证明“创建风暴”由产品逻辑造成，因此不造伪红。

已核实际实现：

- `src/server/platform/gallery-process.js:9-16`：会话集合为已登记的 `@state-holder gallery-transport`，空闲上限 24，目录总期限 420 秒。
- `gallery-process.js:31-47`：按 `platform/transport/proxy/headers/auth/origin` 等组合开 worker。
- `gallery-process.js:49-69`：复用键相同且未过期的会话可复用；不同键会新开。
- `gallery-process.js:146-161`：成功归还且未过期的会话进入空闲集合，超过 24 个空闲会话时按归还顺序淘汰；空闲 60 秒后回收；非可复用/超时/失败则 kill。

现有 594 定向绿态：

- `594-persistent-transport.test.mjs`：非 P/P 连接复用、Cookie 隔离、超时后换连接、代理节点变化回收。
- `594-worker-idle.test.mjs`：25 个忙碌 worker 不驱逐独立 warm route，活跃请求不消耗空闲预算。

实际结果：6 tests / 6 pass / 0 fail / 0 skipped，exit 0，约 19.2 s。证据：`python-lifecycle-green-control.log`。

仍未测：

- 生产窗口内每个 Python PID 的创建/退出时间、对应 worker key、是否来自不同账号/代理/origin；
- 是否存在同一 key 在 60 秒内反复重建；
- 47 个进程中有多少是活跃、多少是空闲、多少是超时或失败退出；
- Node 主线程是否因 worker 管理同步路径产生额外阻塞。

因此当前状态是“实现有明确复用/淘汰规则，生产异常缺生命周期证据”，不是“Python 路径已通过真实性能验收”。

## 8. P 图片观测缺口

生产三窗口均无 P `image` 观测，但本轮没有访问外站，也没有生产 `port_observation` 的原始行可重新解释，因此：

- 不能判“P 图片没有请求”；
- 不能判“P 图片请求正常”；
- 不能用本地 `594-persistent-transport` 的连接复用绿态冒充 P 图片抓取绿态；
- 不能把无 `image` 观测写成产品红态。

L3 应同时读取 Ajax 与图片分类的原始请求开始/结束行，核对 `category`、端口、账号、URL 类型和 recorder 写入点；若观测面本身未记录图片，应先补观测口径，不能制造“请求不存在”的测试。

## 9. 06-03 本机动态图片地址

文件：`tests/integration/platform/phase6-live-local-image-address.test.mjs`，1/1 通过。

实际断言：

- 普通封面 `fetchCoverBlob` 目标为同源 `/api/cover/7`；
- 本地原图为同源 `/api/preview/hd/7?local=1`；
- 卡片携带的 `https://other.invalid/...` 没有被采用为请求 origin；
- 恶意 `pageKey` 只作为同源 query 参数，不改变 origin。

实际实现：

- `src/web/waterfall/cover-api.js:17-29`：封面/高清请求由本机 `/api/...` 构造；
- `src/web/waterfall/preview-model.js:64-69`：`hdUrlOf` 只构造 `/api/preview/hd/...`。

边界：

- 只验证地址构造与 `fetch` 调用目标；
- 未运行浏览器真实页面、滚动预取、详情大图、缓存或真实图库；
- 不能据此宣称 06-03 全量实机通过。

证据：`local-image-address.log`、`green-runs.csv`。

## 10. 相邻回归

已定向运行：

- `tests/integration/library/presence.test.js`
- `tests/unit/crawl/scheduler.test.js`
- `tests/integration/platform/phase6-performance-baseline.test.mjs`
- `tests/integration/platform/phase6-supplemental-scheduling.test.mjs`

结果：13 tests / 13 pass / 0 fail / 0 skipped，exit 0，约 3.1 s。

覆盖保留：

- presence 缺失只标状态，不删作品/下载历史；
- 启动/手动核验时机与异步行为；
- R34 全站时钟、G 每口 300 ms、共口异站不互阻；
- D019-3 作品边界让位、恢复与接续；
- 失败任务重试、任务去重；
- 详情/预取高于勾选封面。

证据：`adjacent-regression.log`、`green-runs.csv`。

## 11. 06-01..06-04 映射

| 维护项 | 本轮实际证据 | 当前判定 |
|---|---|---|
| 06-01：真实桌面几秒可读、检查期立即等待、成功后才下载、失败提示 | 启动 presence 重复红态；tier1/无 onIndexed 绿态；既有 640/检查期用例未在本轮重跑 | 找到启动 I/O 结构成本；完整桌面首屏仍未通过、仍未验收 |
| 06-02：同站口隔离、异站共口独立限流、G/R34、P Ajax/图片分开、积压与优先级 | 边界全队列扫描红态；Y 57 口窗绿态；相邻 R34/G 与 D019 绿态；不确定 P 图片 | 找到可能的主线程共因；真实站口利用率、P 图片和失败分诊仍缺口 |
| 06-03：本机监听、动态下载/缓存图均本机同源 | 封面/高清请求目标同源绿态 | 局部地址面绿；完整浏览器/动态图仍缺口 |
| 06-04：构建、全量门禁、真实桌面四轮、并行负载和选择性发布 | 仅本报告与证据目录 | 未执行全量、构建、桌面或发布，不能判阶段/L3 通过 |

## 12. 五项最高要求核对

1. **功能完整**：仅完成本轮授权的定位和红/绿补证；两个稳定红态有实际命令、退出码、计数和调用路径。抓取零 done、P 图片、Python 生命周期、待绑定 74、重扫/封面吞吐、本地 HTTP 与完整桌面仍未取得可运行终局证据，故不判第6阶段 PASS。
2. **模块化**：
   - 未新增产品依赖或产品 `extends`；测试通过既有入口/实际仓库对象验证，不新建旁路层。
   - 新增测试按问题分离：边界、启动 presence、Y 口窗、同源地址各自独立；没有“还…还…”混合职责。
   - 无新增产品级全局可变状态；测试计数器均为用例局部状态，`fetch` 在 `after` 恢复。
   - 四个测试文件均小于 20 KB，最大 4,958 B。归属快照只作索引，不当作结构 PASS；快照仍显示既有 seq 124/125 缺失和 43 个 state holder，未据此宣称结构通过。
3. **禁止补丁套补丁**：本单不改产品，不创建兼容层、旁路、迁移修缮或第二权威规则；只新增测试证据，待获得整改授权后再按单一规则修正产品。
4. **禁止给不存在的东西加判定**：每个红态都命中可达生产入口；Y、同源地址、Python 594 均为真实或已有可运行路径；没有为“未来可能”新增回退或不可达分支。
5. **必须留下良好修改空间**：增量补丁只新增 4 个测试文件（352 行），不修改基线测试、不复制实现；每条测试只表达一个业务事实，后续产品修正可定位到单一调用点，不需要一起改多处。

## 13. 结构、体积、调用面与补丁核验

- 4 个新增测试路径均在 `tests/`，无 `src/`、`dist/`、配置、矩阵或台账。
- 12 个关键产品源文件在隔离副本与当前共享工作树 SHA256 全部一致（12/12 MATCH），报告行号和根因对应当时实际版本；见 `source-hashes.txt`。
- 单文件字节：4569 / 4958 / 2413 / 1677，均 < 20,000。
- `git diff --check` exit 0。
- 补丁为统一 diff，`git apply --stat` 显示 4 files changed、352 insertions。
- 干净 worktree 中按基线补丁 → 增量补丁顺序检查与实应用均 exit 0，4/4 文件 SHA256 与执行副本 MATCH。
- 归属快照：`contract-index.json`，591 modules，43 state holders，missing seq 124/125；仅作为索引，不作为五项 PASS。

## 14. L2 阶段合并前建议

1. 在测试补丁启用后，按现有基线重跑四个新文件和相邻回归；预期 2 个红态在未修正产品时保持红，2 个对照保持绿。
2. 对边界红态保留 `queuedScans / queuedRows / accountCalls / progressReads` 四元断言，不改成墙钟；对 presence 红态保留 `listAllFiles / fileStat` 计数。
3. 真实阶段门禁仍需：
   - 全量 Node（含 `.mjs`、tools、当前基线测试）；
   - 阶段义务矩阵与 06-01..06-04 证据；
   - 20 KB/原件/结构/diff；
   - 隔离构建和受影响浏览器用例；
   - 不启动生产、不写共享 `dist`。
4. 本轮 29 例基线补丁的既有结果仅作历史材料；本单未重跑全量 29 例，不能把 29/29 旧结果冒充本轮 L2。

## 15. L3 真实桌面与最终验收建议

1. 真实快捷方式启动后，除现有 `/api/health`、首卡、首封面和四轮业务计数外，增加：
   - 启动阶段 `verifyAtStartup` 的 `listAllFiles`/presence 调用计数或日志；
   - Node event-loop delay 与主线程/子进程 CPU 样本；
   - Y 口 pending 集合、`nextStart`、`signal` 重排时间和实际请求开始时间；
   - P Ajax/图片分开的原始请求分类和端口；
   - 失败任务按 `failure.type/source/reason`、重试次数和相邻重试间隔；
   - Python PID → worker key → 创建/复用/淘汰原因。
2. 真实桌面首屏目标仍按用户“几秒内可读/滚动/封面/操作”判定；T0/T5/T10/T15 四轮不得用本单合成绿态替代。
3. 只有 L3 真实桌面、完整 Node/浏览器/构建/矩阵和发布前清账均通过，才允许选择性提交和推送。本单不提交、不发布。

## 16. 未解决与缺测

- 真实生产启动首屏、人工双击绝对时延、桌面滚动/封面/操作完整复验；
- 真实数据库规模下的 `local_file` 行数、presence 分段耗时和启动 I/O；
- 真实边界扫描的 event-loop block 时长、SQLite 查询计划、账号读取次数与页面响应关联；
- P 图片请求分类与观测；
- 抓取失败类型/来源/端点分布、429/4xx/网络错误与运行队列的真实关联；
- Python 生命周期和 worker key 分布；
- 待绑定 74、重扫 done 1、封面 +10、本地 HTTP 慢的独立根因；
- 全量 Node、构建、Playwright、真实桌面和发布门禁。

以上均不得用本报告局部红/绿态销账。

## 17. 最终判定

**本单完成：两个真实组合机制红态稳定复现，两个绿态对照保留，Y 口窗零发起在口窗层未复现，06-03 同源地址局部补证完成。**

**本单不代表：第6阶段通过、真实首屏通过、抓取吞吐通过、Python 性能通过、P 图片观测通过或 L3 验收通过。** 后续整改应先把边界扫描和启动 presence 重复作为优先候选交已授权执行席核产品修正；其余缺口按 L3 真实采样和现有失败分诊继续处理。
