# B03 · 第6阶段｜补充基准与网络调度测试归档

**任务**：在独立临时工程副本中复用已归档第6阶段补丁与报告，补齐已裁定缺测，执行定向红绿，交付仅含测试/夹具的统一 diff、报告及证据。**本单不修改共享产品/测试/工具/配置/dist/矩阵/运行库，不启动生产服务，不访问真实外站或生产数据，不提交/推送，不派子代理。**

**结论**：补充补丁 7 文件、26 042 B，`git apply --check --whitespace=error-all` 在干净基线与当前共享工作树均为 0；12 个定向文件共 **29 例全部通过（29 pass / 0 fail / 0 skipped / 0 todo）**。真实生产首屏/T0、主线程 95%–99%、抓取零完成、Y 排队零发起、P 图片独立观测、真实外站网络错误/重试及全仓门禁仍为 GAP，不能据此宣称真实性能或网络通过。

## 1. 范围、基线与隔离

- 共享仓库：`D:\program files\tools\codeg-YDP`，共享 HEAD `d3ab260e4c280d7ecee1f7d53bf66c84c2ed1992`（`chore: align maintenance workflow and acceptance validation tools`）。共享工作树仍有多项并行未提交改动；本单只新增 `artifacts/B03/circle-y123-20261218/phase6-supplemental-baseline-tests.patch` 与 `phase6-supplemental-baseline/`，未触碰共享产品、测试、工具、配置、`dist`、矩阵或运行库。
- 隔离副本：`D:\tmp\codeg-r275-phase6-supplemental`，临时 git 基线 `2d4370e2e5655b51630f535dd990c8209cab083b`（`baseline: current working tree for phase6 supplemental`）。副本自带 `node_modules`，测试使用临时数据目录、临时库与 `R275_PORT=0` 空闲端口；不复制生产数据、Cookie/key、真实图片，不访问真实生产或外站。
- 关键产品源文件在隔离副本与共享工作树的 SHA256 逐项一致（`phase6-supplemental-baseline/source-hashes.txt`）：`main.js`、`wiring/startup-jobs.js`、`download/runner.js`、`download/deferred-request.js`、`download/service.js`、`platform/site-ports.js`、`platform/request-interval.js`、`cover/generator.js`、`preview/cache.js`。
- 补丁未应用到共享工作树；仅在干净 worktree `D:\tmp\codeg-r275-phase6-patchcheck` 做 `--check` 与实际应用/哈希比对。`git diff --cached` 为空，未暂存任何内容。

## 2. 补丁清单与元数据

补丁：`artifacts/B03/circle-y123-20261218/phase6-supplemental-baseline-tests.patch`

- 大小：**26 042 B**
- SHA256：`469F15524A1E2CA1B3CB2BE4A88545C6E46EFD4B077158383FADC87A9F5F8FA2`
- 文件数：7（5 新增 + 2 修改），全部为 `tests/` 路径，无产品代码。
- 原补丁：`phase6-performance-baseline-tests.patch`，18 188 B，SHA256 `561CFEF246A9204FDD7BCBBDB34C6EF5698B0A193DEE2C0849D5F0761C6EDA85`。

| 文件 | 类型 | 字节 | 说明 |
|---|---|---:|---|
| `tests/integration/library/640-scale-fixture.mjs` | 修改 | 3 606 | 保留原补丁的 `account`（`binding_origin='auto'`、`binding_evidence` catalog_tag）与 `work_meta`（`types` 标记 Reader 为 artist），使 640 桌面下载分支可达。 |
| `tests/integration/library/640-fast-start.test.mjs` | 修改 | 13 943 | 删除测试内重复 Y 账号插入（夹具已提供）；`knownOwner` 分支由 `INSERT work_meta` 改为 `UPDATE work_meta`，避免与夹具 UNIQUE 冲突。实质断言不变。 |
| `tests/integration/platform/phase6-performance-baseline.test.mjs` | 新增 | 5 043 | R34 全站 1000 ms 共享起始时钟；G 每口独立 300 ms 口窗；G/R34 共口不互阻、各自维持间隔与吞吐。 |
| `tests/integration/download/phase6-checking-period-pending.test.mjs` | 新增 | 4 231 | 裁决 16 服务层契约：立即受理为待处理、不建单不冒充完成；条件满足转 `pending` 下载任务；来源仍不可达时保留等待。 |
| `tests/integration/library/phase6-checking-period-execution.test.mjs` | 新增 | 5 328 | 裁决 16 真实桌面子进程：检查期立即受理并显示 `waiting`；检查通过前不写盘；检查失败明确提示且不得完成。 |
| `tests/integration/platform/phase6-supplemental-scheduling.test.mjs` | 新增 | 4 457 | 同口 G/R34 独立冷却；Y 异口不阻塞；详情/预取高于勾选封面，勾选画师封面先于未勾选封面。 |
| `tests/integration/platform/phase6-cache-network.test.mjs` | 新增 | 2 100 | 127.0.0.1 回环服务计数真实发起：同键第二次命中不产生请求；不同作用域不复用他人缓存。 |

所有测试/夹具单文件均小于 20 000 B；最大为 `640-fast-start.test.mjs` 13 943 B。`phase6-supplemental-baseline/patch-metadata.json` 记录补丁、原补丁及 7 个文件的字节数和 SHA256。

## 3. 应用与一致性核验

1. 干净基线 worktree（`git worktree add --detach D:\tmp\codeg-r275-phase6-patchcheck 2d4370e`）：
   - `git apply --check --whitespace=error-all <补充补丁>` → **0**
   - `git apply --whitespace=error-all <补充补丁>` → **0**
   - 应用后 7/7 文件与隔离副本 SHA256 全部 **MATCH**，`MISMATCH_COUNT=0`。
2. 当前共享工作树：`git apply --check --whitespace=error-all <补充补丁>` → **0**（只检查，未应用）。
3. 补丁只含 `diff --git a/tests/... b/tests/...`，无 `src/`、`dist/`、`config` 或运行库路径。
4. 证据：`phase6-supplemental-baseline/patch-apply-check.txt`、`patch-metadata.json`、`baseline.txt`、`source-hashes.txt`。

## 4. 定向红绿证据

### 4.1 汇总

实际命令均以 `node --test --test-concurrency=1 <file>` 串行执行，原始 stdout/stderr 与退出码保存在 `phase6-supplemental-baseline/*.log`，结构化计数见 `summary.csv`。

| 文件 | tests | pass | fail | skipped | todo | 退出码 |
|---|---:|---:|---:|---:|---:|---:|
| `phase6-performance-baseline.test.mjs` | 3 | 3 | 0 | 0 | 0 | 0 |
| `phase6-checking-period-pending.test.mjs` | 3 | 3 | 0 | 0 | 0 | 0 |
| `phase6-checking-period-execution.test.mjs` | 3 | 3 | 0 | 0 | 0 | 0 |
| `640-fast-start.test.mjs` | 8 | 8 | 0 | 0 | 0 | 0 |
| `239-site-isolation.test.mjs` | 2 | 2 | 0 | 0 | 0 | 0 |
| `phase6-supplemental-scheduling.test.mjs` | 2 | 2 | 0 | 0 | 0 | 0 |
| `phase6-cache-network.test.mjs` | 1 | 1 | 0 | 0 | 0 | 0 |
| `821-worker-rate.test.mjs` | 3 | 3 | 0 | 0 | 0 | 0 |
| `747-selected-covers.test.mjs` | 1 | 1 | 0 | 0 | 0 | 0 |
| `683-selected-admission.test.mjs` | 1 | 1 | 0 | 0 | 0 | 0 |
| `626-rescan-wake.test.mjs` | 1 | 1 | 0 | 0 | 0 | 0 |
| `631-selected-rescan.test.mjs` | 1 | 1 | 0 | 0 | 0 | 0 |
| **合计** | **29** | **29** | **0** | **0** | **0** | **0** |

### 4.2 640 快启动（8/8）

`640-fast-start.test.mjs` 实际通过：

- `640 restarting reads only requested cover metadata and purges untouched variants`
- `640 desktop reuses current assets and rebuilds missing or stale output`
- `640 background membership yields and a new view cancels unchecked pages`
- `640 desktop serves writes, events and paged covers while quick_check is pending`（13 465 ms）
- `640 归属已知时也必须等 quick_check 放行才写原图`（5 650 ms）
- `640 failed desktop quick_check takes business routes offline on the same port`（3 637 ms）
- `640 history restart does not interrupt or replace live requests`
- `640 startup registration yields between batches and publishes once after all artists`

原报告记录 640 在旧夹具下 `source_deferred` 红、补夹具后 7/7 绿；当前基线该文件为 **8 例**（旧报告汇总为 7 例，差异来自基线测试集，不是本单新增用例），补充夹具后 **8/8 绿**。测试内原重复账号已删除，避免 `retainedAccount` 因两个 Y 账号进入等待分支；未弱化任何下载/写盘/检查失败断言。

### 4.3 239 同口异站（2/2）

`239-site-isolation.test.mjs` 通过：

- `239 同站独占出口，Twitter 与 P 可双向复用同一 IP`
- `821 共享 7897 的 R34 与 G 分别计槽和冷却`

该文件在当前共享树已含原补丁的 `tick(299)` + `tick(1)` 纠偏，故补充补丁不重复包含 239 改动；补充补丁对共享工作树 `git apply --check` 为 0。

### 4.4 调度/限流基准（3/3）

`phase6-performance-baseline.test.mjs` 通过：

- `phase6 R34 全站共享起始时钟，空闲第二口不得绕过 1000 ms`
- `phase6 G 每口独立 300 ms 口窗，两 G 口同批同时起发`
- `phase6 G 与 R34 共口不互阻，各自维持自身间隔与吞吐`

产品位置：`src/server/platform/request-interval.js:7`（G 300 ms、R34 1000 ms、Y 800 ms）；`src/server/platform/site-ports.js:30-32`（每站每口 route state）、`:85-101`（`rule34Start` 全站时钟与 `nextStart` 每口时钟）、`:214-224`（429 的 `Retry-After` 冷却唯一写入）。

### 4.5 检查期待处理契约（3/3）

`phase6-checking-period-pending.test.mjs` 通过：

- 检查期点击立即受理为 `{accepted:true, created:false, reason:'source_deferred'}`；不提前建任务行；panel `waiting`；历史为空；已挂自动重试。
- 检查通过且归属确定后：等待项转下载任务 `pending`，`listDeferred()` 清空，panel `pending`。
- 来源仍不可达：等待项保留，仍 `waiting`，不写成完成、不新建任务，并重新挂起重试。

### 4.6 检查期真实桌面行为（3/3）

`phase6-checking-period-execution.test.mjs` 通过：

- `phase6 checking period accepts click and shows waiting before verification`
- `phase6 checking period does not execute download before verification`
- `phase6 failed check reports failure and never completes the held click`

原报告的两条红态（检查期 panel 实际 `running` 期望 `pending`；检查通过前文件已写盘）在当前基线不再复现：当前产品在 `quick_check` 未放行时返回 `source_deferred` 并显示 `waiting`，检查通过前不写盘；检查失败时健康状态 `db_corrupt`、下载面板 404、未完成。该行为由以下链路保证：

- `src/server/main.js:242-243` `awaitingCheck` 进入 `backgroundPaused`；`:452` 在 `await verified` 后释放；`:462` 才启动 `startStartupJobs`。
- `src/server/wiring/startup-jobs.js:72` 在启动作业阶段调用 `download.start()`。
- `src/server/download/runner.js:32-33` `pump()` 受 `isImportPending()` 门控。
- `src/server/download/deferred-request.js:13-61` `arm/hold/resume` 在检查期保留等待项，门控解除后再试。
- `src/server/download/service.js:246-315` `holdClick/runAdmission/requestCard/retryDeferred` 维护显式点击与后台重试的意图序号。

旧执行用例原先断言 `created:true` 且 panel `pending`，属于旧实现（检查期提前建单并执行）的观察；当前服务契约是 `created:false/source_deferred/waiting`。本单按已裁定契约把这两条实现特定断言改为 `created:false`、`reason:'source_deferred'`、`status:'waiting'`，同时保留“检查通过前不得写盘”“检查失败不得完成”的实质负例；未修改产品来迁就测试。

### 4.7 补充竞争与缓存（2/2 + 1/1）

`phase6-supplemental-scheduling.test.mjs`：

- 同口 G/R34 独立冷却，Y 异口不阻塞：G 与 R34 均复用 7897，Y 使用 8377；三者首发起均成功；G 的 429 冷却期间同站 G 不再发起；`tick(1999)` 仍不发、`tick(1)` 到 12000 ms 才发；R34/Y 不受 G 冷却阻塞。
- 详情/预取高于勾选封面：实际起发顺序为 `detail`、`prefetch`、`cover-meta-id:1`、`cover-meta-id:2`；每个勾选画师封面元数据仅发起一次，未勾选封面不插队。

`phase6-cache-network.test.mjs`：

- 启动 `127.0.0.1:0` 本地 HTTP 服务并记录实际请求；`createPreviewCache` 第一次 `get` 发起 1 次，第二次同键 `get` 命中缓存，`requests.length === 1`；换作用域后 `requests.length === 2`，证明不同账号/作用域不复用缓存。
- 该用例只走本机回环，不访问外站；缓存实现位置 `src/server/preview/cache.js:46-116`（LRU/inflight/成功写缓存）与 `:120-125`（`get/prefetch`）。

### 4.8 相邻回归（8/8）

- `821-worker-rate.test.mjs` 3/3：D/G/R34 实际相邻起发间隔。
- `747-selected-covers.test.mjs` 1/1：勾选画师封面优先。
- `683-selected-admission.test.mjs` 1/1：勾选准入。
- `626-rescan-wake.test.mjs` 1/1：重扫唤醒。
- `631-selected-rescan.test.mjs` 1/1：勾选重扫。

这些文件是相邻覆盖，不替代第6阶段真实生产吞吐/主线程/首屏采样。

## 5. 原规则/seq 覆盖映射

| 维护项/原规则 | 本单可运行证据 | 结论 |
|---|---|---|
| 06-01：GM-148（seq661）、GM-214（seq823）、G-CAND-96；真实桌面双击几秒可读、检查期立即接受/展示等待、成功后才下载、失败提示 | `640-fast-start` 8/8；`phase6-checking-period-pending` 3/3；`phase6-checking-period-execution` 3/3 | 隔离桌面/服务契约绿；真实生产首屏、双击到 HTTP 200 的准确耗时、T+0/5/10/15 仍为 GAP，不能判实机通过。 |
| 06-02：GM-188/189/196（seq818/819/821）、G-CAND-98/99/100/251；同站口隔离、不同站点共口各自限流、G 300 ms/R34 全站、P Ajax 与图片分别核算、封面/详情/勾选优先 | `239-site-isolation` 2/2；`phase6-performance-baseline` 3/3；`821-worker-rate` 3/3；`phase6-supplemental-scheduling` 2/2；`747`/`683`/`626`/`631` 各 1/1 | 隔离调度与共口竞争绿；真实多口吞吐、429/网络错误、P 图片独立观测、Y 排队零发起仍为 GAP。 |
| 06-03：G-CAND-49（seq44）本机边界/动态地址 | 本单未新增专用用例 | 未宣称通过；保留既有阶段核查，避免用 640 桌面或 239 端口用例冒充本机地址义务。 |
| 缓存命中不计网络发起 | `phase6-cache-network` 1/1（本机回环实际计数） | 同键 1 次、异作用域 2 次；真实外站请求/重试仍未验证。 |
| 详情/预取与勾选封面竞争 | `phase6-supplemental-scheduling` 2/2 | 详情/预取先于勾选封面；勾选封面先于未勾选；未宣称真实详情图加载速度。 |
| 重扫/建表/勾选优先 | `626`、`631`、`683`、`747`、`821` | 定向绿；真实生产队列吞吐/主线程占用留实机。 |

## 6. 与原补丁差异

| 项目 | 原补丁 | 补充补丁 |
|---|---|---|
| 文件数/大小 | 5 文件 / 18 188 B | 7 文件 / 26 042 B |
| 239 纠偏 | `tick(299)` + `tick(1)` | 当前共享树已含该改动，补充补丁不重复包含；共享 `git apply --check` 为 0 |
| 640 夹具 | `account` + `work_meta` | 保留 |
| 640 快启动 | 原报告称“已恢复原样” | 修改：删除重复账号插入；`knownOwner` 改 `UPDATE work_meta`，消除 UNIQUE 冲突；实质断言不变 |
| 性能/待处理/执行 | 3 个新增测试 | 保留并纳入补充补丁 |
| 补充调度 | 无 | 新增 `phase6-supplemental-scheduling.test.mjs` |
| 缓存真实发起 | 无 | 新增 `phase6-cache-network.test.mjs` |

补充补丁相对**当前共享工作树**是自包含的第6阶段测试补丁；不要在其上再叠加原补丁（原补丁的新增文件会冲突）。原补丁仅作为历史材料保留。

## 7. 未验证 GAP（不得当 PASS）

1. **真实生产首屏/T0**：未通过真实桌面快捷方式启动，未测双击到 HTTP 200、首卡/首封面可读的准确耗时；原报告 T0 迟到（约 53–55 s）仍属历史事实，本单未复测。
2. **T+0/5/10/15 四轮快照**：未采样；`/api/health`、`artist_profile_sync`、`binding_candidate`、`crawl_task`、`download_task`、`rescan_queue`、`.data/cover` 的生产增量均未在本单取得。
3. **主线程 95%–99%**：未做生产 CPU 采样；隔离 Node 测试不能代表主线程占用。
4. **抓取零完成、Y 排队零发起**：未做真实站点排队/发起窗口观测；不能因 239/性能用例绿而判定生产调度通过。
5. **P 图片独立观测、同口异站真实吞吐**：本单只覆盖隔离 7897/8377 映射与 mock 定时器；真实 P Ajax/图片、R34 多口、Y/B/P/Tumblr 积压与 429 未验证。
6. **真实发起/网络错误/重试**：缓存用例只访问 `127.0.0.1` 回环；未访问真实外站，未验证真实 DNS/TLS/超时/429/重试退避。
7. **全仓门禁/构建/浏览器**：未运行 `node --test` 全量、四结构校验器、20 KB 扫描、`git diff --check`、生产 `npm run build` 或 Playwright 实机；640 用例启动时在隔离副本触发的 web 构建不是生产构建门禁，也未写共享 `dist`。
8. **06-03 本机边界**：本单未新增专用用例，不宣称通过。

## 8. 启用/重验方式

```powershell
# 1) 在共享工作树检查并应用（仅在获准启用时）
git apply --check --whitespace=error-all artifacts/B03/circle-y123-20261218/phase6-supplemental-baseline-tests.patch
git apply --whitespace=error-all artifacts/B03/circle-y123-20261218/phase6-supplemental-baseline-tests.patch

# 2) 使用独立数据目录与空闲端口；不要复用生产 .data
$env:R275_DATA_DIR = "<独立测试目录>"
$env:R275_PORT = "0"

# 3) 定向重验
node --test --test-concurrency=1 tests/integration/platform/phase6-performance-baseline.test.mjs
node --test --test-concurrency=1 tests/integration/download/phase6-checking-period-pending.test.mjs
node --test --test-concurrency=1 tests/integration/library/phase6-checking-period-execution.test.mjs
node --test --test-concurrency=1 tests/integration/library/640-fast-start.test.mjs
node --test --test-concurrency=1 tests/integration/platform/239-site-isolation.test.mjs
node --test --test-concurrency=1 tests/integration/platform/phase6-supplemental-scheduling.test.mjs
node --test --test-concurrency=1 tests/integration/platform/phase6-cache-network.test.mjs
```

启用前须重核 `main.js` 的 `awaitingCheck` 释放顺序、`startup-jobs.js` 的 `download.start()`、`runner.js` 的 `isImportPending()` 门控及 `deferred-request`/`service` 契约；接口漂移时先更新测试事实，不得为迁就实现弱化负例。

## 9. 交付边界

- 本单仅新增：补充补丁、本报告、`phase6-supplemental-baseline/` 证据目录。
- 未应用补丁到共享树，未修改共享产品/测试/工具/配置/dist/矩阵/运行库，未提交/推送。
- 共享工作树存在其他并行未提交改动；本单未清理、未暂存、未覆盖。

**最终判定**：第6阶段补充隔离基准 **29/29 绿**，补丁可在干净基线与当前共享树检查通过；检查期旧两条“提前执行/写盘”红态在当前基线已不再复现，按服务契约修正的是测试观察而非产品。真实生产首屏、T0 迟到、主线程 95%–99%、抓取零完成、Y 排队零发起、P 图片独立观测、真实外站网络错误/重试及全仓门禁仍为 GAP，**不得宣称真实网络或性能通过**。
