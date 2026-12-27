# 7913、7914 重复出口与动态优选实机记录

2026-12-13，上海时间。执行范围为 seq 239，关联 92、1083、1098。真实选择组已重排，自动周期已接入源码。PID 48560 没有重启，仍按旧逻辑运行，周期刷新尚未在该常驻进程生效。没有修改生产数据库。

## 现场与原因

22:40 左右通过 Get-Process、netstat -ano 查到 verge-mihomo PID 15940 监听 127.0.0.1 的 7911–7918 和 9097，Node PID 48560 自 22:03:40 监听 3001。GET / 和 GET /api/dashboard/ports 均为 200。通过项目 clashRuntime().controller.groups() 读取运行控制器 GET /proxies。七组均为 Selector，all 各 103 项，去重后各 103 项、并集 103 项，顺序一致。JSON 数组 SHA-256 前 16 位均为 0836de7f1b8cbb70。7911 单选，节点别名 node-154722b7f14eac2b，出口 136.0.5.187。

服务视图中 7913 为 node-3dbedd6e972beb4c，7914 为 node-092f0443ad34a333 且 pending。控制器两口实际均为索引 13。httpGet 经各正式口使用 freshProxy 独立连接请求 https://api.ipify.org，实测两口同 IP。服务视图保留了旧观测。现有证据无法确定最初是谁选中了重复节点。

原调用链从 src/server/main.js:310 注入 createPixivPreference，经 wiring/startup-jobs.js:75 → platform/authorization.js:67 → crawl/port-observer.js:205 → platform/pixiv-node-probe.js:60 → platform/pixiv-node-ranking.js:14。旧代码只在启动时已有端口凭据才跑一次全组；绑定变化走单口观测。network-health.js 负责普通代理线路按需验证，没有 Pixiv 端口刷新任务。旧排名已按 IP 分组，但仅取一次，正式口漂移后在排名结束才回滚，没有同轮补位。Clash 的 all 保存原始来源，全量代表池只存在当轮进程内。

## 真实控制器变更与复查

隔离内核从本地 provider 缓存加载 109 项，按正式组 103 项名单扫描，首次私有口有效组合样本 0。七条私有监听均能读回所选节点，但 Pixiv 图标与回显请求报 connection；同节点正式口两请求均 200。当前执行环境限制出网，未证实具体网络层原因，不能据此判 103 项离线。未更新订阅，临时内核已退出。

先核对 7914 无在途记录、原选择未变，把重复的 7914 调至服务此前验证过且当前无人使用的索引 57，复核 Pixiv 图标 HTTP 200、正文长度 9622，八口出口互异后保留。随后在独立 Node 进程中用 openDatabase(':memory:')、createCrawlRepository、createPortPool、createPortObserver、createPixivPreference 和真实控制器调用 observeExits()。正式选择前复查服务七口均无在途记录。独立进程不能锁住旧服务。该轮实际输出为：

    Pixiv 节点优选 { candidates: 103, measured: 7, unique: 7 }
    plan 7
    7911–7918 registered=true（8/8）

七个有效样本来自现用节点，另外 96 项无有效组合样本。以 Pixiv 同源 /favicon.ico 完整 GET 耗时衡量延迟，未做账号登录或图片吞吐验收。只可认定为本轮有效样本内的排序。实机轮之后又增加了登记前节点复读和取消扫描保护，由集成测试复核。

|端口|原 now 零基索引|原出口|优选后索引|优选后节点别名|22:47 实机登记|22:49:47 新连接复查|
|---|---:|---|---:|---|---|---|
|7912|53|54.249.253.61|58|node-1ae5d10479e60f31|52.193.156.122|52.193.156.122|
|7913|13|13.115.79.11|13|node-5309719b120ed632|13.115.79.11|13.115.79.11|
|7914|13|13.115.79.11|52|node-9cba3707161068fb|13.192.69.92|57.182.99.31|
|7915|31|134.195.101.74|60|node-fd9ffa2874368765|3.115.7.192|3.115.7.192|
|7916|60|3.115.7.192|57|node-3dbedd6e972beb4c|52.193.96.208|52.193.96.208|
|7917|58|52.193.156.122|53|node-1dbe45ed22694bc6|13.231.190.53|54.249.253.61|
|7918|52|57.182.99.31|31|node-d53723183ac7a856|134.195.101.74|134.195.101.74|

复查输出 stable true unique 8。7914、7917 的出口随连接变化，节点别名保持不变。周期观测只能证明采样时互异。正常重启会触发观测落库和其他启动任务，因此没有重启、热注入或另起常驻服务；面板可能仍显示旧值。

## 七组共用的完整 all 名单

以下为控制器原顺序，使用项目 nodeAlias 脱敏，索引从 0 起。

0 node-d95cb70e722f755d · 1 node-b9f8d943d94acb0a · 2 node-406d67f9a83ed8fc · 3 node-67bb9464e432e3f0 · 4 node-17fb6c9f5c6c156f · 5 node-74287555fd0aeb99 · 6 node-5e55d9ea5f0569ba · 7 node-ca39f993f9de517d · 8 node-69273c1e052382d0 · 9 node-5120d527209cde05 · 10 node-cd388b906ec9ecce · 11 node-860dcc32f30e1b6f · 12 node-92c83a8f324a94da · 13 node-5309719b120ed632 · 14 node-0ba1234b0434eb12 · 15 node-c61c8dbe40b4983e · 16 node-81f1a3b7e79d05c8 · 17 node-b06188186120571a · 18 node-b1a438abb5125ed4 · 19 node-b01d9a9b24bf3c53 · 20 node-40cc7bcccfa5ba57 · 21 node-f9719e68078c503e · 22 node-1d63fb890422e8c5 · 23 node-08f6de0311ef47ec · 24 node-09dbe7f0b48d8399 · 25 node-37229117ca37e20b · 26 node-45223272a7292fa8 · 27 node-c4711b68ed93875d · 28 node-472cbcf8459e8fb2 · 29 node-fe13f60abbafe76d · 30 node-5b09d24277676cc5 · 31 node-d53723183ac7a856 · 32 node-331c79ae6ce8ec64 · 33 node-24e0756bb8e2944a · 34 node-d18694fff8645cbe · 35 node-9af6a11324bbb6f5 · 36 node-8148cf8d322d46da · 37 node-d84796066bc97df7 · 38 node-8aa0e6f1c33949d4 · 39 node-8617835818b14942 · 40 node-b37f31ca6654378f · 41 node-ab4342f95e6cbc27 · 42 node-4ece70313deb0644 · 43 node-7ba1f2e9b2509cfb · 44 node-7dbce4e07ce0d351 · 45 node-45fb48b7dfd75f36 · 46 node-e0da94b98257b1e1 · 47 node-751a3acbb7800228 · 48 node-516a58b05829c8a5 · 49 node-42862caceaa41539 · 50 node-7ae17c8e530fae05 · 51 node-56f459a2b29b876b · 52 node-9cba3707161068fb · 53 node-1dbe45ed22694bc6 · 54 node-6c1017017b942a42 · 55 node-e6f5968d8e0c3a4d · 56 node-4ff861b87ca229f0 · 57 node-3dbedd6e972beb4c · 58 node-1ae5d10479e60f31 · 59 node-092f0443ad34a333 · 60 node-fd9ffa2874368765 · 61 node-19ef6f590d379a62 · 62 node-2c8b1cddfd06fc7a · 63 node-1fecb77271194001 · 64 node-ef5a059238ef1cba · 65 node-69a7a8403dd5f193 · 66 node-b37767ad8c183c14 · 67 node-7055c4eb42c90198 · 68 node-9ee8a4848166d5db · 69 node-b22fabd50c4d6b67 · 70 node-45fdfc7bbc9d72ad · 71 node-5fcc23804313048b · 72 node-7a51777545eb246d · 73 node-4db324b8bc17bfce · 74 node-9ec24c8f8db815d7 · 75 node-63349f5b909cf7fe · 76 node-31d2dff111d5891a · 77 node-810aab78ca1ee022 · 78 node-767205119f0f67d5 · 79 node-909a60ce38df00f7 · 80 node-41e92648a27fafc1 · 81 node-8fe7777e97b5c554 · 82 node-ec366642d19e18d1 · 83 node-9912ef139a3fd98c · 84 node-a4709fa4eb8bda69 · 85 node-eb2dc1f56bcf3755 · 86 node-1f8d29c82fab80b4 · 87 node-38441f218a11cb9b · 88 node-8c2621a53cbb7498 · 89 node-9effdd1792adf269 · 90 node-bc7b66ffe986489c · 91 node-127168fa326f73a4 · 92 node-41b7bc1d83c7ddac · 93 node-2389e45c0ab2af88 · 94 node-04fb0579c53b4a66 · 95 node-1e98afa25f532312 · 96 node-c470e61d968de5a8 · 97 node-d8fca8ca880380d3 · 98 node-c17ffc4feb6dba83 · 99 node-33fd10817f8133d0 · 100 node-f96fe33882995902 · 101 node-e82d4a6aec22c6e6 · 102 node-0654746c415c8c77

## 实现与可运行证据

- [选择] 按工作区已有 239-pixiv-refresh 测试的 600000 ms 约定，上轮观测及资格核验结束十分钟后再运行。相比固定间隔，长扫描不会重叠。main.js:428–432 随服务关闭取消，authorization.js:67–86 每轮重新读取绑定，无账号不测。未新增常驻进程。
- platform/pixiv-node-ranking.js:4–54 以 IP 为键取最短延迟，排除 7911，代表池升序取用。每轮记录候选、有效样本和代表数量。失败回读并有条件恢复原选择，再用同轮剩余代表。全部固定单选时仍观测叶节点和出口。没有可用代表的动态口不登记。
- crawl/port-observer.js:205 起先保留旧资格完成扫描，切换前撤销授槽，platform/port-pool.js:446 读取 Ajax 和图片占用。[选择] 等待上限沿用单次探测 8 秒，仍忙则跳过该口，避免无限等待。platform/http-get.js:43 淘汰旧代理连接池。正式口前后读叶别名并核验 IP，最终登记前再读节点。外部改选不覆盖。
- 工作区已有未跟踪 tests/integration/platform/239-pixiv-refresh.test.mjs，修改前 node --test 该文件 3 项全红，第二轮未触发、漂移结果 a/b/c 而非 a/c/d、缺少 hasInFlight。保留三项并增加定时轮全池换序和外部改选两项，后者先复现错误登记再修复。最终该文件 5/5。tests/unit/platform/239-pixiv-node-ranking.test.mjs 覆盖同 IP 最快和七口顺序，tests/integration/platform/239-clash-probe-kernel.test.mjs 覆盖真实隔离内核本地上游切换。
- 扩围首轮 517 项中 6 失败。4 项固定组场景补齐 1098-catalog-start.test.mjs 的 GET /proxies 夹具并修正单选观测，1 项 port-pool-switch.test.js 同步实际查询接口。另 1 项 835 的 MockAgent 被环境代理绕开，仅在测试进程指定 NO_PROXY 使模拟请求回到测试分发器。最终相关回归如下，未跑全仓，未改其他并行任务的文件。

~~~powershell
$env:NO_PROXY='127.0.0.1,localhost,www.pixiv.net'
node --test --test-concurrency=4 "tests/unit/platform/**/*.test.*" "tests/integration/platform/**/*.test.*" "tests/integration/crawl/**/*.test.*" "tests/integration/identity/*startup*.test.*"
# tests 518 / pass 517 / fail 0 / skipped 1 / exit 0
node tools/export-contract.mjs --seqs 239 --out "$env:TEMP/r275-791314-$PID.json"
# SNAPSHOT modules=533 seq=384/1 missing=0 state=33
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
# PASS_PACKAGE_CHECKS_ONLY，zip_compared=true
node tools/verify-batch-plan.mjs     # PASS V1–V7
node tools/verify-schedule.mjs       # PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04 # PASS BATCH-TABLE B04
node tools/verify-readers.mjs        # PASS ZERO-READER keys=2185
# src、tests 递归按钩子代码后缀筛选 Length > 20000，CODE_COUNT=0
~~~

## 第 2–5 项自证

2. 模块化。生命周期由组合根传入，授权层调度，排名只决定代表及选择，观测层掌握出口事实，池和传输层分别持有槽位和连接。调用导出接口，无新增继承或模块级可变状态。代码超限 0。
3. 禁止补丁套补丁。启动和定时共用 observeExits 与 preferPixivNodes，沿用原资格登记和唯一 IP 排名函数。现场单次恢复未写入产品逻辑。
4. 禁止无对象判定。hasInFlight 和 retirePortAgent 均由切换前流程消费，复读保护有外部改选失败用例，取消信号由真实 server.close 驱动。
5. 修改空间。周期只在授权调度处定义，候选来自现有 LIMITS 和控制器，代表规则只在 representatives，未复制 provider 配置或持久化第二份排名。