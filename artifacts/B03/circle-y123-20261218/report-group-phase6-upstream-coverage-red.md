# B03 · 第6阶段剩余实机异常上游定位与逐义务覆盖

执行席：Group（节省额度链）

执行日期：2026-12-19

派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase6-upstream-coverage-red.md`

续接说明：原 Magpie 会话 `01a28e7c-6674-7883-bbe4-7a571908bd05` 在 22:23 中断；续接因 provider 元数据失败，本席按原派单在隔离副本重新核验并补齐报告。原范围不变，未重复派单、未等待自身、未重写已证明的两个红。

## 0. 结论

- 新增 3 个稳定上游红态，均走真实业务入口、按实际调用计数/状态断言，不使用固定墙钟：
  1. **关轮时按 P 作品重复全量枚举 crawl_task**：24 个 P 作品使 `listAllTasks()` 被调用 48 次（2 次/作品），而测试要求一次关轮最多 2 次共享/范围读；5/5 次运行均红（3 次定向 + 干净补丁副本 1 次 + 续接复核 1 次）。
  2. **P 封面元数据 Ajax 与图片未分别进入观测**：同一条真实 `fetchCover` 链实际发出 `ajax=1, image=1`，`port_observation` 只有 `['image','cover','ok']`，缺少 `['ajax','detail','ok']`；5/5 次运行均红。
  3. **Y 口 57 个真实排队 + 持有授权仍报 idle**：真实 `site-ports` 队列显示 `queued=57`、5 分钟窗口覆盖且 `window.ok=0`，状态却为 `idle`；5/5 次运行均红。
- 新增 4 个状态机绿态对照：端口 parked task 在同轮/新 drain 恢复、永久失败按每次后续 wake 重试、`failed_retryable` 保持轮次打开。它们证明当前重试/恢复行为符合现有规则，**不等于** 46 h 零 done 已解释或已通过。
- 复用前单两个稳定红（作品边界反复全扫、启动 presence 重复），未在本增量补丁中重复编写；前单 3/3 证据继续有效。
- 本轮定向绿态：干净补丁副本 50/50 通过；另有执行副本 8/8（本机边界/来源优先级）、12/12（调度相邻）、6/6（Python 594 生命周期）。这些绿态只证明对应隔离行为，不替代 L3。
- 2308 条有效义务已逐条归属：6 条 P6 直接、2 条全局约束、78 条 P6 明确支撑、39 条前阶段依赖、36 条跨阶段非本轮直接、2147 条不涉及；`effective-scope-2308.csv` 无缺号/重号。86 条 P6 相关义务已逐条登记断言、条件/负例、证据、实测覆盖、红绿/缺测与下一阶段（`coverage.csv`）。
- 当前不是第6阶段 PASS，也不是 L3 PASS：24 条 MISSING_L3、26 条 HISTORICAL_ONLY、6 条 RED_PARTIAL、2 条矩阵未实现、5 条 PARTIAL_GREEN，均未销账。`06-04` 与 `LAT-GATE` 仍缺全量/构建/真实桌面；真实 T0/T5/T10/T15、失败类型、Y 零发起、Python 生命周期和 HTTP/event-loop 仍未取得本轮可运行终局证据。
- 本单未访问外站、未读取生产库/凭据、未启动或停止生产、未运行全量 Node/构建/Playwright、未改共享产品/测试/工具/配置/矩阵/台账/`dist`、未提交推送。外站与生产状态只引用已取得脱敏材料。

## 1. 交付物、补丁与隔离基线

| 项目 | 内容 |
|---|---|
| 执行 worktree | `D:\tmp\codeg-r275-phase6-live-red` |
| 干净补丁检查 worktree | `D:\tmp\codeg-r275-phase6-upstream-patchcheck` |
| 基线 HEAD | `2d4370e2e5655b51630f535dd990c8209cab083b`（`baseline: current working tree for phase6 supplemental`） |
| 基础补丁 | `phase6-supplemental-baseline-tests.patch`，26,042 B，SHA256 `469F15524A1E2CA1B3CB2BE4A88545C6E46EFD4B077158383FADC87A9F5F8FA2` |
| 前单红态补丁 | `phase6-live-red-reproduction-tests.patch`，15,162 B，SHA256 `42BD8237C061F362B0693DC0195710436BE6E11DE855820DDBA9AA37F558C088` |
| 本增量补丁 | `phase6-upstream-coverage-red-tests.patch`，20,857 B，SHA256 `7999E808E24B500D0A9632BF0B248850326A26AE2F1DAA99C6927E6C99287DD6` |
| 应用顺序 | 基础补丁 → 前单红态补丁 → 本增量补丁 |
| 本增量范围 | 仅 `tests/`，6 个新增文件、464 行新增、0 个产品/配置/矩阵文件 |
| 干净应用核验 | 三轮 `git apply --check --whitespace=error-all` 均 exit 0；实应用均 exit 0；见 `patch-order-*.log`、`patch-apply-*.log` |
| 文件一致性 | 执行副本与干净副本 6/6 文件 SHA256 一致；17 个关键产品源文件执行副本/干净副本/当前共享树均 17/17 MATCH，见 `source-hashes.txt`、`source-hashes-shared.txt` |
| 证据目录 | `artifacts/B03/circle-y123-20261218/phase6-upstream-coverage-red/` |
| 本报告 | `artifacts/B03/circle-y123-20261218/report-group-phase6-upstream-coverage-red.md` |

本增量补丁只含以下 6 个测试文件；`git apply --stat` 为 6 files changed、464 insertions、0 deletions：

- `tests/integration/crawl/phase6-upstream-parked-task-resume.test.mjs`
- `tests/integration/crawl/phase6-upstream-retry-machine.test.mjs`
- `tests/integration/crawl/phase6-upstream-retry-round-gate.test.mjs`
- `tests/integration/crawl/phase6-upstream-round-close-scan.test.mjs`
- `tests/integration/platform/phase6-upstream-p-ajax-observation.test.mjs`
- `tests/integration/platform/phase6-upstream-y-queued-status.test.mjs`

隔离边界：

- 执行副本为独立 Git worktree；数据为内存 SQLite 或测试夹具，网络只访问 `127.0.0.1` 回环。
- 未复制生产库、账号、Cookie、真实图片；未读取或改写生产运行库。
- 未启动/停止生产服务；未写共享 `dist`；未运行全量 Node、共享 `dist` 的生产构建、Playwright 或真实桌面。640 用例若触发临时构建，只在隔离副本/临时目录，不作为生产构建或桌面证据。
- 未生成共享生产构建物或浏览器截图；本轮所有断言均为 Node 测试/内存库/回环，不冒充构建或桌面证据。
- 未修改共享 `tests/`、`src/`、工具、配置、矩阵或台账；共享树中不存在本增量的 `phase6-upstream-*.test.mjs`。
- `git status --short` 对本任务路径只显示报告、补丁、证据目录三项未跟踪；未暂存/提交任何产品、测试或配置改动。
- 外站与生产状态引用 `report-group-phase2-final-build-live.md`、`phase2-final-live/`、`docs/site-rate-limits.md` 等既有脱敏材料，不在本单重新采样。

证据索引：`phase6-upstream-coverage-red/artifact-hashes.csv`（证据/报告/补丁文件的大小与 SHA256）、`manifest.json`（基线、补丁顺序、红绿计数、覆盖计数与排除项）、`coverage-summary.json`（2308/86/1182 与状态分布）。

### 1.1 续接复核的命令与实际结果

在 `D:\tmp\codeg-r275-phase6-live-red` 执行，Node `v24.21.0`：

```powershell
node --test --test-concurrency=1 `
  tests/integration/platform/phase6-upstream-p-ajax-observation.test.mjs `
  tests/integration/platform/phase6-upstream-y-queued-status.test.mjs `
  tests/integration/crawl/phase6-upstream-round-close-scan.test.mjs
```

```text
✖ phase6 upstream: closing one round must not enumerate all crawl tasks once per P work
✖ phase6 upstream: a P cover metadata Ajax request must be observed separately from its image
✖ phase6 upstream: a Y port with 57 queued jobs and a held grant must not be reported idle
ℹ tests 3 / pass 0 / fail 3
exit=1
```

```powershell
node --test --test-concurrency=1 `
  tests/integration/crawl/phase6-upstream-parked-task-resume.test.mjs `
  tests/integration/crawl/phase6-upstream-retry-machine.test.mjs `
  tests/integration/crawl/phase6-upstream-retry-round-gate.test.mjs
```

```text
✔ phase6 upstream: a wake must resume a task parked for an unavailable Pixiv port while the drain is alive
✔ phase6 upstream: a fresh drain still resumes the parked task after the old drain ends
✔ phase6 upstream: a permanent failure is retried once per later wake and keeps growing
✔ phase6 upstream: a retryable failure keeps its round open while a healthy peer completes
ℹ tests 4 / pass 4 / fail 0
exit=0
```

证据：`resume-red-check.log`、`resume-green-check.log`。此前同一 3 个红文件已在执行副本各跑 3 次（`p-ajax-observation-run1..3.log`、`y-queued-status-run1..3.log`、`round-close-scan-run1..3.log`），并在干净补丁副本合并跑 1 次（`clean-patchcheck-red.log`，3 fail / exit 1）。因此三个新红均为 5/5 稳定，不是单次偶发。

干净副本首次运行因未链接 `node_modules` 报 `ERR_MODULE_NOT_FOUND`（`sharp`/`undici`），见 `clean-patchcheck-red-environment-missing-node_modules.log`；该次只作环境失败记录，**不是产品证据**。链接依赖后重跑得到 `clean-patchcheck-red.log` 的 3/3 红。

### 1.2 L0 自查

`l0-checks.log` 记录：

- 6 个测试 `node --check` 全部 exit 0；
- 6 个文件大小 4,027 / 2,273 / 2,645 / 2,869 / 3,432 / 3,364 B，均 `< 20,000`；
- `git diff --check` exit 0；
- 本增量无 `src/`、`config`、`dist`、矩阵或台账路径。

## 2. 已取得的生产实机事实（只引用，不在本单重新采样）

来源：`report-group-phase2-final-build-live.md` 第 13、85–93、124、138、155、173、184、202–211 行；`phase2-final-live/T0.json`、`T5.json`、`T10.json`、`T15.json`；`docs/site-rate-limits.md`。

| 维度 | 已取得事实 | 本单处理 |
|---|---|---|
| 启动/首屏 | 快捷方式到 HTTP 200 `10.5027 s`；初始首屏等待 60 s 超时；T5 首卡/首封面 `25.923/30.730 s`；T15 后仍 `14.166/18.987 s` | 沿用前单启动 presence 红；完整桌面仍缺 L3 |
| 规模 | 922 画师、345,423 作品、190,710 封面 | 夹具取可控中间量，避免复制生产数据 |
| 抓取 | `done` 四轮均 `488`，约 46 h 无完成；`failed_retryable 648→697→791→880`；`queued 1342→1953→1828→1703`；`running 766→140→170→207` | 新增关轮成本红与状态机绿态；零 done 全链仍未定因 |
| 重扫 | `rescan_queue.done/queued/running` = `1/722/192 → 1/804/110 → 1/773/141 → 1/744/170` | 15 例重扫/封面绿态；生产 done 仍为 1，缺 L3 |
| 待绑定 | `binding_candidate.pending` 四轮均 `74` | 5 条 binding 证据为 HISTORICAL_ONLY；无新红 |
| 封面 | T15 仅 `+10` | 11 例封面让位 + 3 例重开封面绿；生产吞吐缺 L3 |
| Y | T15 排队 `57`，T10→T15 零发起；`8377` 为 `idle`，三备用口 `pending` | 口窗层 57/57 绿；新增读模型红；零发起仍缺 event-loop 证据 |
| P 图片 | 三个窗口均无 P `image` 观测 | 新增 Ajax 观测红；不能判“P 图片没有请求” |
| Node/Python | Node 主线程 `94.5/99.1/95.1%`；Python 数 `13→47→39→49`，窗口内多次创建/退出 | 594 生命周期 6/6 绿；生产 PID/键分布缺 L3 |
| 本地 HTTP | health 冷样本最高约 `3057 ms`；waterfall 约 `2.2 s`；artist-panel `4.55–4.70 s`；notifications `1.84 s`；ports 最大 `3.25 s` | 无 event-loop/分段 SQL 证据；留 L3 |
| 下载 ID7 | 分辨率 `1551x1080` 反复拒绝、尝试数持续增长（约 `1916`） | 第三阶段 ID7 问题，本单不重复整改或造红 |

## 3. 新红一：关轮按 P 作品重复全量枚举任务

### 3.1 测试与夹具

文件：`tests/integration/crawl/phase6-upstream-round-close-scan.test.mjs`

夹具走真实：

- `createVersions(crawl.db)`；
- `createPublishing({ repository, gates, rounds })`；
- 真实 `publishing.afterTask(task)`；
- 24 个 P 作品，每个作品一条 P 版本行与一条 `page_facts_known` 事件；
- 1 个真实 done 任务；
- 只对 `repository.listAllTasks` / `listTaskEvents` 做计数包装，不修改产品实现。

断言：一次关轮 `listAllTasks()` 调用 `<= 2`，`listTaskEvents()` 调用 `<= works`。实际第 73 行红：

```text
AssertionError [ERR_ASSERTION]: round close enumerated all tasks 48 times for 24 works;
expected a shared/scoped read
```

### 3.2 稳定红率

| 运行 | 退出码 | 实际 |
|---|---:|---|
| 执行副本 run1 | 1 | `taskEnumerations=48` |
| 执行副本 run2 | 1 | `taskEnumerations=48` |
| 执行副本 run3 | 1 | `taskEnumerations=48` |
| 干净补丁副本合并 run | 1 | `48 times for 24 works` |
| 续接复核 | 1 | `48 times for 24 works` |

证据：`round-close-scan-run1..3.log`、`clean-patchcheck-red.log`、`resume-red-check.log`、`red-runs.csv`。

### 3.3 实际调用路径

1. `src/server/crawl/publishing.js:37-40`：`afterTask` 调 `publishArtist` 和 `settle`。
2. `src/server/crawl/publishing.js:27-33`：`settle` 对每个可发布轮执行 `gates.applySimilarity` 和 `rounds.closeIfIdle`。
3. `src/server/crawl/rounds.js:51-62`：`closeIfIdle` 在无可结算任务时执行 `settlement.settleRound`，再写 `counters.roundSnapshot`。
4. `src/server/crawl/counters.js:199-225`：`roundSnapshot` 先对整轮 `works` 调一次 `metricsFor`，再对每个画师切片调一次 `metricsFor`；24 个同画师 P 作品因此走两遍。
5. `src/server/crawl/counters.js:106-108`：每个 `work` 调 `settlement.workFacts`。
6. `src/server/crawl/settlement.js:23-33`：`latestPageFactEvent` 每次调用 `repository.listAllTasks()`，再对每个任务调用 `repository.listTaskEvents(task.id)`。
7. `src/server/crawl/settlement.js:109-124`：`workFacts` 对含 P 的作品调用 `latestPageFactEvent`。

因此关轮成本不是“作品数 + 任务数”，而是“作品数 × 2（整轮 + 画师切片）× 全部任务 + 每任务事件”。本用例只有 24 个 P 作品、1 个任务，已出现 48 次全任务枚举；真实规模 `345,423` 作品、`1,703` queued 时，该路径具备明显的主线程阻塞基础。

### 3.4 边界与判定

- 这是**上游成本机制红**，证明关轮存在可按作品数放大的全任务枚举；不能单独证明生产 46 h 零 done 的根因，也不能替代失败类型/外站/429/网络错误的 L3 分诊。
- 测试不设墙钟阈值；断言的是真实调用计数与顺序，不是“跑得慢”。
- 同轮 `retry-round-gate` 绿态证明 `failed_retryable` 保持轮次打开是规则内行为；因此不能把该红直接写成“关轮漏掉 done”。
- 生产 `done` 四轮均 `488` 与 `failed_retryable` 增长仍需 L3 按 `failure.type/source/reason/chainId` 与重试间隔取样后才能定因。

## 4. 新红二：P 封面 Ajax 与图片未分别观测

### 4.1 测试与夹具

文件：`tests/integration/platform/phase6-upstream-p-ajax-observation.test.mjs`

夹具走真实：

- `createCoverFetcher`（真实封面取图服务）；
- `createPortPool`（真实端口池授槽）；
- `createPortObserver`（真实 `port_observation` 记录）；
- `createPixivClient` 指向 `127.0.0.1` 本地 HTTP 服务器；
- 本地服务器对 `/ajax/illust/1/pages` 返回真实页 JSON，对图片返回 16×16 PNG；
- 唯一替身是本地回环 origin，不访问真实 Pixiv。

实际结果：

```text
server hits = { ajax: 1, image: 1 }
port_observation rows = [['image','cover','ok']]
expected rows = [['ajax','detail','ok'], ['image','cover','ok']]
```

### 4.2 稳定红率

| 运行 | 退出码 | 实际 |
|---|---:|---|
| 执行副本 run1 | 1 | 只有 `image/cover/ok` |
| 执行副本 run2 | 1 | 只有 `image/cover/ok` |
| 执行副本 run3 | 1 | 只有 `image/cover/ok` |
| 干净补丁副本合并 run | 1 | 缺少 `ajax/detail/ok` |
| 续接复核 | 1 | 缺少 `ajax/detail/ok` |

证据：`p-ajax-observation-run1..3.log`、`clean-patchcheck-red.log`、`resume-red-check.log`、`red-runs.csv`。

### 4.3 实际调用路径

1. `src/server/cover/fetcher.js:55-61`：`withPool` 以 `kind: metadata ? 'ajax' : 'image'`、`category: metadata ? 'detail' : 'cover'` 申请端口。
2. `src/server/cover/fetcher.js:236-248`：P 封面元数据经 `withPool(..., metadata=true)` 调 `resolveRemoteCoverUrl`；其中 `fetchIllustPages` 发出 Ajax。
3. `src/server/cover/fetcher.js:249-261`：图片传输经 `withPool(..., metadata=false)` 申请 `kind='image'` 的授权。
4. `src/server/platform/port-pool.js:201-208`：`makeGrant` 只在 `granted.kind === 'image'` 时挂 `recorder`；`kind='ajax'` 的授权 `recorder` 为 `undefined`。
5. `src/server/cover/fetcher.js:91-93`：图片调用把 `grant.recorder` 传给 `transferImage`，因此只有图片行进入观测。

结论：不是“P 图片请求没有发生”，也不是“图片观测坏了”；是 **Ajax 授权没有 recorder**，导致同一封面链的元数据请求不可见。已有 `221 P cover, prefetch and both original transfers record one observation per image` 绿态证明图片侧记录正常；本红补的是 Ajax 侧分类/观测缺口。

### 4.4 影响与边界

- 直接影响 `EA-220`（5 分钟成功/失败请求计数）、`EA-221`（请求类型/事件列表）与 `EA-92/93/1084` 的“Ajax 与图片分别核算”。
- 不能据此判断 P 图片抓取吞吐或连接复用；图片侧已有 221 绿态，Ajax 侧仍缺观测。
- 生产三个窗口无 P `image` 观测是另一个事实，不能用本红反推“没有请求”；L3 应同时读取 Ajax 与图片原始开始/结束行、`kind`、`category`、端口、账号与 URL 类型。

## 5. 新红三：Y 口 57 排队持授权仍报 idle

### 5.1 测试与夹具

文件：`tests/integration/platform/phase6-upstream-y-queued-status.test.mjs`

夹具走真实：

- `createSitePorts`（真实站点口队列/授槽）；
- `createPortObserver` / `portsView`（真实端口聚合读面）；
- `createPortPool`（真实端口池）；
- 单 Y 口 `8377`，Y 的 800 ms 口窗；
- 第一条 `ports.run('Y', ...)` 持有授权且不写观测行；随后 57 条真实排队；
- 5 分钟窗口由运行前一条结论行覆盖，窗口内 `ok=0`。

实际视图：

```text
queued = 57
window.covered = true
window.ok = 0
status = idle          // 测试要求 != idle
```

### 5.2 稳定红率

| 运行 | 退出码 | 实际 |
|---|---:|---|
| 执行副本 run1 | 1 | `queued=57, status='idle'` |
| 执行副本 run2 | 1 | `queued=57, status='idle'` |
| 执行副本 run3 | 1 | `queued=57, status='idle'` |
| 干净补丁副本合并 run | 1 | `idle` |
| 续接复核 | 1 | `idle` |

证据：`y-queued-status-run1..3.log`、`clean-patchcheck-red.log`、`resume-red-check.log`、`red-runs.csv`。

### 5.3 实际调用路径

1. `src/server/crawl/port-observer.js:324-326`：`portsView` 真实读取 `pool.queued` 或 `sitePorts.queued`，得到 `queued=57`。
2. `src/server/crawl/port-observer.js:327-349`：把 `queued`、`hasActiveWork`、`window` 等传入 `buildPortView`。
3. `src/server/crawl/port-observer-query.js:268-305`：`buildPortView` 返回 `queued`，但 `status` 只由 `deriveStatus` 计算；`inflight` 只有 `window.inFlight > 0` 才给值。
4. `src/server/crawl/port-observer-query.js:197-208`：`deriveStatus` 只消费 `rows/runStart/now/exitRegistered/routingConfirmed/cooldown/window`，不消费 `queued`、`hasActiveWork` 或端口池 held grant；`window.covered` 时直接返回 `idle`。

因此生产“57 排队 + idle”至少有一个确定的产品读模型原因：状态推导与“真实排队/持有授权”工作事实脱节。它不是口窗算法红，也不能单独证明 5 分钟零发起。

### 5.4 与 Y 上游其他证据的关系

- 前单 `phase6-live-y-backlog-control.test.mjs` 在真实 `site-ports` 下用 57 个 catalog 请求排空，实际起发 `10000, 10800, ... 54800 ms`，57/57 绿，证明口窗/`nextStart`/`signal` 重排本身能排空。
- 本增量 `phase6-upstream-parked-task-resume.test.mjs` 两例绿态证明：端口容量恢复后，drain 存活期间和旧 drain 结束后都能唤醒 parked task；状态机组 4/4 绿。
- 因此“57 排队零发起”剩余嫌疑集中在：请求是否真正到达 `site-ports.run`、`fetchRecords`/Y 取数是否卡在 admission/`waitingForPort`、Node event-loop 是否被同步工作长期占用、生产观测口径是否把不同事实混在一起。需要 L3 逐项取证，不能在隔离测试中伪造零发起。

## 6. 前单两个稳定红：保留、不重复

前单 `report-group-phase6-live-red-reproduction.md` 已交付：

1. **作品边界反复全扫排队任务**：48 个作品边界各扫 1,703 个 queued，`queuedScans=48`、`queuedRows=81,744`、`accountCalls=81,746`、`progressReads=83,447`；3/3 红。调用路径 `engine.js:189-223` → `scheduler.js:112-121` → `repository.js:168-177`。
2. **启动 presence 重复全量核查**：150 个虚拟文件产生 `listAllFiles=2`、`fileStats=450`；3/3 红。调用路径 `wiring/startup-jobs.js:57-68` → `library/routes.js:36-56` → `library/presence.js:20-43`。

本增量补丁不包含这两个测试文件，避免重复编写；它们仍在 `phase6-live-red-reproduction-tests.patch` 中，按“基础补丁 → 前单红态补丁 → 本增量补丁”顺序应用。前单两个红与本次三个红共同构成第6阶段当前的 5 个隔离红。

## 7. 本轮绿态与它们证明/不证明什么

### 7.1 干净补丁副本 50/50

| 组 | 数量 | 日志 | 覆盖 |
|---|---:|---|---|
| 状态机（parked/retry/round gate） | 4 | `clean-patchcheck-state-machine-green.log` | 同轮/新 drain 恢复；失败每次后续 wake 重试；`failed_retryable` 保持轮开 |
| 端口/同源（221、06-03、Y 57） | 3 | `clean-patchcheck-port-green.log` | 图片一次一观测；本机同源地址；Y 57 口窗排空 |
| 检查期下载 | 6 | `checking-period-targeted.log` | 检查期立即受理、通过后执行、失败保留等待；服务 3 + 桌面子进程 3 |
| 640 快启动 | 8 | `startup-fast-targeted.log` | 重启复用资产、缺失重建、后台让位、检查期路由、失败下线、历史重启不打断、启动注册分批 |
| 747 封面让位/重试 | 11 | `cover-yield-green.log` | 勾选优先、缓存解码、超时、单封面失败、404/410/403/503、Y 阻塞下 D 可跑、非 P 不限制两路 |
| 746/629/632/614 重扫/封面 | 15 | `rescan-startup-cover-green.log` | 可见/即将可见/后台封面、冷却、端口池、重扫队列、增量 drain |
| 750 重开封面 | 3 | `cover-reopen-green.log` | 重开画师恢复全画师封面、多页滚动、快速切画师竞态 |

合计 50 tests / 50 pass / 0 fail，见各日志 `exit=0`。

### 7.2 执行副本额外 26/26

| 组 | 数量 | 日志 | 覆盖 |
|---|---:|---|---|
| 本机边界/来源优先级 | 8 | `local-and-priority-green.log` | 仅回环监听、来源序列 Y>P>D、名称 Y>D>P、新源尾插、不可逆序、K 不冒充可用 |
| 调度相邻 | 12 | `adjacent-scheduling-green.log` | 626/631 重扫唤醒、239 共口复用、821 R34/G/D 间隔、共口不互阻、独立冷却、详情优先 |
| Python 生命周期 | 6 | `python-lifecycle-green.log` | 594 连接复用、Cookie 隔离、超时换连接、代理变化回收、活跃 worker 不驱逐 warm route、R34 尝试结算 |

`clean-patchcheck-port-green.log` 3 例与 `clean-patchcheck-state-machine-green.log` 4 例已包含在 50/50 内；`port-and-image-green.log`、`upstream-state-machine-green.log` 是执行副本的同组复跑，不重复计入 26。

### 7.3 绿态的边界

- 状态机 4/4 绿只证明当前“失败重试/轮次打开/端口 parked 恢复”符合现有规则；规则未规定固定退避间隔、最大重试次数或永久失败分类，不能据此造红或宣称 46 h 零 done 已通过。
- 检查期 6/6 绿包含服务契约与桌面子进程，不等于真实快捷方式 T0/T5/T10/T15 首屏通过。
- 640 快启动 8/8 绿是隔离测试；真实启动 presence 重复红仍在，不能互相抵消。
- 746/747/750/629/632/614 绿证明封面与重扫的隔离行为；生产 `binding_candidate.pending=74`、`rescan done=1`、`cover +10` 仍未解释。
- Python 6/6 绿证明复用/淘汰实现；生产 Python 数 `13→47→39→49` 的 PID/键分布仍未取证。
- 本机同源地址绿只覆盖 `fetchCoverBlob`/`hdUrlOf` 地址构造与 `fetch` 目标；不是完整浏览器、真实图库或动态加载验收。

## 8. 2308 条有效义务与 86 条 P6 覆盖

### 8.1 全量归属

生成器：`artifacts/B03/circle-y123-20261218/phase6-upstream-coverage-red/build-coverage.ps1`；输出 `phase6-upstream-coverage-red/effective-scope-2308.csv`、`coverage.csv`、`source-coverage-phase6.csv`；输入 `artifacts/acceptance/effective-acceptance.csv`（2,308 行）与 `artifacts/acceptance/source-coverage.csv`（1,182 行）。

| 归属 | 数量 | 含义 |
|---|---:|---|
| `phase6_direct` | 6 | `LAT-ADJ-16`、`LAT-M06-01..04`、`LAT-GATE` |
| `phase6_global_constraint` | 2 | `LAT-PRIORITY`、`LAT-NO-KONA` |
| `phase6_explicit_support` | 78 | 端口/调度/状态机/封面/绑定/进程/首屏等 P6 明确支撑 |
| `prior_stage_dependency` | 39 | 前阶段未验收/待依赖；只有被 P6 真实证据消费时才作临界依赖，不冒充 P6 直接项 |
| `cross_stage_not_current_direct` | 36 | 其他维护阶段持有；本轮只核与 P6 实测/矩阵交集 |
| `not_applicable_phase6` | 2,147 | 未列入 P6 直接/支撑/依赖；历史 B 批号不等于 P6 |
| 合计 | 2,308 | 无缺号、无重号、无额外 ID |

核对：`coverage-verification.log` 显示 `matrix_rows=2308 / scope_rows=2308 / scope_unique=2308 / scope_missing=0 / scope_extra=0 / scope_duplicates=0 / PASS=True`。

### 8.2 86 条 P6 覆盖状态

| 状态 | 数量 | 说明 |
|---|---:|---|
| `GREEN_ISOLATED` | 17 | 本轮隔离定向绿，不代替 L3 |
| `GREEN_SCOPE_ONLY_MATRIX_OPEN` | 4 | 范围/约束已核，矩阵仍开 |
| `PARTIAL_GREEN` | 5 | 局部绿，仍缺其他面 |
| `PARTIAL_GREEN_MATRIX_OPEN` | 1 | 本机边界局部绿，矩阵仍开 |
| `PARTIAL_GREEN_MISSING_L3` | 1 | 06-03 地址面绿，缺 L3 |
| `RED_PARTIAL` | 6 | 两个前单红 + 三个新红的部分覆盖 |
| `HISTORICAL_ONLY` | 26 | 只有历史证据，本轮未重跑，不得计 PASS |
| `MISSING_L3` | 24 | 需要真实桌面/浏览器/生产只读证据 |
| `UNIMPLEMENTED_MATRIX_OPEN` | 2 | 矩阵明确“未实现”，本轮无权关闭 |
| 合计 | 86 | 6 直接 + 2 全局 + 78 支撑 |

`RED_PARTIAL` 六条：两条直接（`EA-LAT-M06-01` 启动 presence 红、`EA-LAT-M06-02` 三新红 + 多组绿）+ 四条支撑（`EA-215/219` Y 读模型、`EA-220/221` P Ajax 观测）；底层为前单 2 红 + 本次 3 新红。

`MISSING_L3` 二十四条：`EA-LAT-M06-04`、`EA-LAT-GATE`、`EA-637/638`（部分发布/旧轮残留）、`EA-962/1092/1100/1108`（仪表盘/任务状态/刷新）、`EA-212/213/214/216/218/222/224/226/227/228/229/230/234/235/236/237`（S04 逐口/429/节点/过期/恢复）。这些不是“未实现”同义词，而是当前缺真实 L3 证据或产品整改授权。

`HISTORICAL_ONLY` 二十六条含：`EA-109/934`（进程）、`EA-558/1045/1046/1103/120`（绑定/人工待办）、`EA-623/624/628/633/634/636/639`（抓取状态机）、`EA-683/686/742`（封面）、`EA-784/785`（导入恢复）、`EA-823/824`（首屏）、`EA-94/95/96/97/98`（端口历史）等。每条在 `coverage.csv` 有现有证据与下一阶段复验方式。

`UNIMPLEMENTED_MATRIX_OPEN`：`EA-1084`（P 图片共享 3 槽/8 口/Ajax 与图片分算）、`EA-1094`（网络健康监测/线路验证/切换整合）。矩阵明确记未实现，不能用本轮局部绿关闭。

### 8.3 来源覆盖

`source-coverage-phase6.csv`：1,182 行，其中 `phase6_related=yes` 94 行；94 行链接到 86 个唯一覆盖 ID，`unlinked=0`、`linked-not-in-coverage=0`。来源类别 1,120 原始 + 19 历史后发 + 43 最新裁决；处置 1,149 映射 + 6 全部覆盖 + 15 重复 + 12 非验收元数据。3 条“重复”来源（1081/1083/1085）分别指向 `EA-90/EA-92/EA-97`，不产生新义务；其中 `linked_phase6_ids` 出现同一 ID 两次是重复处置行的显示结果，不是新增条款。

校验：`effective-acceptance-verify.log` 的 E0–E8 全 PASS、exit 0；有效条款 2,308、来源 1,182 行、原始 1,120/1,120、历史 19/19、最新裁决 43 行。

### 8.4 06-01..06-04 映射

| 维护项 | 本轮实际证据 | 当前判定 |
|---|---|---|
| 06-01 真实桌面首屏/检查期下载 | 启动 presence 重复 3/3 红；640 快启动 8/8、检查期 6/6、LAT-ADJ-16 6/6 绿 | `RED_PARTIAL`；真实快捷方式/滚动/封面/四轮仍缺 |
| 06-02 站点口/调度/P Ajax/资源优先 | 三新红（关轮扫描、P Ajax、Y idle）；12 调度 + 3 端口/同源 + 15 重扫/封面绿；Y 57 口窗 57/57 绿 | `RED_PARTIAL`；读模型与 Ajax 观测确定红，零发起/利用率仍缺 L3 |
| 06-03 本机监听/同源 | 本机边界/优先级 8/8；同源地址 1/1；回环监听绿 | `PARTIAL_GREEN_MISSING_L3`；完整浏览器/动态图未验 |
| 06-04 构建/全量/桌面/发布 | 未运行全量、生产构建、Playwright、真实桌面 | `MISSING_L3`；`LAT-GATE` 同样未执行 |

## 9. 上游未闭合项与 L3 测量方案

### 9.1 Y 排队 57 零发起

已实跑适用路径：

- `site-ports` 57/57 口窗排空绿；
- parked task 同轮/新 drain 恢复两例绿，状态机组 4/4 绿；
- 读模型 57 排队持授权仍 idle 红 5/5。

仍缺的生产观测：请求是否真正到达 `site-ports.run`、grant 持有时间、`nextStart`/`signal` 定时器实际触发时间、event-loop 阻塞、`waitingForPort`/admission 卡点、观测行与实际起发是否同一口径。

L3 方案（只读，不访问外站）：

1. 每个 Y 口记录请求 id、来源、category、`run` 进入时间、grant 获得时间、实际 `fetch` 开始/结束时间、`nextStart`、定时器计划/实际触发差。
2. 同时记录 `queued`、held grant、`inflight`、`pending` 集合与 `port_observation` 行；用同一请求 id 关联。
3. 采样 `perf_hooks.monitorEventLoopDelay`（p50/p99/max）与 Node 主线程 CPU；在 5 分钟窗口内比较预期起发数（约 375 次/800 ms 口窗）与实际起发数。
4. 若请求未到达 `site-ports.run`，继续追 `fetchRecords`/admission/`waitingForPort`；若到达但定时器未触发，追 event-loop；若两者都正常，再核观测口径。

### 9.2 crawl 46 h 零 done 与失败重试增长

已实跑适用路径：

- 状态机组 4/4 绿（`retry-machine` 1、`retry-round-gate` 1、parked 2）：永久失败每次后续 wake 再试一次、`fail_count` 持续增长；`failed_retryable` 保持轮次打开、健康 peer 可 done；
- `round-close-scan` 5/5 红：关轮全任务枚举 24 作品 48 次；
- 前单边界 3/3 红：作品边界全队列扫描。

仍缺：真实失败类型/来源/端点分布、429/4xx/网络错误占比、连续失败次数与相邻重试间隔、per-task `chainId`、done 吞吐、关轮耗时与 event-loop 延迟。

L3 方案：

1. 按 `crawl_task.id` 采样状态迁移（queued/running/yielding/failed_retryable/done）、`fail_count`、`failure` 事件 `detail.reason/type/source/chainId`、相邻重试时间差。
2. 按来源/端点/账号分组统计失败类型；区分外站 429/4xx/5xx、网络错误、身份/权限、解析/写盘。
3. 记录关轮 `roundSnapshot` 耗时、`listAllTasks`/`listTaskEvents` 调用次数、`metricsFor` 整轮/切片次数、event-loop 延迟；验证本红是否是主线程阻塞的实际贡献。
4. 在获得用户明确业务裁决前，不新增“固定退避/最大重试”规则；当前没有该类义务，不能为制造红态而写。

### 9.3 P Ajax/图片与观测

已实跑：真实封面链 `ajax=1,image=1`，观测仅 image；5/5 红。

仍缺：生产窗口的 Ajax/image 原始行、端口/账号/URL 类型、5 分钟窗口成功/失败分类；P 图片吞吐与连接复用。

L3 方案：在同一请求链记录 `kind=ajax|image`、`category=detail|cover`、port、accountUid、URL host/path、开始/结束、outcome；把 `port_observation` 与真实 HTTP 事件按请求 id 对齐。若观测面本身不记录 Ajax，应先修 recorder，再谈“无请求”。

### 9.4 待绑定/重扫/封面进度

已实跑：15/15 重扫/封面、11/11 封面让位、3/3 重开封面、8/8 本机/优先级绿；生产 `binding_candidate.pending=74` 四轮不动、`rescan done=1`、cover T15 `+10` 未解释。

L3 方案：

1. 每 5 分钟记录 `binding_candidate` 各状态数量与状态迁移原因（待确认/人工拒绝/过期/已绑定）。
2. 记录 `rescan_queue` running/queued/done 与每次 claim/settle 的 artist、task、耗时、失败原因；区分“排队但未 claim”与“claim 后慢”。
3. 记录 `cover` 新增数、队列、端口、失败/重试、优先级（visible/imminent/rest）与实际图像写入；核对“+10”是端口/网络/调度/写盘哪一层。
4. 对勾选画师在建表、抓取、重扫、封面四条链分别打点，验证优先推进；不以总数掩盖单链停滞。

### 9.5 Python 生命周期

已实跑：594 6/6 绿（复用、Cookie 隔离、超时换连接、代理变化回收、活跃 worker 不驱逐 warm route、R34 尝试结算）；生产 Python 数 `13→47→39→49`。

L3 方案：记录 PID、worker key（platform/transport/proxy/headers/auth/origin）、创建/复用/归还/淘汰/超时/失败时间、空闲数、24 上限、60 s 空闲淘汰、420 s 目录期限；核对同一 key 是否在 60 s 内反复重建，区分“多账号/多代理正常多 worker”与“同键抖动”。

### 9.6 HTTP/event-loop

已取得：health 冷样本最高 `3057 ms`、waterfall `2.2 s`、artist-panel `4.55–4.70 s`、notifications `1.84 s`、ports `3.25 s`；无分段证据。

L3 方案：记录路由级总耗时、SQL 执行耗时、JSON 序列化/响应写入耗时、event-loop delay、Node 主线程/Python 子进程 CPU；在 T0/T5/T10/T15 同一时刻采样，区分“DB 慢/序列化慢/event-loop 阻塞/网络等待”。

## 10. 五项最高要求核对

1. **功能完整**：本轮新增 3 个稳定红、4 个状态机绿、50 个干净副本绿、26 个额外绿；每个红有实际命令、退出码、计数/状态和调用路径。  
   但 24 条 MISSING_L3、26 条 HISTORICAL_ONLY、6 条 RED_PARTIAL、5 条 PARTIAL_GREEN、2 条矩阵未实现仍未闭合；第6阶段和 L3 均不通过。不得用本轮局部红/绿销账。
2. **模块化**：本增量只新增测试，无产品 `extends`、无模块级可变状态、无新公开产品面；测试使用 `createCoverFetcher`、`createPortPool`、`createPortObserver`、`createSitePorts`、`createPublishing`、`createSettlement` 等导出/组合根入口，不深引用对方内部字段；计数器均为用例局部状态。6 个文件最大 4,027 B，均 `< 20 KB`。直接消费方核对：`createPublishing` 装配于 `src/server/crawl/engine.js:47`；`createSettlement` 装配于 `crawl/rounds.js:17`、`wiring/log-domain.js:14`、`crawl/task-routes.js:92`、`crawl/results-routes.js:34`；`buildPortView` 只由 `crawl/port-observer.js:327` 消费；`createCoverFetcher` 装配于 `cover/generator.js:56`；`createSitePorts` 装配于 `wiring/site-network.js:32`。本报告不把机检/快照当作五项 PASS。
3. **禁止补丁套补丁**：本增量只新增测试，不改产品、不加兼容层/旁路/后置迁移，不建立第二权威规则；三个红分别只指向关轮枚举、Ajax recorder、状态推导三个单一规则点，未用覆写修补基线。
4. **禁止给不存在的东西加判定**：所有红都命中可达生产入口；`round-close` 走真实 `publishing.afterTask`，`p-ajax` 走真实 `fetchCover` + 本地回环，`y-queued` 走真实 `site-ports` + `portsView`。没有为“以后可能”加回退，没有不可达分支；没有为未规定的退避/上限造测试。
5. **必须留下良好修改空间**：本增量 6 个文件、464 行，按问题逐一分离；未来修 `port-pool.js:208`、`port-observer-query.js:197-208`、`counters/settlement` 可各自独立，不需要同时改多处；测试不复制实现，断言直接绑定业务事实。

## 11. 最终判定与未决

**本单完成：新增 3 个稳定上游红（关轮全任务枚举、P Ajax 观测缺失、Y 排队持授权仍 idle），新增 4 个状态机绿，复用前单 2 个红，完成 2308 条全量归属与 86 条 P6 覆盖登记；未访问生产库/外站，未改共享产品/测试。**

**本单不代表：第6阶段通过、L3 通过、真实首屏通过、抓取零 done 已解释、Y 零发起已定因、P 图片吞吐通过、Python 性能通过、S04 仪表盘通过或可发布。**

未决业务/工程事项：

- 永久失败是否应有退避或最大重试次数：现行规则未规定，需用户裁决；本单不造红。
- 关轮全枚举的成本是否需产品整改、整改范围与验收阈值：需 L3 实测和授权。
- Y 零发起是 event-loop、admission/取数、观测口径还是网络：需 L3 逐项取证。
- 46 h 零 done 的失败类型/来源/端点分布：需 L3 只读取证，不能凭合成红定因。
- P Ajax 观测缺口的产品修正：需授权；修正前 S04 的请求类型/计数不完整。
- 待绑定 74、重扫 done 1、封面 +10、Python 键分布、本地 HTTP 慢：均需 L3。
- ID7 分辨率 `1551x1080` 属第三阶段问题，本单未重复整改或造红。

下一阶段入口：第6阶段启用时按“基础补丁 → 前单红态补丁 → 本增量补丁”启用测试，先核对基线冲突与文件 SHA；L2 只跑受影响 spec，L3 再跑完整 Node/浏览器/构建/真实桌面 T0–T15。所有未通过项按台账分开登记，不提前销账。
