# 实机启动、抓取和端口整改

## 现场核验

基线 45321b8，2026-12-15 北京时间。netstat -ano 确认 127.0.0.1:3001 的监听进程 57376，18:20:01 启动，首次采样 CPU 2551.23 s，工作集 1390534656 B。两次 curl.exe --max-time 3 http://127.0.0.1:3001/api/health 均返回 28，分别为 3011、3010 ms 无响应。未重启生产进程，未改变 Clash 选线或生产数据。生产库 .data/r275.db 用 SQLite mode=ro / readOnly 打开。

1. 25 同步。artist_profile_sync 查询为空，原 refresh 在请求异常、非成功响应、非法行和游标停滞时都能正常返回，外层 catch 无法记录这类失败。没有旧错误日志，无法确认当次具体 HTTP 原因。独立使用项目 httpGet 走 8377、7907，Y/D 分别 200、25 行和 200、200 行。将 profileRequester 接入内存库 createProfileCache 各跑一页，Y cursor=2，D cursor=b716251，generation 均为 0，错误表为空。这仅证明实机首屏可取和可提交，不代表完整代已生成。
2. 615/616/621 抓取。两次取样 running 从 640 增至 643，后一次按每任务 facts 的最大 checkedAt 统计，497 早于启动，129 含 no_eligible_port。再取样时 657 条 running 均在 round 1，rescan_queue 为空。checkedAt 是取数事实的时间，旧代码认领和恢复都没有更新 updated_at。旧时间不足以证明启动未回队。真正可以复现的是多站任务只要任一站可用便认领，随后所有站一齐运行。快速结束的 P 分支不断让新任务绕过慢 Y 的容量限制。单站完成时释放该站本身符合独立排队要求。24 和 3 是按站推导的并发预算，不能直接当成数据库全局行数上限。
3. 221/239 端口。18:20:56、18:33:00、18:47:16 三轮 7911 出口成功但节点为空，7912 网络失败。末轮 7912–7918 均记录 network no_unique_candidate。旧优选把运行配置缺失、控制器异常和无可分配候选折叠为同一空 Map。7911 的 verified 只证明 IP，节点缺失仍过不了资格链。当前会话经 clashRuntime().controller.groups() 读到 7912–7918 各 103 个候选，八口分别用 readNode → httpGet(api.ipify.org) → readNode 观测，全部 HTTP 200 且前后别名一致。measureActiveNodes 走 Pixiv favicon 和出口回显，测到 6 个在用节点，排除固定口后有 5 个不同 IP。未使用账号凭据，不能据此宣布资格恢复，也无法从历史空计划反推唯一失败原因。
4. 性能。生产样本 656 个 running 中 652 个三档。旧作品边界每次读出完整排队行并逐行执行 isSelected。只读生产库 1252 queued、662 running 时，20 次旧查询形态 listTasksByStatus + isSelected 耗时 272.67 ms，20 次新 scheduler.atBoundary({tier:3},{defer:true}) 耗时 38.19 ms。单次样本仅用于定位同步查询开销，不能代替新进程健康检查。

按现场规模复测。用 tests/unit/crawl/_crawl-fixture.js 的 setupCrawl、createTestEngine 建内存库，预置 643 条三档 full_history running 任务，在 register 等待迁移时观察计数。各任务配置 P、Y，P 立即返回，Y 由同一 Promise 阻塞 40 个 setImmediate 轮次，解除阻塞后等待 runTasks 完成。

    migration pending { queued: 643, running: 0, done: 0 }
    Y blocked { queued: 640, running: 3, done: 0 }
    released { queued: 0, running: 0, done: 643 }

实机保持当前选线，用 createPortObserver、createClashNodeReader 和内存库运行 observeExits，仅核验现有监听器。输出 checked=8 registered=6 aliases=8 conflicts=2。两个冲突口未登记。该项未运行优选写操作和登录核验，不能视为六个生产账号已可抓取。独立进程用例 640 在启动读取原图期间，直启和批处理入口 GET / 分别为 HTTP 200、32 ms 和 5 ms。

生产统计可用下列 SQL 重查，运行中数值随时间变化。

    SELECT count(*),sum(latest<1797330001000),sum(blocked) FROM (
      SELECT t.id,max(json_extract(f.value,'$.checkedAt')) latest,
             max(json_extract(f.value,'$.outcome')='no_eligible_port') blocked
      FROM crawl_task t,json_each(t.progress_json,'$.facts') f WHERE status='running' GROUP BY t.id);
    SELECT port,ts,verified,node_ref IS NULL,json_extract(detail_json,'$.error'),max(id)
      FROM port_observation WHERE kind='exit-check' GROUP BY port;
    SELECT site,generation,cursor,refreshed FROM artist_profile_sync;

## 红绿证据

最终执行 node --test --test-concurrency=6 'tests/**/*.test.*'，退出 0，3601 tests / 3599 pass / 0 fail / 0 cancelled / 2 skipped，耗时 248891.9181 ms。跳过项为真实 X Cookie 和八个候选口均被占用时无法构造的无监听场景。Windows 的 JXL 恢复模式测试在断言后等待 npm 子进程退出，核对测试端口 12419 的 /api/health 为 db_corrupt 且 backupDir 指向当轮临时目录 r275-jxl-npm-cppqtA 后，仅结束该测试服务以完成清理。首轮扩展测试也遇到相同清理问题，按同样方式确认 4764 端口归属后处理。未修改 JXL 测试。

验收边界。收尾复查仍为原 PID 57376，3001 健康请求 3013 ms 超时。新代码须在进程重新加载后生效。尚未验证真实生产进程的完整索引、账号资格、积压消退或健康恢复。未提交、推送或变更验收矩阵。

首轮新增七例 0 pass / 7 fail，包括 Y 请求仅 1 次、混合站超占、回队过晚、首档扫描、控制器失读和空池等待。修复后 7/7。追加短扫描并发、固定口别名缺失和低档勾选快照三例，7 pass / 3 fail → 10/10。控制器 GET 503 追加用例复现 TypeError 读取 null.proxies，修复后专项 11/11。

    node --test tests/unit/crawl/615-live-capacity.test.mjs tests/integration/identity/25-profile-retry.test.mjs tests/integration/platform/239-live-recovery.test.mjs
    tests 11 / pass 11 / fail 0 / skipped 0

| seq | 实现位置及取舍 | 运行证据 |
|---|---|---|
| 25 | src/server/identity/profile-cache.js:12、68、106、150。按站和原页重试，错误按站保存游标、原因、时间，成功提交同事务清除。拒绝非法页和停滞页，不冒充新代完成。 | 25-profile-retry 三例，25-profile-index 的 failed pagination 与 incomplete refresh，25-startup-profile-sync 的 shutdown / stale generation |
| 615、221 | src/server/crawl/task-drain.js:4、45 与 engine.js:92 共用未完成站集合，全部满足容量才认领，按站释放。 | 615 mixed tasks 挡住 Y，12 项中只留 3 项 running，D 仍完成，释放后 12 项全部 done。615-independent-queues、221-port-wait、221-multi-port-concurrency |
| 614、616、621、40 | src/server/wiring/startup-jobs.js:98、crawl/startup.js:28、crawl/repository.js:169。登记入口先批量回队并更新时间，保留进度，等待迁移后再开轮。 | 616 restore interrupted tasks，614-startup-during-scan、616-startup-during-rename、1098-per-artist-publish、40-no-sleep-prevention |
| 615、REQ-D019-3 | src/server/main.js:242、crawl/scheduler.js:24、93、crawl/repository.js:172。按同步扫描取一次勾选快照，边界只取任务 ID、画师 ID 和档位，最高档不扫描。 | 615 lower tier、615 highest tier、scheduler.test.js 插队与续跑 |
| 239、221 | src/server/platform/clash-node.js:90、123，pixiv-node-probe.js:58，crawl/port-observer.js:220、234，platform/authorization.js:119。控制器读失败复读，写操作不重放，固定口缺节点重新取得前置读数，再以回显后的别名核对。区分固定出口未核实、控制器不可用、无唯一候选。 | 239-live-recovery 四例，239-pixiv-refresh、239-pixiv-preference、port-observer.test.js、221-port-wait |

扩展回归暴露三个修正点。普通发现遇 429 必须等下一轮，只有加入有界扫描的完整启动刷新需要继续。恢复放在构造期会漏掉构造后、启动前的任务，已改到 register 入口并以挂起的迁移 Promise 验证。B11 原正则只接受无参函数声明，现执行真实 register 并核对两种恢复各一次，保留电源符号及退出入口检查。相关回归 384 pass / 0 fail，含慢扫描、慢改名和 429 原用例。

## 结构核对

- 第 2 项。调度只消费仓储与勾选接口，组合根提供实时快照。移除队列认领则分组和占用同步失效，移除索引刷新则页重试和错误记录同步失效，控制器读取、出口登记和资格调度分别留在原模块。未新增继承或模块级可变状态。归属快照 astra-fix-live-issues-final-contract.json，modules=556 seq=418/8 missing=0 state=34。
- 第 3 项。进度键沿用 progressFactKey，分组只由 pendingGroups 计算，重启恢复只经 scheduler.recover，端口资格仍由原资格链决定。无历史观测回填、强制放行或生产库修缮。
- 第 4 项。queuedPriorities、requeueInterrupted、retryClashRead 均有真实调用方。异常日志和错误表不保存响应正文、凭据或节点原名。取消后不发下一次请求。
- 第 5 项。容量沿用 LIMITS，Retry-After 使用现有解析器，勾选以单次同步扫描为边界，未新增跨轮缓存。控制器复读不包裹选线写操作。
- [选择] 启动页临时故障最多追加两次，等待 1、2 秒并尊重更长 Retry-After，耗尽后保留错误和断点，避免无限重试拖住整站。全池无资格时 60 秒后再核验，成功恢复原 10 分钟间隔，避免每次任务失败都立即重排。持续不可用时仍暂停。
- 需求包 PASS_PACKAGE_CHECKS_ONLY。node tools/verify-batch-plan.mjs → PASS V1–V7，verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table.mjs 对 B02、B03、B04、B11 均 PASS，verify-readers.mjs → PASS ZERO-READER keys=2298。src、tests 按钩子代码后缀扫描 CODE_COUNT=0，git diff --check 无输出。
