# B04 / 221 初次全量抓取并发排查

## 2026-12-14 续办结论（上海时间）

本轮基于 `352eaa4f948e5f17ce324a81850814e171843b08`，已按用户正文授权修改 src 和 tests。抓取、图片、相似度及端口相关回归 705/705。未重启或发布，未写生产数据库。以下为本轮结论，折叠区原样保留上一轮的诊断与红测记录。

### 真实运行情况

`Get-Process node` 和 `netstat -ano` 确认服务 PID 51796 监听 127.0.0.1:3001，代理 PID 15940 监听 7907、8377、7911–7918。使用 GET `/api/dashboard/runtime`、`/api/dashboard/tasks`、`/api/dashboard/ports`、`/api/platform/ports`，以及 `node:sqlite` 的 `DatabaseSync('.data/r275.db',{readOnly:true})` 只执行 SELECT。未调用生产写接口、切换线路、修改登录或启动第二个生产实例。

约 21:10，运行接口报告 queued 1215、running 8、yielding 1、failedRetryable 0，累计 429 为 0。当时八个 P 口均为 pending。`SELECT status,tier,count(*) FROM crawl_task GROUP BY status,tier` 与任务接口相符，1215 条排队均为档 3，运行档 1 有 3 条、档 2 有 5 条，另有档 2 让位 1 条。1291 条均为 full_history。`download_task` 分组结果为空，真实原图没有积压可供压测。

21:16:14 与 21:27:06，7911–7915、7907、8377 均显示 idle，窗口在途为零，本次累计成功依次为 196、112、91、127、667、1035、71，两次值相同。7916–7918 无绑定且一直 pending。8377 无保存账号但有历史成功，不能据此认定 Y 已停用。`port-observer.js:334` 在出口重新分配期间隐藏出口信息，pending 不能直接换算为可用槽数。账号状态、监听和历史成功都不能替代此刻的完整资格核验。

运行任务中 7 条有尚未处理完的 D 记录。两次只读抽样中一条 D 进度从 45/153 到 46/153，一条 P 从 45/97 到 48/97，一条 Y 从 108/307 到 111/307。后一次最近 100 条任务事件有 pair 73、page_facts_known 25、page_facts_pending 2。服务仍在逐作品处理，目录接口在这一段没有新增成功。监控窗口并不涵盖所有图片传输，不能据此断言机器带宽为零。

### 根因、改动与 seq 221 红绿证据

以下行号均指 `tests/integration/crawl/221-multi-port-concurrency.test.mjs`。保留原来的 PID 去重、返回顺序、限流不换口、授权账号隔离与资格动态变化验证。两个动态用例把 PID 数扩大到首轮槽数之外，分开检查 429 或失格前已派出的请求和之后派发的请求。

| 证据行 | 改前可复现行为 | 本轮落点和实测 |
|---|---|---|
| 90 | 同档两位画师只有 D1、P1、Y1 进入目录，跨档空位也被挡住 | `crawl/engine.js:91` 将同站 UID 顺序约束放回单任务，`crawl/task-drain.js:22` 按仍活跃站点和档位判断余量。两种场景均在首个响应前发出 6 个目录调用，增量任务仍在作品边界让位。 |
| 115 | 首位画师的封面阻塞后，仅 1 个画师开始配对 | `crawl/record-pairs.js:54` 按任务和来源排队。三个画师各自首张封面同时进入，单任务内仍逐对执行，共 6 条回执。无关封面通知的回执查询由 4 次降为 1 次。 |
| 14、30、59、186 | 普通批每口仅 1 个 PID。24 个独立小目录同时取详情时各口为 3、0、0、0、0、0、0、0。最后合格口失格，排队请求不结算 | `platform/works/record-fetcher.js:56` 优先有空槽的账号，全部占满后才在合格口等待。第 89 行按槽位逐轮分发并按原索引回填。两口 3+3，八口每口 3。`platform/port-pool.js:85` 与 `platform/request-chain.js:25` 使失格时未发出的目录返回 no_eligible_port，listReached=false。 |
| 243、265、343 | 过去测试以每口一件为前提 | 9 个 PID 的限流场景中 7911 只收到首轮 1、3、5，限流的 1 未重发。动态加入口后两口均失格，10 件中已发 7 件，剩余 3 件标记 pagesPending。 |
| 290 | 目录加补查同时只启动 2 件 | `platform/site-queue.js:2` 支持限宽 FIFO，默认仍为 1。`platform/works/record-fetcher.js:116` 将 D 补查和目录纳入同一队列，首轮 3 件，释放后第 4 件补位。Y 有独立队列。 |
| 148、310 | 原图执行器全站默认 4 个，P 封面默认 2 个且受单会话约束，双口测得 2+0。队列提前锁定账号时第 7 件不能在第二口释放时补位 | `download/runner.js:28`、`download/worker.js:9`、`download/domain.js:118`、`download/transfer.js:110` 让 P 原图按共享池授槽，八口 24 件，第 25 件在释放口补位。`cover/generator.js:68`、`cover/fetcher.js:53` 与 `platform/port-pool.js:148` 允许封面按获授口使用其自身凭据，双口 3+3，第 7 件用先释放的 7912 凭据。线路故障续用本次获授身份。 |

上述源码路径相对 `src/server/`。`platform/authorization.js:36` 已提供授权账号集合，未另建身份来源。`platform/port-pool.js:161`、`:225`、`:414` 和 `platform/limits.js` 保留普通 Ajax 3、超过 100 项慢批最多重叠 2 且起始间隔 1600ms、共享图片每口 3、图片大批间隔及 429 冷却禁换口。`[选择]` Y 和 D 各用一个固定出口的普通请求宽度，复用现有值 3，避免取消串行后无限发起。P 画师领取窗口以候选口数乘普通槽宽为上界，真实出网仍依赖实时资格。显式下载和封面并发配置保持优先。八口满槽证据来自真实调度器、真实端口池与受控响应，不能换算成线上持续吞吐。

<details>
<summary>上一轮排查和红测原始记录，以下权限与交付状态仅描述当时情况</summary>

2026-12-14，上海时间。工作树基线 `93a97aa`。当前为红测，未完成优化。派单正文要求修改源码，末尾 MUTATE 只列本报告和 `tests/integration/crawl/221-multi-port-concurrency.test.mjs`。按列明范围未改 src、未重启服务、未写生产数据库。未做发布或通过判定。

## 运行实例

`netstat -ano` 见 127.0.0.1:3001 监听 PID 51796，7907、8377、7911–7918 监听 PID 15940。仅对本机服务发 GET。`/api/health` 返回 ok。20:45:21 `/api/dashboard/runtime` 有 queued 1215、running 9、yielding 1、failedRetryable 0，累计 429 为 0、网络错误 15。随后 `/api/dashboard/tasks` 的 allTasks 共 1291，全部 full_history，排队 1215 条均为档 3，运行档 1 有 3 条、档 2 有 5 条，档 2 让位 1 条。两次采样间运行数有变化。

20:45:20.579 `/api/dashboard/ports` 返回如下。成功数以窗口和本次运行分别列出。

|口|状态|窗口成功|本次成功|
|---|---|---:|---:|
|7911|idle|0|0|
|7912|running|62|112|
|7913|running|63|91|
|7914|running|71|127|
|7915|running|231|457|
|7916–7918|各 pending|各 0|各 0|
|7907 D|running|219|678|
|8377 Y|running|21|71|

7915 显示 inflight 2，其余 null。`src/server/crawl/port-observer-query.js:314` 无在途证据返回 null，queued 也不可读，不能从窗口数推算瞬时利用率。后续 GET `/api/platform/ports` 与 `/api/platform/accounts` 按绑定关联，7916–7918 无绑定，7911、7912、7914、7915 为 valid，7913 为 unknown。7911 出口 unique 且无冲突记录，未取得池内全部资格项，无法单凭登录状态认定可调度或确定其零请求的独立原因。

## 已定位的限制

- `src/server/crawl/task-drain.js:21` 对活跃站点按档位互斥，同档可继续领取。样本中低档排队多，不能视为全部立即可派。`src/server/crawl/engine.js:106` 经 `src/server/platform/site-queue.js:5` 按站串行等待整个 readCatalog。即使同档任务已领取，后续画师仍排在同站前一个目录之后。
- `src/server/platform/authorization.js:36` 提供详情身份集合，`src/server/platform/works/record-fetcher.js:150` 目录优先第一个可用身份。详情循环第 89–104 行按端口只放一个未结束的作品，每个作品先等 pages 再取详情。第 129 行补查逐 PID 等待 D，P、Y 的目录返回也会等待这一步。以上限制可叠加。
- `src/server/platform/port-pool.js:157` 分开计图片和 Ajax 槽，慢批另受重叠数和第 219 行起始间隔约束。普通 Ajax 每口 3，超过 100 的慢批最多重叠 2、间隔 1600ms，429 禁换口见第 405 行。Y、D 目录走独立固定出口，不能直接套用 P 池上限。
- `src/server/download/runner.js:13`、第 49 行默认按站并发 4，`src/server/download/transfer.js:110` 原图使用 image 类请求。目录积压不能证明有足够图片任务，未实测图片槽饱和。

## 可运行证据

`node --test tests/integration/crawl/221-multi-port-concurrency.test.mjs` 修改前 7/7，修改后 9 项、7 通过、2 失败。第 11 行普通批 7 个 PID、两个独立合格口，阻止首批响应时实际 `[1,1]`，目标 `[3,3]`。第 42 行内存库两个同档全量画师，阻止目录响应时实际 D1、P1、Y1，缺 D2、P2、Y2。两例均在 finally 释放等待并收尾。未跳过失败用例。

`node --test tests/unit/platform/port-pool-*.test.js tests/unit/platform/limits.test.js tests/unit/download/734-site-queues.test.mjs tests/unit/crawl/615-independent-queues.test.mjs tests/integration/closing29/1098-f04-late-429-recheck.test.mjs tests/integration/crawl/221-port-wait.test.mjs tests/integration/platform/port-pool.test.js` 实测 49 pass、0 fail。未跑全仓。

改动前后需求包核验 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` → PASS V1–V7，`node tools/verify-schedule.mjs` → PASS SCHEDULE（55 项 / 1120 条 / 后发 19），`node tools/verify-batch-table.mjs B04` → PASS BATCH-TABLE B04，`node tools/verify-readers.mjs` → PASS ZERO-READER keys=2231。按钩子扩展名检查 src、tests 得 CODE_COUNT=0，未过滤有 101 PNG 和 2 JSON 超限。测试文件 8363 B，git diff --check 通过。

待扩展 MUTATE 至 `src/server/crawl/engine.js`、`src/server/platform/works/record-fetcher.js` 等实际调度入口，再验证跨档让位、普通批持续补位、慢批、冷却、账号隔离和图片供给。现有证据仅覆盖诊断与红测。

## 第 2–5 项自证（本次变更）

2. 两条用例分别验证详情派发和画师准入，复用公开接口与内存夹具，无新增继承、全局状态或产品导出，文件未超限。
3. 未在测试内替换调度规则，真实引擎和端口池直接运行，未添加旁路。
4. 两条断言均由实际调用触发并复现差异，无预留接口或空分支。
5. 槽宽引用 LIMITS，未复制产品配置，测试只控制响应时机。产品优化仍未交付。

</details>

## 本轮复验

Node v24.21.0。以下均在仓库根目录执行。

```powershell
node --test tests/integration/crawl/221-multi-port-concurrency.test.mjs
node --test --test-concurrency=4 'tests/integration/crawl/*.test.*' 'tests/unit/crawl/*.test.*' 'tests/integration/cover/*.test.*' 'tests/integration/download/*.test.*' 'tests/unit/download/*.test.*' 'tests/unit/similarity/*.test.*' 'tests/integration/similarity/*.test.*' 'tests/unit/platform/port-pool-*.test.js' tests/unit/platform/limits.test.js tests/unit/platform/93-independent-queues.test.mjs tests/integration/platform/93-shared-three-slots-consumers.test.mjs tests/integration/platform/239-pixiv-refresh.test.mjs 'tests/integration/closing29/1098-f04*.test.mjs'
```

专项 16 tests / 16 pass。相关回归 705 tests / 705 pass / 0 fail / 0 skipped，耗时 53048.69 ms。覆盖 615 同站目录接续、1033 封面就绪先于回执、SUP-05/D019-3 让位接续、93 共享三槽与慢批、746 生产装配及提档、1098 延长冷却复查。中间版本曾使 746 和 93 的账号断言失败，已修正申请和获授身份处理，两个原用例未修改且均通过。

| 命令 | 实际输出 |
|---|---|
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS_PACKAGE_CHECKS_ONLY，files=102，G=536，nonG=572 |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B04` | PASS BATCH-TABLE B04 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=2231 |
| `node tools/export-contract.mjs --out D:/tmp/astra-saturate-ports-352eaa4-final.json --seqs 221` | SNAPSHOT modules=542 seq=408/1 missing=0 state=33 |
| `git diff --check -- src tests` | 无输出 |

按钩子扩展名扫描 `src,tests` 得 `CODE_COUNT=0`。本轮最大变更文件 `src/server/platform/port-pool.js` 19870 B，221 用例 15812 B。不筛扩展名时另有 101 个 PNG、2 个 JSON 超出 20000 B，均未修改。

全仓执行过程中，Windows 的 80 npm start 恢复模式夹具在清理子进程时等待。每轮均核对独立临时目录创建时间、Node 启动时间、监听端口及 `/api/health` 的 db_corrupt 后才结束本轮临时恢复服务。生产进程 51796 未停。最后一轮临时目录为 `r275-jxl-npm-nCVqYa`，端口 13977，PID 50344。该项有清理协助。

### 全仓与隔离对照

`node --test --test-concurrency=6 --test-reporter=spec` 最终 3573 tests / 3567 pass / 5 fail / 1 skipped / 0 cancelled，耗时 197629.1834 ms。未排除测试。全仓未绿，不能登记批次收口，未提交或推送。

`git archive HEAD src tests package.json` 导出本轮起点到 `D:/tmp/ydp-221-baseline-4e697225`，关联同一份 node_modules，使用夹具临时库。将最终 221 用例通过 `node --input-type=module` 标准输入在该副本的 `tests/integration/crawl` 目录执行，16 项中 5 过 11 败。工作树同一文件 16/16，SHA-256 为 `F2783C7C38B36317E57BA2029673578B1A245CCC52989E5B11D1DAA984604AE8`。

在该副本执行以下命令，5 tests / 0 pass / 5 fail / 0 skipped，和最终工作树同样的五个失败、同样的实际值。

```powershell
node --test --test-concurrency=3 --test-name-pattern='proxy: normal|proxy: busy|proxy: cross|§11 行 13 断言 3 方向面|§11 断言 3（页 URL' tests/integration/identity/25-real-startup.test.mjs tests/integration/platform/row13-cross-source.test.js tests/unit/platform/works-admission.test.js
```

- `tests/integration/identity/25-real-startup.test.mjs:158` 的 normal、busy、cross 在 30 秒截止时均剩 5 个待办，期望 0。两边转发数依次为 1287、1287、1290。该夹具给六个空目录 a0–a5 的同名查询返回了同一个 UID，属于身份发现与冲突仲裁范围。
- `tests/integration/platform/row13-cross-source.test.js:329` 的第二条实际为 work_linked_page_pending，期望 independent。`tests/unit/platform/works-admission.test.js:70` 实际为 merged_page，期望 independent。两条均涉及 Y 先 P 后的跨站归并。本轮未改身份仲裁、作品归并或上述断言。

本机临时日志分别为 `D:/tmp/ydp-ports-complete-352eaa4.log`、`D:/tmp/ydp-ports-head-352eaa4.log`、`D:/tmp/ydp-ports-red-352eaa4.log` 和 `D:/tmp/ydp-ports-regression-352eaa4.log`。日志保留在本机，报告不含 Cookie 和账号明文。

## 本轮第 2–5 项自证

2. 模块化。任务领取、单任务 UID 次序、配对回执、取数、授槽和图片执行分别落在原职责内。通过函数和授槽结果传递身份，没有直接读取其他模块内部状态。运行集合在工厂实例内，未新增模块级可变状态、继承或超限代码文件。领域回归可脱离 UI 运行。
3. 单一实现。出网继续走原客户端、请求链和端口池。授权、冷却、换口、共享图片计数仍由既有实现负责，未引入第二套池、覆盖脚本或数据库迁移。
4. 可达性。失格等待、首选身份无空位、其他口先释放、跨档空位、封面回执竞态均有真实调用和可运行用例。没有新增无人调用的公开函数，未为不可用口虚构资格或凭据。
5. 修改空间。并发宽度沿用 LIMITS，站点 FIFO 复用同一实现，任务与来源的配对键由一处生成。普通和慢批使用相同的 PID 调度循环，结果按原索引回填。未复制账号配置、另存冷却期限或改变数据库结构。
