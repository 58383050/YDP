# gallery-dl 1.32.22 接入与抓取停滞排查

2026-12-15，上海时间。基线 `aa8a57e`。执行席交付，部分完成，未独立审核。生产仅查询，未重启、切换节点、绑定账号、迁移或改写数据库。以下观察均来自原运行进程或明确标出的隔离验证。

## 实机核验

- PID 46948，21:46:19 启动。`127.0.0.1:3001` 的 `/api/health`、`/api/dashboard/ports`、`/api/platform/ports` 均实测 HTTP 200，期间一次健康查询超过 15 秒，重查成功。
- 只读打开 `.data/r275.db`，22:58 至 23:37:40 均见 done 94、running 6、yielding 1、queued 2082。最后一次 done 为 18:52:28。23、25、35 在第三档反复进出，112 为第二档 full_history，D 已耗尽，Y 仍有工作。65 与 698 同轮同画师 9，D 进度均为 76/153，游标 10815454。按活动任务的 round_id、artist_id 分组有 873 组重复。65 有 7 条失败事件，698 有 1 条。测试复现一种重复入口，不能据此断言全部历史重复的成因。
- 23:37:40 取 `crawl_task_event` 中 kind 为 pair 的记录，按 source、sourcePid 取最大 id，共 27239 条最新回执，其中 24711 条的 pendingWorks 非空。未直接改动历史回执，未证明旧队列已恢复。
- 23:19:02 端口观察中 7912–7918 为 controller_unavailable。23:21:53 分口测得 8 个不同出口 IP，Pixiv favicon 均为 200。23:25:49 生产 7911–7918 出口均 verified=1，只有 7911、7914 有 node_ref。23:31 至 23:35 控制器直读每个口两次均稳定，另一次汇总 8 个不同节点。23:36:39 服务看板仍全为 pending、isolation unknown、nodeStale true。出口连通、节点取证、登录凭据与最终资格分别判断。
- 7911–7915 五个 Pixiv 账号可用原密钥解密，7916–7918 无绑定。另有 D 账号与 8 个一手平台账号。按 account_id 顺序对平台、账号编号、密文和 IV 序列求 SHA-256，前后 14 条均为 `fec96eeeb4b8dfe4cd4af701555ea8624745d3bfe64e0d6d1a9d34821eb755aa`。未输出原文，未要求登录。`platform/accounts/login.js:355` 已支持引用已保存账号。隔离库测试选用虚构的 7912 账号，保留原五口及全部密文，拒绝覆盖已占用口。生产需明确选择哪个账号供 7916 使用，当前没有第六个闲置账号。
- K 经 8377 实测 `.com` 线路失败，`.net` 返回 200。实际 profileRequester 与内存库连续两页读取 2896、3025 字节，生成 26 行，续点 `net:3`。本次未在生产写表。403 分支由隔离用例验证，未用真实 K 登录凭据验证。

## 实现与证据

源码路径相对 `src/server/`，用例相对 `tests/`。

| seq | 实现位置与行为 | 运行证据 |
|---|---|---|
| 594 | `platform/gallery-worker.py:54` 原生配置，`:180` 单作范围，`:205` 传输。`platform/gallery-process.js:7` 回传状态、响应头、正文和二进制 | `integration/platform/594-gallery-native.test.mjs:10`，`integration/platform/594-gallery-process.test.mjs:8` |
| 9、1098 | `platform/accounts/gallery-credential.js:12` K 格式，`platform/gallery-worker.py:128` 登录探测，`platform/gallery-catalog.js:42` 注入。`wiring/startup-identity.js:38` 只在画师首屏 403 或线路故障时转备用源，`identity/profile-cache.js:114` 保存独立游标 | `integration/platform/594-gallery-native.test.mjs:40`、`:56`，`node tools/scan-konachan-net.mjs` 输出 PASS，备用站不传主站凭据 |
| 615、621 | `crawl/task-drain.js:4` 按 UID 排除已完成目录，`:57` 全历史任务可跨档使用空槽。`crawl/engine.js:195` 边界排除同画师和已完成站点 | `unit/crawl/615-priority-capacity.test.mjs:5`、`:11`，`unit/crawl/engine.test.js:94` 验证 u1 仅请求一次且 10、11、12、20 各配对一次 |
| 619 | `crawl/repository.js:163`、`crawl/scheduler.js:61` 同轮待重试期间复用任务。运行中按画师互斥，已有重复行保留，仍可能先后执行 | `unit/crawl/619-retry-dedup.test.mjs:5`，再次触发仍保留 record 76 |
| 681、747 | `image/content-cache.js:3` 按 SHA-256 共享计算，`similarity/comparator.js:99` 缓存逐图特征，`cover/generator.js:58` 复用完整解码校验。每对仍计算距离、相关度与色差 | `unit/similarity/681-fingerprint-reuse.test.mjs:6` 两图并发重复比较共 6 次 resize，`unit/cover/747-failed-retry-yields.test.js:11` 变更字节重新验证 |
| 747 | `cover/generator.js:136` 失败初次加三次重试，终态不可用通知等待方，`main.js:377` 不发成功 UI 事件。端口失格释放等待请求 | `unit/cover/747-failed-retry-yields.test.js:23`，`integration/platform/821-pixiv-user-cooldown.test.mjs:9` |
| 92、96、821、946 | `platform/port-pool.js:196` 先按 Retry-After 或 60 秒冷却原口和当时同账号的其他合格口，再释放槽位，不因 429 改口重发 | `integration/platform/821-pixiv-user-cooldown.test.mjs:21`、`:33`，`unit/b12/946-port-pool-query.test.mjs:18`，`integration/preview/96-detail-isolation.test.mjs:24` |
| 239、1098 | `crawl/port-observer.js:234` 优选在分配前失败且固定口已核验时，空闲原口按前后节点稳定和出口去重复验。缺证据不提升资格 | `integration/platform/239-live-recovery.test.mjs:40`，`integration/platform/1098-7916-existing-account.test.mjs:8` |

## 原生能力与限制

- `platform/gallery-worker.py:54` 的全局 sleep-request、sleep、sleep-429 分别为 1.5、0.5、60 秒。Twitter 为 1.5–3、1、指数退避。指定字符串 `exp:2:30:300` 在本机 1.32.22 的 `util.build_duration_func_ex` 抛 ValueError。[选择] 采用该版本可解析的 `exp:2:0:300=30`，实测前五次 30、60、120、240、300 秒。Booru 为 0.8、0.2、60 秒。Pixiv 为 1.6、0.5 秒，429 即返回池结算，禁用底层重试。
- `platform/http-get.js:90` 让 P/D/Y 官方登录与作品 JSON 请求使用原生 extractor 的 `request`，`cover/fetcher.js:226` 让 P/D/Y/K HTTPS 封面使用同一传输。D/Y 整目录和指定作品使用提取器，单作只取首条。D/Y 凭据仅在对应固定口注入。`platform/accounts/login.js:35` 仍使用现有凭据读取和校验协议。
- **尚未全部原生化。** 带 Web Cookie 的 Pixiv 使用原站 AJAX，`platform/adapters/pixiv.js:50` 仍组装及解析目录、详情和页列表。原生 App API 需要另一种授权，未把 PHPSESSID 当作 refresh token。D/Y 的部分协议解析、Wiki 和画师 HTML 路径仍在 Node。一次性 worker 不共享跨进程请求时钟，单次传输保留 HTTP 结果给调用方，不能据配置推断所有调用都会执行底层退避。未完成跨层限速统一。
- 本机未安装 curl_cffi，未启用浏览器 TLS 指纹模拟或绕过 Cloudflare。`.net` 仅供公开画师索引。未引入 archive 文件。[选择] 同轮使用真实 exhausted 事实及单作范围，避免按下载归档跳过需要再次核实的作品。部分完成的账号仍可能重新获取目录。
- [选择] 指纹和完整解码校验分别使用 4096 项的进程内 LRU，共享在途 Promise，失败移除。相比永久保存，避免持久化版本和失效问题，淘汰或重启后会重算。24 张 128×128 合成 PNG 做两轮全组合，实测每轮 276 对，色差和均为 27.0588235294117，耗时 268 ms 和 4 ms。此数据不代表生产吞吐。
- [选择] 封面使用首次加三次重试，避免无限重排。失败记录随画师清理或进程重启释放，未持久化。未对旧 pendingWorks 做批量回填，未去除历史重复任务。`crawl/record-pairs.js:91` 仍通过原回执入口唤醒，查询仍可能扫描历史回执。未验证混合范围任务的全部饥饿场景。

## 测试与结构自证

- 红态覆盖 615 高档准入、681 指纹重复、747 重试耗尽，594 原生配置、1098 K 账号、9 备用游标，以及 239 控制器失败、619 重试窗口。821 同账号冷却初测 0 对 60000、0 对 9000。747 完整解码初测 2 次而期望 1 次，615 同站续抓仍包含已完成账号。相应专项修复后通过。
- 原 621 用例期待完成账号再取一次目录，全仓实测 `1 !== 2` 后改为只取一次，保留逐作品列表和 done 断言。冷却联动用例将需要独立退避的两口配置成不同账号，同账号用例明确断言共同冷却。启动集成夹具显式接管新版 galleryGet，另用真实 Python 进程对回环站验证传输。最终专项 `node --test --test-concurrency=3` 覆盖上述用例、F04 与端口回归，62/62 通过，0 跳过。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 返回 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` 返回 `PASS V1–V7`。`node tools/verify-schedule.mjs` 返回 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs` 逐批运行 B02、B03、B04、B05、B06 均 PASS。`node tools/verify-readers.mjs` 返回 `PASS ZERO-READER keys=2308`。
- `node tools/export-contract.mjs --seqs 9,92,96,239,594,615,619,681,747,821,946,1098 --out artifacts/closing-final/astra-gallery-full-contract-verified.json` 输出 `modules=557 seq=419/12 missing=0 state=35`。621 另见 `engine.test.js:94`。早期快照不作最终归属依据。`git -c core.whitespace=cr-at-eol diff --check -- src tests tools` 无输出。
- **第 2 项**。按职责分别在调度、凭据、传输、图片计算和组合根修改。共享缓存工厂只按内容复用异步计算，模块级指纹持有者已登记，封面状态在实例内。无新增继承。按钩子代码扩展名加 Python 对 src、tests 扫描，`CODE_COUNT=0`，main.js 19854 B、port-pool.js 19776 B。全扩展名另有既有 101 个 PNG 和 2 个 JSON 超过 20000 B。
- **第 3 项**。任务复用在既有查找入口修改，端口冷却由原 settleGrant 写入，未迁库、覆写历史回执或另建凭据副本。跨层限速仍有未完成项，不能据此判定整体通过。
- **第 4 项**。缓存工厂由 generator 和 comparator 调用，端口恢复分支有稳定、漂移及冲突用例，备用站点只用于 K 画师入口。无新增未消费配置开关。
- **第 5 项**。两个图片消费者共用内容键与淘汰机制。边界让位和认领共用 pendingGroups。沿用原凭据表与绑定 API。未更新终局勾选表，未提交或推送。

## 全仓出口与未收口事项

最终执行 `node --test --test-concurrency=6 --test-timeout=150000`，退出码 0，3716 tests，3714 pass，0 fail，0 cancelled，2 skipped，耗时 240582.4822 ms。跳过的是 504 真实 X Cookie 和全部候选口已占用时无法构造的 B1 无监听环境。Windows 的 80 npm 恢复模式用例在清理时未自动退出，核对测试根进程 29720、临时目录和子进程链后手动结束该用例的服务进程 60480，用例通过。未终止生产进程。

23:42:02 再次只读核对，生产 done 仍为 94，密文摘要未变。真实 7916 仍未绑定。绑定入口为 `src/web/platform/AccountPortBinding.vue:45`、`src/server/platform/routes.js:74`。需明确复用 7911–7915 中哪个账号，并授权生产绑定。实机新版本的抓取吞吐、存量回执恢复、登录及出口资格仍待验证。五项整体未判 PASS。
