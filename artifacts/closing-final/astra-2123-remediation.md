# 2026-12-15 建表与抓取整改

基线 `05baf40`。执行席已完成代码和回归，未做独立审核，未提交或推送。实机观测使用北京时间。生产进程 13164 从 19:28:56 起运行，监听 127.0.0.1:3001。两次 `curl.exe -sS --max-time 3 http://127.0.0.1:3001/api/health` 均返回 `{"status":"ok"}`。未重启生产、改写生产库或切换 Clash 节点。运行中进程尚未加载本轮修改。

## 现场核验与判断

用 `node:sqlite` 的 `DatabaseSync('.data/r275.db',{readOnly:true})` 查询。19:38、20:30 两次数字来自派单，本轮独立采样如下。

| 查询 | 实际读数与判断 |
|---|---|
| `SELECT * FROM artist_profile_error`、`SELECT * FROM artist_profile_sync` | 初查 Y 201、D 1 均 timeout，只有 Y 有同步行。后续旧进程推进至 Y 251、D b709118 后又分别记 timeout，两站 generation 均为 0。其他发现调用能偶尔重新拉页，原请求连续失败三次就返回，无法保证持续续跑。已有 Promise.all，缺少按站续跑和按站完成通知。 |
| `SELECT count(*) FROM binding_candidate WHERE status='pending'` | 两次均 101。完整代发布前查询看不到临时代。旧流程还需等所有站返回才能重扫。 |
| `SELECT status,count(*) FROM crawl_task GROUP BY status` | 两次均 done 94、running 6、queued 1606、failed_retryable 308、yielding 1。早前 30 个 running 已变化，不能认定同一批任务一直挂起。 |
| `SELECT substr(key,1,1),json_extract(value,'$.outcome'),count(*) FROM crawl_task,json_each(progress_json,'$.facts') WHERE status='failed_retryable' GROUP BY 1,2` | P read_failed 306 条，Y read_failed 2 条。一个任务可有多站事实。除了端口短缺，另有大量目录读取失败。 |
| `SELECT port,verified,detail_json FROM port_observation WHERE kind='exit-check' ORDER BY id DESC LIMIT 8` | 初查见 selection_unverified，后查 7911–7918 均 verified=1。调用 `clashRuntime().controller.groups()` 读取 7911 候选 1、7912–7918 各 103。候选数、出口 IP 和账号资格分别取证。旧日志缺 failedItems，无法倒推出 19:38 的具体资格失败项。 |

实机用项目 httpGet 走 8377 读 Y 201，用 7907 读 D 1，均 HTTP 200，分别 8650、847 ms。7911 回显也曾 HTTP 200。10 秒余量小，无法据此归因全部超时。实际 `profileRequester` 配合内存库 `createProfileCache` 跑一页，Y、D、S 分别写入 13、200、15 条非别名档案，游标为 2、b716284、2。K 固定域 konachan.com 经 8377 返回 ECONNRESET，独立诊断 7907 返回 403。未切换备用域，也未把失败页记成空页。

再次从生产库只取 site 和 cursor，复制到空内存库的同步表，调用 `load(request,2)`，请求仍由生产工厂构建。Y 251、252 分别 HTTP 200，2682、793 ms，推进到 253，写入 39 条。D b709118、b708915 分别 HTTP 200，819、596 ms，推进到 b708707，写入 400 条。该取证验证真实断点和解析，未生成完整生产代。未用真实账号跑整轮抓取，不能宣称生产 101 条已清或完成数已增长。

## 改动和红绿证据

| seq | 实现与选择 | 运行证据 |
|---|---|---|
| 25 | `src/server/wiring/startup-identity.js:37`、`src/server/identity/profile-cache.js:12`、`:143`。［选择］页面预算 30 秒。具备生命周期信号的启动同步对线路故障、429、5xx 和请求异常在原页按 1、2、4 秒递增到 60 秒，尊重更长 Retry-After。相比整轮重启，可保留已提交页。取消、结构错误、停滞游标仍停止。按站共用在途请求，逐站发布完整代。 | `25-profile-fleet.test.mjs` 的 `resume beyond three failures` 红态 3 次就停，绿态 10 次超时后第 11 次成功。`joined discovery receives completed generations` 红态离线站解除前回调 0 次，绿态 1 次，解除后共 2 次。`25-profile-retry.test.mjs` 与 `25-startup-profile-sync.test.mjs` 覆盖退避取消、断点、过期代和存量复核。 |
| 25、1098 | `src/server/wiring/platform-clients.js:64`、`src/server/identity/profile-cache.js:103`、`src/server/identity/profile-discovery.js:26`、`:101`、`src/server/identity/artist-links.js:145`。［选择］正式 Y 域下纳入内置 K、S，已有 S 域登记沿用登记标识，已关闭来源排除，其他已启用 Moebooru 实例随登记加入。D 用 7907，其余档案用 8377。共同一手主页按平台和稳定 UID 归一化，每站只取唯一记录，同站冲突不借桥强绑。逐站完成后串行重读待办，同一画师的 P 复核去重。保留移除、否认、归属冲突和作品证据门槛。 | `25-profile-fleet.test.mjs` 的 `production fleet links K, S and custom Moebooru` 红态只有 Y/D，绿态 Y/D/K/S/EX 五站通过同一 X 主页关联，OFF 未参与。`25-profile-index.test.mjs` 覆盖同站歧义、拒绝和别名。仅扩展档案建联，不修改 source_adapter 的作品抓取启用状态。 |
| 221、615、616、621 | `src/server/main.js:362`、`src/server/crawl/task-drain.js:43`、`src/server/crawl/engine.js:91`。生产调度按合格且未冷却的端口数计算容量。无口时纯 P 留队，混合任务先跑其他站，保留已完成进度。无口唤醒保留等待集合，资格恢复后唤醒。 | `221-port-capacity.test.mjs` 红态请求 P/Y/P，绿态无口只发 Y，恢复后两个 P 均完成。`221-port-wait.test.mjs`、`615-live-capacity.test.mjs` 覆盖失败隔离、恢复和跨站容量。 |
| 221、239 | `src/server/crawl/port-observer.js:169`、`:260`、`src/server/platform/authorization.js:48`。固定口回显失败时不改选节点，对现有各口分别采样，成功仍要通过 HTTP 200、端点、IP 排重、节点以及原账号资格链。资格失败按口写 failedItems 和 probe，不记录凭据。手动与定时核验共用恢复通知。 | `221-port-capacity.test.mjs` 红态日志为空、两口结果 false/false，绿态记录 isolation/timeout、false/true。`239-pixiv-refresh.test.mjs` 更新逐口取证次数，保留固定口失败不切换断言。`239-live-recovery.test.mjs`、`1098-port-credentials.test.mjs` 通过。 |
| 135、1098 | `src/server/platform/adapters/pixiv.js:101`。本机 gallery-dl 的 PixivArtworksExtractor 使用 PixivAppAPI，初始化后只输出 `token_available False`，当前环境未设置 R275_GALLERY_CONFIG。原工厂一律走 gallery，未消费已核验网页授权。［选择］有网页会话时直接使用现有 profile/all 和原生详情链，无网页会话的 gallery 目录仍由提取器处理。未在失败后切换通道。无法认定全部历史 read_failed 均由此引起。 | `135-gallery-engine.test.mjs` 的 `qualified browser session` 改前误入 App API，改后本地服务收到一次 `/ajax/user/42/profile/all` 和测试会话，返回 99。原 gallery 分页、原图和缺页用例仍过。 |
| 746 | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js:102`。原测试模拟全局 fetch，实际代理请求走 undici，曾连到本机 7911，后台请求在关库后报错。改用仅转发回环地址的临时代理，等待实际第二张封面完成。 | 首轮出现 database is not open。修正后文件 6/6，断言两次真实转发、HTTP 200、前后台层级。 |

用 `setupCrawl` 与 `createTestEngine` 建内存库，24 个纯 P、3 个 Y、3 个 D。零口连续唤醒 30 次，实际 `queued=24 running=0 done=6 calls=P0/Y3/D3`。首次用单个 setImmediate 模拟请求测得峰值 2，不能用瞬时完成断言一定占满。改用共享 Promise 阻塞 P 30 个事件循环轮次，单口 `queued=21 running=3 done=6 peak=3`，放行后 `queued=0 running=0 done=30 calls=P24/Y3/D3`。

## 各站间隔

本机 `python -B` 通过 `gallery_dl.extractor.find(站点目录URL)` 读取 `request_interval`。下表是提取器默认值，未包含网络耗时、用户配置、服务端限流和错误退避。`site-queue.js:2` 控制并发，不另加定时睡眠。

| 站点 | 请求间隔和上层行为 |
|---|---|
| Pixiv | 网页 AJAX 每出口起始间隔至少 1.6 秒，常规并发 3，超过 100 的批次重叠上限 2。池分配与真实 HTTP 起点各检查同一时间窗，按剩余时间等待。超过 150 的大图批次间隔 1 秒。网页目录不再启动 gallery 进程。Pixiv artworks 提取器默认 0 秒。 |
| Yande.re、Konachan、Sakugabooru | gallery 各 0 秒。档案 API 每站顺序拉页，站间并行，每页 25 条。已启用的自定义 Moebooru 档案同协议。 |
| Danbooru | gallery 0.5–1.5 秒，档案 API 每页 200 条，按 b 游标推进。 |
| X、Bluesky、Skeb、Misskey、Pawoo、ArtStation、DeviantArt、Tumblr、LOFTER | 本机提取器各 0 秒。 |
| Newgrounds、Bilibili 动态、微博 | 依次 0.5–1.5、3–6、1–2 秒。 |

## 验证记录

- `node tools/check-dispatch.mjs artifacts/closing-final/dispatch-astra-2123-remediation.md` 返回 OK，11 lines。
- `node --test tests/integration/identity/25-profile-fleet.test.mjs tests/integration/crawl/221-port-capacity.test.mjs` 初始 5/5 红。随后补入并单独复现 joined discovery 与网页目录两项红态。
- `node --test --test-concurrency=4 'tests/integration/identity/25-profile*.test.mjs' tests/integration/identity/25-startup-profile-sync.test.mjs tests/integration/platform/135-gallery-engine.test.mjs tests/integration/crawl/221-port-capacity.test.mjs tests/integration/platform/239-pixiv-refresh.test.mjs tests/integration/crawl/221-port-wait.test.mjs tests/integration/platform/239-live-recovery.test.mjs tests/integration/platform/1098-port-credentials.test.mjs tests/unit/crawl/615-live-capacity.test.mjs tests/integration/cover/746-visible-priority-and-pool-tier.test.js` 最终 65/65，0 fail。
- 首轮全仓 3 fail，含 746 关库后请求和 1098 两个无日志器实例。修复测试代理和选配日志器后，`node --test --test-concurrency=7 --test-reporter=spec` 退出 0，3702 tests，3700 pass，0 fail，0 cancelled，2 skipped，212067.0826 ms。跳过真实 X Cookie 及八个候选口均被占用时无法构造的无监听场景。两轮 Windows JXL 恢复测试的 npm 子进程未自行退出，分别核实 8520、14926 返回 db_corrupt，backupDir 对应本轮临时目录后仅结束测试服务。
- 需求包离线检查 PASS_PACKAGE_CHECKS_ONLY。`verify-batch-plan.mjs` PASS V1–V7，`verify-schedule.mjs` PASS SCHEDULE（55 项、1120 条、后发 19），`verify-batch-table.mjs` B02/B03/B04/B06 分别 PASS，`verify-readers.mjs` PASS ZERO-READER keys=2299。
- `node tools/export-contract.mjs --out artifacts/closing-final/astra-2123-contract.json --seqs 25,135,221,239,615,616,621,746,1098` 返回 modules=556 seq=418/9 missing=0 state=34。`git diff --check -- src tests` 无输出。按钩子代码扩展名统计 `CODE_COUNT=0`，main.js 19782 B。全类型扫描另有既存 PNG 101 件、JSON 2 件超过 20000 B，未修改。

## 第 2–5 项自证

2. 来源枚举归客户端工厂，取页与代际提交归缓存，匹配归身份域，容量由组合根注入，资格判定仍归端口池。未新增继承、模块级可变状态或跨模块内部字段访问。测试可脱离 UI。
3. 复用现有游标、同一手账号解析、候选仲裁、资格判定、原生目录与任务进度写点。没有生产迁移、补丁链或第二套目录解析。
4. 站点、容量和完成回调均有调用方。失败页不发布，缺口不虚报资格，诊断只记录返回的失败项。未为未来站点添加空实现。
5. 新的已启用实例由同一登记集合驱动，桥接按站分组，调度读取真实池容量，间隔取既有 LIMITS。后续增站无需新增两两配对规则。
