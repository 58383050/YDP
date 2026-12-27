# 第二阶段门禁分析与测试准备（消耗额度链，第一段）

基线 main 7562eb7，既有未提交产品、工具及 tests 差异（已跟踪测试21文件，+576/-321，测试索引无暂存）。本次会话 01a28d15-ad3a-76d1-beef-776255658c39。编号沿用 report-group-phase2-full-gate-triage.md §3，旧输出见 phase2-full-gate/logs/node-test-full-r2.log（3934/44/3），定向385见 report-group-phase2-all-targeted-green.md。以下均为静态复核和待验证预期，未运行任何测试。

- #6/36/37 显式提交强证据归 manual，保留作者、弱证据、重复提交 skipped 与唯一行。#13 accountsOf 在 engine.js 还用于完成前检查新增账号，改以首次访问测跨任务让出。#15/16 补实际 artist_folder，仍核新旧响应竞态。#17 点5移入5，旧页移除、另一页不变、重复任务拒绝。
- #33 docs/site-rate-limits.md 的 G 间隔300ms，检299/300边界与R34独立冷却。#35 main.js:435 二参数监听兼容无回调，仍限 config.host。#44 cover-api.js:23 与 PreviewImage.vue 精确识别动态调用，preview-model.js 的 hdUrlOf 固定 /api/preview/hd/，其他 fetch、外部URL、SSE限制保留。

## 编号去向与复验

- #1 实际 5/2 是任务 ID（原日志5214–5227）。engine.js:260 增量收尾再认领排队重扫，artist-panel-read.js:21–26 只读最新一轮。用已有导入暂停依赖截在增量失败后，保留两次重扫失败、增量第三次失败、旧行失效和 B04 目标。
- #2–4 产品待红。identity/input-resolve.js:324–330 未解析主页只放过作品短链，platform/source-url.js:277 只返回作品 PID。画师短链需单独识别入口，不能让任意网址进入取页，不能把用户名直接当 UID。复用终点状态、host、平台、显式 UID 与 fetchUser 同一主体核对（input-resolve.js:109–148,169–193），禁借用通用 /profile 或跳到作品、仅凭响应头绑定。保留 302、本地化、跨域、404、挑战、环及未知域，新增带目标画师的真实绑定/接口 UID 不符不写库。#5 旧 127.0.0.1:1/users 并非合法 Pixiv 域，保留未知负例，MockAgent 另造可信短链传输失败，必须消费拦截、unreachable 且零绑定。
- #10/25/32 原夹具手删索引遗漏 050 scan_stamp、051 作品关系和早期表约束。_pre-045.js 由空库依次重放仓库 SQL 到31/41，31按旧列投影合成逻辑备份，保留原格式元数据（data_hash 来自本次合成源，不作历史哈希证明）。分别查替换前迁移与哈希不动、只读预览及双库不变、密封字节和自定义端口。无真实用户库。
- #12 绑定补捞 authorization.js:73–86、首次全量 crawl/startup.js:12–22、显式重扫 engine.js:302 独立。先等首次完成再重扫，逐轮查 full_history、重扫关联、21个 PID 和分页。多账号已有首次全量断言继续随385复验。
- #17 进一步核 card-resolver.js:145–147,181，已有图点5命中 placeLocal 即本地完成，不能要求再取件。分开测直接覆盖去重和 2→5 原字节、旋转、版本、重复点击及零下载，保留旁页。配套包、冲突及回滚完整组仍见 phase3-download-baseline-tests.patch:184–430，未启用该阶段整包。
- #18/19 授权恢复时仍有作品未查证，先核已有一次请求和无过早通知，再核两作品与自动确认。#21/22 持久 pending 读 listArtistCandidates，独立查 listPending 隐藏、77确认、78歧义、66刷新失败不绑定和索引替换。#23 误中 SearchCandidates.vue:27 的“分类站”，仅剔除该文案，保留字段、界面、收藏负例。
- #26 quick_check 首次点击检查 accepted、source_deferred、面板 waiting、无完成记录，放行后无需再点即落盘，续核各档、字节和分页。依赖 640-desktop-hooks.mjs 消息闸门，保留检查失败业务下线用例。#27/29–31 用 candidate-review.js 的 finishCandidateReview 交付未决候选，含通知前负例、跨运行重建、紧凑预览。#28/30 已核查标签按实返回，弹窗展示中文及标签值，保留只读和内部键不泄漏。
- #20 产品待红，直接复用 25-real-startup.test.mjs:54–181 六场景。scanner.js:102–113 已登记但 stamp 改变的 a0 走同步等待 verifyFile，阻塞 routes.js:39–50 的 onIndexed 和 startup-jobs.js 的 directArtists，非读超时本身。待修须让无关读与可信样本核对分开，#7 和159人先推进，释放后仍重算 B 摘要，锁住相关样本不得沿用过期内容。
- #34 产品待红。restore/_fixture.js:99 注入 size-admission.js 的 assertOriginalAdmission；1800×800 超过 1Mi 像素，image/format.js:383–398 走 sharp.stats，元信息成功且统计未抛即放行，未独立证明 PNG 数据完整。原并发15/30误收、串行0/30，尚不能认定底层线程原因。801 原任务、重试及流式有无声明长度分流均保留，新增直接准入串行对照及10组并发30份截断，混入完整图和小图。若底层未复现，分别重复原任务组与直接探针，记录误收数，不以偶然一绿销账。
- #7/8/9/11/24 和跳过①640 依赖隔离副本 dist/web/index.html、散列静态模块、系统 Chrome/JXL。#14/38–43 仅在隔离进程清理大小写 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY，NO_PROXY=*，保留原模拟传输、Referer、超时和字节断言。跳过②504 缺获准专用 R275_X_COOKIE_FILE，继续缺测。跳过③B1 旧例要找可释放的候选口，非要求占满全部端口。改为只在用例内将该次 net.connect 映射到已释放随机回环口，真 TCP 失败、验证零调用，不动现有监听。

补核后的测试边界如下。#1 恢复认领后再次对齐新行和 B04。#15/16 仅补目录仍会被本地完成短路，已将旧版落盘放入选源等待区间，先证旧版 ID 再准入新版。#17 另核 mpkg 随行。#18/19 等待期同时查 P/610 的持久 pending 与 local_work_candidate。#44 另以含外域地址的 pageKey 核真实 hdUrlOf。#26 原夹具缺 Y 分类署名，credit-import.js:58–74 查不到归属也返回 deferred，不能据此证明检查闸门有效。现用隔离 galleryGet 提供放行后的可靠署名并绑定 Reader，另测预先具备署名时的检查闸门。main.js:242–243,266–269,438–454 在 await verified 前启动下载，注入的 migration.isSaveHeld 只看导入和路径暂停。已知归属分支有提前执行风险，需独立红态核对面板及 rename 时闸门，未判通过。

## 实机证据与下一次验收

以下按派单列举场景编 S1–S13（材料未附逐号对照表）。原始文件均在 phase2-live/，参照 report-group-phase2-build-live.md §3–7、report-group-phase2-live-t10.md §1–5。实测仅限旧基线，未触碰生产实例。

|项|可确认事实与调用路径|复验要求|
|---|---|---|
|S1 启动|build.log、shortcut-run*.log、probe-firstscreen.log。首实例被强停，第二次启动成功。build-result.json 起止时间差约4ms却记20691ms。|有序退出并确认旧 PID 消失，同一单调时钟记录构建、双击、进程、首个 HTTP 200 与 DOM。首轮中断单列，不能归成产品崩溃。|
|S2 阅读|firstscreen-timing.json 的 shortcutLaunchedAt 为空，8957ms 时正文可读、可见 img=0，后来封面可见。waterfall/view.js:18–54 首屏前构造全序，cover-api.js 首轮排程，cover/generator.js:174–264 队列与共享在途，preview/hd.js:149–169 预取和详情分通道。|冷、热各记首可读、首张有效解码、首视口完成、滚动与详情可用时间。比对占位和真实封面、可视队列与预览优先，不能从事后截图倒推秒数。|
|S3 抓取|四轮 done=488，running 37→579，queued 2333→1593。task-drain.js:43–106 按站限制待准入，开始后释放准入计数；engine.js:231–242 还有账号未完成会回队。|按任务追认领、授权、首发、分页、配对、结算与重试，按勾选和站点分开。running 增长不能证明完成或死锁。|
|S4 候选|74 保持不变。startup-discovery.js:245–260 等各轮结束交付人工，:360–377 有重试，candidate-reads.js:32–46 另筛通知。|区分新增、确认、否认、人工就绪、待网络及无证据，结合 #20 查样本读取前后，禁止为降数强绑。|
|S5 下载|completed=8，T5–15 running=1。worker.js→runner.js→transfer.js:118–174 依次有等待授槽、传输及释放，另有校验落盘。|按匿名任务身份对齐三次记录，核字节变化、端口等待、首末块、超时、重试和提交。相同计数本身不证明同一任务卡死。|
|S6 重扫建表|rescan queued 911→766、running 3→148，D/Y/G 对应代次增长1600/688/2，封面+20/+32/+38。engine.js:267–290 批量认领独立重扫。|同时测完成增量、每分钟吞吐、重扫对增量影响，记录勾选/非勾选在建表、发现、抓取、重扫、封面的排队至首发，不凭总量判优先。|
|S7 Y|T10 数据库五分钟发起 8377/8388/8389/8390 为9/94/0/173，T15 全零，各口 idle、queued=81。site-ports.js:55–61 无指定口的同一作业在多个可用口均计数，不能断言有324个不同作业。:76–108 目录并发上限、慢口排序和站点时钟约束分配。|按唯一作业、候选口、指定口、在途目录数、许可等待及子进程状态跟踪。核实有资格、有积压、网络正常且可派时无发起，才归调度。|
|S8 吞吐|interval-window-latest15m.json 多站空窗约62秒，Bilibili 最大300642ms。request-lanes.js 按站口分时钟，R34全站，request-clock.js 按优先级发许可。|同口不同站并行注入积压、429与慢响应，配合239、212现有用例。核所有相邻发起，299/999/1499ms 需核时钟精度，不能自动放行。|
|S9 P 图片|四窗无 image。main.js:190→wiring/site-network.js:29→port-pool.js 授槽 recorder→cover/fetcher.js、preview/hd.js、download/transfer.js→http-get.js:117,249。|新增 212-shared-image-routing.test.mjs 的219用例，空库零行、真实池授权、MockAgent 原图、唯一 P/image/original 成功行。实机另对齐缓存命中、实际传输、流式与预取各自计数；无请求与漏报分开。|
|S10 错误|T10 SKEB 97条4xx、1在途；G/R34 网络错误和 P、MISSKEY 4xx 见孙报告§5。|按响应码、业务端点类别、网络错误、授权、冷却分别取证。4xx 不能直接认定网络故障、站点不可用或作者不存在。|
|S11 CPU|T5/10/15 主线程92/96/98%，T5→10 Python 新建/退出各50。gallery-process.js:49–68,149–160 按平台、出口、来源等复用，验证单开，闲置池24、60s淘汰。|按 PID 和创建时间核 CPU 差分、生命周期、命中及退出原因。采主线程热点和事件循环延迟，与许可空窗、查询、门禁负载对齐，不能由60s近似值判因果。|
|S12 HTTP|孙报告 /api/waterfall 3.1–4.4s，画师面板364–393ms。view.js:18–54 排序、逐卡来源、分页、冻结均在首屏路径。|分段采 SQL/投影/序列化/事件循环排队，记录样本数、冷暖及分位数。routes.js:47–58 分页须用同次 viewId、version、page。不存在的 artist/list、work/list 不作性能样本。|
|S13 测量|T0.json 至 T15.json 实际 12:38:44、12:42:50、12:47:49、12:52:49。T0迟约55s，首段约245s，门禁 CPU/IO 无独立量。|启动立即取基线，固定5/10/15分钟，留每次实际时间和门禁进程树负载，窗口重叠不相加。保留每站每口原始开始、成功、失败、429、耗时和空窗，区分未启用、缺测与零业务。|

**统计纠偏**。build-utilization.mjs 用 ok 除以首末请求跨度推算容量，且把 LOFTER 写成2000ms，漏 NEWGROUNDS。按 docs/site-rate-limits.md:5–15,24 用窗口发起数×间隔/窗口毫秒。独立900000ms记录中 R34 全站594次为66.0%，P Ajax 7911–7916 为52.6%–58.5%，D 合并同口 Ajax 与图片后7907为735次65.3%、7908为734次65.2%。T15 独立300秒窗 R34 216次72%，D 265/249次70.7%/66.4%。不能把独立后采窗口当四轮全程。P 图片1000ms与 Ajax 1600ms分算，除P外按站口合并类型，R34跨口合并排序；未存原始跨类时序不能由分类最小值反推全站间隔。

## 结构与交接

- split-candidate.js:177 的 denied 与普通分支 binding.js 的 denyCandidate 同形，identity/routes.js:47–49 消费 artistId 并透传整个结果。未发现 UI 读取 denied。verify-readers 的 ZERO_READER 保留待修，先核对外响应契约及两条拒绝路径，不能加假读者或改校验器消警。
- 907-restart-force.test.mjs:35 重复 upsertFolder 已去重。startup-samples.js:124 末空行、启动R275.bat:14,33–55,62,83 留产品段，先辨认 CRLF，保留启动脚本编码和执行语义。phase2-full-gate-triage/git-diff-check-real-worktree.log 是旧真实差异，复核须在真实工作树和暂存区分别查，在隔离提交后要与实际基线比较，另列未跟踪文件。export-contract.mjs 输出顶层 stateHolders，旧快照43条见 contract-stateholders-summary.txt；每条查登记与读写，不硬编码为通过阈值。
- ledger/BATCH_PLAN.csv:125–126 的124/125对应 G-CAND-131/132，02 原件 G_CURRENT_EFFECTIVE_CLEAN.json:801–810；06 后发工程决定第7行仍排除V5。stage2-reconcile-report.md:182–183 的“不涉及”仅是旧批次分类。phase2-full-gate/logs/原件核查-copy.log 只证包102文件、38条字节保留、zip_compared=true，source_archive_compared=false、old_implementation_payloads=0。原两RAR非V5清单和逐文件字节比对未证，交矩阵重建核原始交接与后发覆盖，源码依赖排除、锁定功能另验，不访问禁读旧工程、不补空前缀用例。
- 本段未改产品、工具、运行配置、台账、构建物或生产数据。未执行测试、构建、门禁、发布或提交。无本轮 PASS。Group 在隔离副本按 §3 设独立数据目录、回环动态端口和隔离代理，备好本轮同基线静态资源。以下命令从分诊表提取全部失败文件并带三跳过、观测及首次全量，另按原定向报告文件清单回归385项。分开报告产品红、夹具红、环境缺测、现行绿。产品段等待主控接续。

~~~powershell
$base = 'artifacts/B03/circle-y123-20261218'
$cases = Get-Content -Encoding utf8 "$base/report-group-phase2-full-gate-triage.md" | ForEach-Object {
  if ($_ -match '^| d+ | `(tests/[^:]+):') { $Matches[1] }
}
$files = @($cases) + @('tests/integration/library/640-startup-library-scan.test.mjs',
  'tests/integration/platform/504-gallery-verification.test.mjs','tests/unit/platform/port-qualification.test.js',
  'tests/integration/platform/212-shared-image-routing.test.mjs','tests/integration/crawl/617-first-full.test.mjs')
$files = $files | Sort-Object -Unique
node --test --test-concurrency=1 $files
~~~
