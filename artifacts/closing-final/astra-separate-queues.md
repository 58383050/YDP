# Y / P / D 请求队列隔离
## 排查
改动前需求包、四校验器、代码体积均通过。运行取证使用测试夹具、临时库和本地测试服务，未写生产数据库，未重启生产实例。

原抓取链逐画师、逐账号等待到配对结束，重扫又有全局单飞。启动抓取等待 P 端口准备，身份发现共用退避时间，改名与探活逐项等待。封面后台计数、前台抑制和下载并发计数均跨站共用。Pixiv 请求链还把槽满当成没有合资格端口。瀑布流经 `src/server/wiring/cover-domain.js:22` 提供 previewFacts，排队发生在封面生成器，未在 waterfall 重建一套队列。

[选择] 按任务类型持有队列实例，实例内按真实来源分别调度。通用串行请求使用 `src/server/platform/site-queue.js:2` 的站点 FIFO，成功和拒绝均释放本站队尾。封面和下载保留各自的优先级与持久队列，仅按站分配执行名额。另建三份持久任务表会重复保存任务状态，故未采用。并发配置按站计数，跨站同时运行的总量可比以前高。

隔离范围为可独立发起的请求。同一画师的跨站证据须汇总后仲裁，作品配对仍先封面后相似度，626 的常规增量优先于重扫。P 的 Ajax 和图片池分账，封面、预览、原图仍共用每口图片总槽。站点冷却、批次间隔和真实槽位不足仍会限制相关请求。
## 红态与实现

以下路径以 `src/server/` 为根。新增用例先记录阻塞状态，再放行被挂起的请求，避免把最终都能完成误判为并行。

| seq | 红态与修正 | 可执行证据 |
|---|---|---|
| 615、621、137 | 挂起 P 或封面时后续抓取未进入。现在 `crawl/task-drain.js` 允许运行中唤醒，`crawl/engine.js:61` 按站排目录，按 UID 恢复进度。回归首轮 1221 项中 137 失败，42 返回 404 后仍请求 43。现仅停发该站本轮剩余 UID，保留未观测状态。 | `615 blocked P`、`615 blocked cover`、`615 released Y`、`615 next catalog`、`137 已观测 UID 42 与未观测 UID 43 并存时聚合只能是待确认` |
| 626、631、632 | 原重扫等待前项全部结束。现在 `wiring/crawl-engine.js` 每次提交触发认领，`crawl/engine.js` 的 enqueueRescan 按 FIFO 认领，独立结清并重试一次。 | `631 P rescan in flight`、既有重扫失败与恢复用例 |
| 1033 | 封面先于相似度回执时漏掉补算。现 `crawl/record-pairs.js:57` 按站串行写配对回执，在正在处理的回执之后复查涉及该封面的待办。 | `1033 cover ready during similarity` |
| 93、239 | 满槽曾直接返回 no_eligible_port，慢批缺少到点唤醒。现 `platform/port-pool.js:123` 和 `:426` 区分资格与容量，复用原仲裁。启动观测失败曾让之后的授权一直抛出 offline，单测 1 fail。现 `platform/authorization.js` 在准备结束时释放等待句柄。 | `93 saturated Ajax`、`93 slow Ajax`、`239 startup observation failure` |
| 1098、146、946 | P 阻塞时 Y/D 未进入，Y 退避期间 D 仅请求一次。现 `identity/discovery-requests.js`、`wiring/startup-identity.js` 分站缓存失败与等待，`identity/startup-discovery.js` 并发发起独立取证。`account-health/scheduler.js:14`、`wiring/artist-rename.js:164` 各持队列。启动抓取只等迁移，P 请求等端口准备，Y/D 改名走各自出口。 | `tests/integration/identity/1098-site-queues.test.mjs` 四例、`1098-catalog-start.test.mjs` 临时服务启动用例。D 出口 7907，任务 0 → 1 done，入库 21 件。 |
| 747、734 | 并发设为 1，原先只有 Y 封面或 P 下载启动。现 `cover/generator.js:55` 按展示来源计数，`download/runner.js:24` 与 `download/repository.js:88` 按下载来源取首个有空位的任务。下载先发 1、3、4，同站 2 等待 1。 | `747 blocked Y`、`734 P at capacity` |

既有测试同步调整：启动阻塞夹具在 P 放行前检查 D 已完成。1098 核出口及次数，539 核本画师绑定先于补链，去掉无关站点的总顺序假设。25 隔离独立改名流量，保留发现请求数及确认数断言。946 按 P 探针注入故障，784 移除已删除的重扫提升接口替身。
## 验证

测试进程的 NO_PROXY 仅用于本地夹具和模拟域名，避免系统代理截走请求。未修改机器代理配置。相关套件运行命令如下。

~~~powershell
$env:NO_PROXY='localhost,127.0.0.1,::1,.yande.re,.pximg.net,.pixiv.net,.donmai.us,.test,pixiv.me,example.invalid'; node --test --test-concurrency=4 --test-timeout=60000 tests/unit/platform/*.test.* tests/integration/platform/*.test.* tests/integration/identity/*.test.mjs tests/unit/cover/*.test.* tests/integration/cover/*.test.* tests/unit/download/*.test.* tests/integration/download/*.test.* tests/unit/crawl/*.test.* tests/integration/crawl/*.test.* tests/unit/b12/946*.test.mjs tests/integration/b03/14*.test.mjs tests/unit/import/*.test.* tests/integration/b12/831*.test.mjs tests/unit/b12/831*.test.mjs
~~~

实测 1243 tests / 1242 pass / 0 fail / 0 cancelled / 1 skipped，85082 ms。之后将 621、631 从 615 文件分别移入同编号文件并补 626 增量门槛用例，未再修改产品代码。最终文件布局下专项复跑 22 tests / 22 pass / 0 fail / 0 skipped，含上述三个编号。两次统计有重叠。

~~~powershell
node --test tests/unit/platform/93-independent* tests/integration/platform/239-pixiv-refresh* tests/unit/crawl/615-independent* tests/unit/crawl/621-catalog* tests/unit/crawl/626-rescan* tests/unit/crawl/631-rescan* tests/unit/cover/747-site* tests/unit/download/734-site* tests/integration/identity/1098-site*
~~~

额外尝试全仓 `node --test --test-concurrency=4 --test-timeout=120000` 时，831 短链三例失败，在补齐测试进程的代理例外后已随相关套件通过。80 的 npm start 数据库恢复模式用例超时，未取得全仓结束汇总，不判全仓通过。

| 复核入口 | 改动后实际输出 |
|---|---|
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS_PACKAGE_CHECKS_ONLY，102 files |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B03`，另跑 B04、B06 | PASS BATCH-TABLE B03、B04、B06 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=2227 |
| src、tests 按钩子代码扩展名统计大于 20000 B 的文件 | CODE_COUNT=0，最大 main.js 19949 B。未过滤时超限的是 101 个 PNG 和 2 个 JSON。 |
| `node tools/export-contract.mjs --out $tmp --seqs 93,137,146,239,615,621,626,631,734,747,946,1033,1098` | SNAPSHOT modules=541 seq=405/13 missing=0 state=33。临时快照核对后删除。 |
| `git diff --check -- src tests` | 无输出 |

## 第 2—5 项自证

2. **模块化**。站点 FIFO 只维护请求先后，task-drain 只负责认领与唤醒，record-pairs 负责作品准入及配对回执，discovery-requests 负责本轮发现请求和等待。调用方通过导出函数和注入依赖协作。队尾、活动任务、等待计时器均在实例内，无新增模块级可变状态或继承。代码体积检查为零超限。
3. **禁止补丁套补丁**。端口资格、槽位仲裁及慢批唤醒都在原端口池，重扫认领沿用原仓储，移除了无调用的失败提升方法。未增加数据库迁移、覆写或旁路。
4. **只处理真实状态**。满槽、冷却、未观测 UID、迟到回执和启动失败均有对应调用链与用例。新队列由抓取、配对、身份、改名或探活实际创建，未增加预留公开接口。
5. **保留修改空间**。展示来源与下载来源沿用 displaySourceOf 和 downloadSourceOf，平台限额沿用 LIMITS。任务进度仍由 progress_json 保存，队列只保留运行期调度信息，调整某类请求无需同步改写其他任务的持久状态。
