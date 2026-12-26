# P 站常驻传输、首轮资料可见性与主线程让行

2026-12-16，执行席自测。工作区基于 d2cd7bd，Windows、Node v24.21.0、Python 3.10.3。以下证据文件均在 artifacts/closing-final/。本次没有更改 grill 终态、生产库或生产进程，尚未独立审核、提交或推送。

## 现场与线索核验

- 运行中的旧版在 3001 端口并行 GET，读完整个正文后 health 为 200、9,208 ms，dashboard/ports 为 200、9,213 ms、296,745 个文本字符。两个请求一起延迟说明只减小端口响应不能解释全部阻塞。没有把约 211 KB、单口 40 成功/5 分钟或每次 9.5 秒视为已复测结果。
- 旧版 extractGallery 在每次调用中 spawn、关闭 stdin 并等进程退出。P 有凭据的 AJAX 经 pixiv.js、galleryGet、http-get.js、galleryResponse 到达该处。无凭据目录提取、账号验证及二进制传输继续独立执行，避免跨任务复用提取器状态。group 提到的 10 秒来自 adapters/pixiv.js:53，换口选择在 port-pool.js:391，request-chain.js 先释放原口才申请备用口。真正浪费的是重复冷启动和明明有可发出口却在第一个备用口排队。没有放宽慢批上限、缩短外站超时或对 429 换口。
- 只读查询 artist_profile_sync 和按 site,generation 分组的 artist_profile，D/G/R34 均为 generation=0、refreshed=0，第 1 代分别有 411,200、763、101 条。旧查询按同步代号等值联接，currentOnly 还要求新鲜时间，两处都排除了首轮。查询计划核对显示名称和账号命中 profile_lookup，链接按站、代、UID 和类型走主键索引。
- runner 旧代码先穷举必要对，再逐对重读整轮页集。历史复用也要生成全部待办，聚类读取大量不匹配行。生产库当次共有 333,033 条配对，画师 497 有 59,670 条，其中 226 条匹配。admitted-pages 逐作品同步取来源和版本。端口聚合在 portsView 和 classifySwitch，同一全量链表重复按口分组，详情 events 还要完整序列化。原线索所列端口行号在当前版本对应出口探测逻辑。

## 逐项实现与证据

| seq / 归属 | 实现位置 | 可运行证据 |
|---|---|---|
| 594 / B02 | src/server/platform/gallery-process.js:15、:58、:86，gallery-worker.py:243、:316，http-get.js:45 | tests/integration/platform/594-persistent-transport.test.mjs，同源同凭据复用连接、切换凭据隔离、超时重建、换节点淘汰 |
| 92 / B02 | src/server/platform/port-pool.js:391、request-chain.js:52 | tests/unit/platform/92-retry-capacity.test.mjs，优先可立即授权的同账号异出口，均忙时保留原顺序排队 |
| 93 / B02 | src/server/platform/limits.js:26、port-pool.js:164 | tests/unit/platform/port-pool-slots.test.js，慢批 2 重叠、1.6 秒起始间隔、常规 3 在途 |
| 25 / B05 | src/server/identity/profile-cache.js:91、:120、:165，profile-discovery.js:111 | tests/integration/identity/25-partial-profiles.test.mjs，三站首轮名称、账号和反查链接，D 下一页 429 仍能确认上一页的 P 关联 |
| 683 / B05 | src/server/waterfall/admitted-pages.js:16、:60，similarity/admission.js:36，similarity/round-store.js:100 | tests/unit/similarity/683-cooperative-scan.test.mjs，分段与同步结果相同、每对只读轮状态、全复用仍让行 |
| 685 / B05 | src/server/similarity/pairing.js:67、pair-store.js:42 | tests/unit/similarity/685-paged-history.test.mjs，逐页读取与完整读取等价、聚类只取 match |
| 687 / B05 | src/server/similarity/runner.js:53、:87 | tests/unit/similarity/687-resume-drive.test.js，恢复后无需重开页面或重选即可完成 |
| 221 / B04 | src/server/crawl/port-observer.js:326、port-observer-query.js:126、routes.js:13，src/server/http.js:37 | tests/integration/crawl/221-port-compression.test.mjs，3,000 条事件无损传输，gzip 禁用时原样返回，16 个并发读取共享一次快照，后续重取 |

## 红绿与性能

- astra-persistent-red.log 记录首批 7 项全部失败。追加换节点用例曾复用同一远端端口 9531，全复用轮在 I/O 执行前结束，16 个并发读取产生不同快照，历史读取报 facts.next is not a function。分页测试初版把 1 与 10 的规范化顺序写反，已改为和原完整读取的双端键逐项比较。
- node --test --test-concurrency=3 tests/integration/platform/594-persistent* tests/integration/identity/25-partial* tests/unit/platform/92-retry* tests/unit/similarity/683-coop* tests/unit/similarity/685-paged* tests/integration/crawl/221-port-com* tests/unit/similarity/687-resume* tests/unit/platform/port-pool-slots.test.js，astra-persistent-green.log 为 18/18，0 失败、0 跳过。
- node artifacts/closing-final/astra-persistent-transport.mjs 使用本机 HTTP 代理、真实 Python 与 gallery_dl，18 种测试凭据并发。冷启动 2,960–3,719 ms，热请求 12–15 ms，两个阶段累计均为 18 条 TCP 连接。单口慢批 8/8 成功，服务端相邻到达间隔依次为 1613、1610、1614、1603、1602、1613、1611 ms。验证了调度与传输开销，不代表真实 P 站 5 分钟成功数。
- node artifacts/closing-final/astra-persistent-replay.mjs 只读附加现场库并复制六表至内存，103,292 条历史观测外注入 1,800 条请求。画师 293 的 451 页同步读取 10.04 ms。17 路各 4 次准入，30,600 次配对，health 和 dashboard/ports 各 12 次并包含首请求，分别为 3–38 ms、36–116 ms。端口 JSON 330,146 B，gzip 7,829 B。真实 HTTP handler 与面板路由，health 使用与 http/routes.js:171 同形的简单响应，配对执行器只计数。详见 astra-persistent-replay.log。
- node artifacts/closing-final/astra-persistent-history.mjs 在内存副本重放画师 497，完整同步读历史需 142 ms。新轮 422 页，已有 59,670 对，另有 29,161 对仅计数，合计 88,831 对，与 422×421/2 相等。1,493 次事件循环探针，间隔 p95 为 1.73 ms、最大 23.32 ms。详见 astra-persistent-history.log。

## 最终门禁

- node --test --test-concurrency=5 --test-reporter=spec --test-reporter-destination=artifacts/closing-final/astra-persistent-final-all.log，退出 0，3,774 项、3,772 通过、0 失败、0 取消、2 跳过，323,370.6917 ms。跳过的是 504 真实 X Cookie、r5 B1 本机候选口全被占用时无法构造监听失败。此前运行的 astra-persistent-all.log 为中间版本，未作为最终计数。
- Windows 上 seq 80 的 npm 恢复模式用例完成断言后，清理子进程阻塞。两轮均核对监听 PID 与 /api/health 的 db_corrupt 和本轮临时库目录后，仅手动结束测试子进程。首轮 14753 / PID 48332 / r275-jxl-npm-SX0z28，最终轮 11509 / PID 67376 / r275-jxl-npm-HcIfe4。最终日志第 2224 行用例通过，未改原断言。
- python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip 返回 PASS_PACKAGE_CHECKS_ONLY，102 文件、536 G。node tools/verify-batch-plan.mjs 返回 PASS V1–V7。node tools/verify-schedule.mjs 返回 PASS SCHEDULE（55 项 / 1120 条 / 后发 19）。node tools/verify-batch-table.mjs 分别传 B02、B03、B04、B05，均为 PASS BATCH-TABLE。node tools/verify-readers.mjs 返回 PASS ZERO-READER keys=2353。
- node tools/export-contract.mjs --seqs 25,92,93,221,594,683,685,687 --out artifacts/closing-final/astra-persistent-contract.json 返回 modules=566 seq=425/8 missing=0 state=37。git diff --check -- src tests 无输出。
- Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000 按扩展名分组，101 个 PNG、2 个 JSON，均是改动前已存在的非代码资源。钩子代码类型加 Python 的 CODE_COUNT=0，最大代码文件 19,926 B。
- 独立审核与发布后才有新进程的生产指标。T+5、T+10、T+15 实机核查尚未执行，回环及内存库回放不能证明公网单口成功率或生产接口的长期尾延迟。

## 工程判据

- 2 模块化。平台传输持有会话，出口管理只调用退役接口。身份缓存决定可见代，发现层合并复核。准入页用同一个生成器提供同步快照与分段读取，配对店只出事实，runner 控制让行。端口聚合、HTTP 压缩分层。未新增 extends。gallery-transport 已在代码和 astra-persistent-contract.json 中登记。
- 3 单一实现。P AJAX 继续经原有端口授权和 HTTP 调度，常驻 Python 请求关闭重复的请求间休眠。会话按解释器、配置路径、代理、请求头、认证与目标源的摘要隔离，每次还原初始化 Cookie。复核沿用原仲裁，不迁移或重写已有代号，Y 与后续换代保留已有完成和新鲜度语义。
- 4 实际调用。新增的分段读取由生产准入调用，代理退役由 retirePortAgent 调用，端口聚合索引由 portsView 使用。断流、超时、凭据切换和冷却都有真实处理路径。码表与用例归属快照 missing=0。
- 5 修改空间。[选择] P 非二进制传输池按既有候选口数乘常规并发计算容量，60 秒空闲退出，替代无界保活。每 32 项准入或执行让行，历史按 256 条分块，避免整轮同步构造。面板选择同轮合并和协商压缩，避免截断事件或跨轮复用过期观测。首轮提交后合并待确认复核，正在运行时只登记一次后续扫描，避免每页堆积一次全量任务。
