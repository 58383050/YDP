# atdan 账号拆分与抓取失败实机排查

2026-12-14，北京时间。HEAD 991ab047f041de21745123b6423198689f0f6920，服务 127.0.0.1:3001，生产库 .data/r275.db。

## 账号拆分

操作前 GET /api/artist-panel?q=atdan 与仓储按 id 升序一致。#65 的 Y #90、D #91、P1 #713 ATDAN- 6662895 保留，目标仅 P2 #723 Criin 4460847。原绑定 manual，尚未全抓，无关联 account_fault、account_check、account_action。原画师下同名别名 #1351 已证伪。

10:47:12 用 DatabaseSync 打开实库，经 createIdentityRepository.transaction（db.js:73 的 BEGIN IMMEDIATE 和嵌套保存点），断言顺序、UID、名称及唯一归属后调用 unbindAccount(723)、setSourceName(65,"P","ATDAN-")、registerArtist、writeBinding、initializeStandardName。事务内深比较保留的三行，确认新标准名、原证据及账号归属。得到 confirmed #921 / 账号 #1583。未调整原勾选，未迁移文件、作品或历史候选。

首次回读发现 manual 绑定仅有 Y 540953 的作品线索，主页为空。经 7911 调用 resolveIdentifyInput 核对真实主页与 fetchUser，返回 strong / Criin / 4460847。第二个事务核对新行未全抓后，经 unbindAccount、mergeEvidence、writeBinding 在 #921 合并原证据和 homepage_link，账号仍为 #1583。GET /api/artist-panel?q=Criin 唯一命中 #921，链接 https://www.pixiv.net/en/users/4460847 。#65 保留 #90、#91、#713。按钮编号依据 SourceButtons.vue:97。

## 网络与通知

首读 257 条 failure，216 条 P 无合资格端口，36 条 timeout、5 条 connection。后续按固定事件上界复核。

### 生产回读及统计口径

13:48 再次以 3001 的 artist-panel?q=atdan、q=Criin 响应，调用 tests/unit/b03/_sfc.mjs 的 loadB03Sfc 和 Vue 实例的 visibleAccounts（mode=row），实得 confirmed #65 [#713 P /users/6662895, #90 Y /artist/show/25093, #91 D /artists/106995]，confirmed #921 [#1583 P /en/users/4460847]。数据库 P 4460847 共一行、一个归属，artist_fetch_scope 中 #921 一行。未更改生产服务进程，已打开的页面可刷新列表。此处验证到组件数据与链接，未以截图代替。

GET /api/notifications 10:47 附近有 158 张 B04、合计 266 次，13:48:08 为 615 张、合计 952 次。卡片聚合、重试和滚动期间新事件使这些数不等于失败任务数。数据库下列固定快照取到事件 #11409（13:44:16），共 944 次、632 个任务、613 位画师。没有 http_* 或字面 no_port，实际键是 no_eligible_port。

|来源|reason|次数|去重任务|
|---|---|---:|---:|
|P|profile_all_failed:no_eligible_port|773|562|
|P|profile_all_failed:timeout|8|7|
|P|profile_all_failed:connection|1|1|
|Y|posts_failed:timeout|81|78|
|Y|posts_failed:read_failed|3|3|
|D|posts_failed:timeout|53|53|
|早期未记来源|posts_failed:timeout|20|20|
|早期未记来源|posts_failed:connection|5|5|

~~~sql
SELECT json_extract(detail_json,'$.source'),json_extract(detail_json,'$.reason'),
       count(*),count(DISTINCT task_id)
FROM crawl_task_event WHERE kind='failure' AND id<=11409 GROUP BY 1,2;
SELECT port,outcome,json_extract(detail_json,'$.error'),count(*)
FROM port_observation WHERE kind='request' AND ts BETWEEN 1797215912000 AND 1797227056000
GROUP BY 1,2,3;
~~~

10:38:32 至 13:44:16，request 观测按尝试计。7907 成功 10844、超时 183。8377 成功 10249、超时 115、读失败 5。7911 成功 740、超时 11、连接失败 1。7915 成功 100、超时 5、连接失败 1。成功按端口观测的 ok 计。历史 7911 的 825 条 unknown error 位于前一晚 20:20:03 至当天 00:26:13，status 为空，不能据此归为本次代理连接失败。出口探测、HTTP 尝试、任务失败分别统计，不能相加。

### 真实链路

使用项目 httpGet，egress 取 auxiliaryEgressOf('Y'/'D') 或 {kind:'port',port}，5000ms，无登录信息。Y /post.json?tags=atdan&limit=1 经 8377 返回 200 数组 1 项，1362ms。D /posts.json 同参数经 7907 返回 200 数组 1 项，559ms。P /ajax/user/6662895/profile/all 经 7911–7915 分别 587、431、346、367、842ms，均 200 且有 illusts、manga、novels。检查进程存在 HTTP_PROXY、HTTPS_PROXY、NO_PROXY，http-get.js 的 dispatcherFor 仅在缺省 egress 时选择环境代理。未读取或改写其他进程的环境。没有证据支持把三站大面积失败归因于端口填错或系统代理冲突。

7911–7918 均能 TCP 连接，按生产 freshProxy、8000ms 经 api.ipify.org 实测 8 个 200、8 个不同有效公网出口。Clash 只读 groups 返回固定口 1 个选项，另七口各 103 个。measureActiveNodes 当次取得 6 个独立样本，隔离内核单独启动返回 ready 7。端口账号接口 7911–7915 为 bound，依次 valid、valid、valid、unknown、valid。7916–7918 未配置账号。13:48 仪表盘全口 unique，前四口 idle，7915 running，后三口 pending。出口互异不等于全部会话合格。

### 原因与证据边界

P 无合资格端口占 773/944（81.9%）。engine.js:50 经授权选账号，record-fetcher.js:84 将请求链错误传回。request-chain.js:15 无匹配口时 tried 为空，未向目录发 HTTP 请求。10:38:54 首轮仅固定口登记，七口 network no_unique_candidate，到 10:51:29 前累计 278 次无口，P 请求 0 次。其后至 13:37:32 连续 14 轮 8/8 出口通过，仍出现 495 次无口。11:38:50 这轮有 56 次无口、P 请求为零。现网恢复早于本次源码改动，不能算补丁效果。

port-observer.js 在分配结果缺项时统一记 no_unique_candidate。固定口预探没有拿到有效 IP、优选异常返回空表、候选不足均能走到这里。首轮未留预探原始错误和逐口资格失败项，无法从这条记录反推出唯一触发点，也不能把所有 773 次归于重排。固定口最后登记成功与预探失败可以同时发生，两者分别发请求。实测和下列红态确认了可导致成批无口的路径。

## 测试先行与实现

1. seq 239，tests/integration/platform/239-pixiv-refresh.test.mjs:152。原定时轮在 setExitMapping(null) 后立即失去资格，readyPixivAuthorization 只等待 startupPorts，返回旧账号 a，断言期望新合格账号 b。src/server/platform/authorization.js:67 改为启动和定时共享当轮 Promise，仍有合格口可直接选用，无合格口且正在重排才等待核验。真正无口仍按原规则挂失败，未去除通知。
2. seq 239，同一用例文件:180。固定口首个回显超时，原程序向排选传入 null，期望 8.8.8.8。src/server/crawl/port-observer.js:237 复用 isLineFault 识别线路故障。[选择] 只在同口补一次预探，避免一次瞬断使全池无从排重。相比等待十分钟新一轮，最多增加一次 8 秒探测；持续失败仍不选，429 不补探，保留切换后的正式复验。
3. seq 239，tests/unit/platform/239-pixiv-node-probe.test.mjs:55。旧工厂只认现场配置，为确保红测不改真实选择器，测试进程指定不存在的 R275_CLASH_RUNTIME_FILE，复验实得 []、期望 [[7912,8.8.8.8]]。原实现的外层 catch 将整个扫描结果清空。src/server/platform/pixiv-node-probe.js:52,68 注入运行时和隔离内核，隔离探测报错只舍弃该部分，保留同轮已测的在用节点，仍经过排重、正式口复核与资格校验。不复用历史 IP，不给未测节点发资格。
4. seq 1098，tests/integration/platform/1098-cookie-import-egress.test.mjs:231。原资格校验硬连 httpGet，测试注入收到 []，并使用协议默认 5000ms。src/server/platform/accounts/login.js:317 改用登录域既有 request 和 ACCOUNT_SESSION_TIMEOUT_MS，实得 15000ms、指定 7911。未延长目录或 Y/D 全局超时，未改授权、冷却或限流行为。
5. seq 835/946，扩大回归第一轮 871 项，869 过、1 跳过、1 失败。refresh-challenge.test.js:46 的 200+challenge 期望 uncertain 实得 ok，单独复跑同样失败，进程内 NO_PROXY=* 对照 3/3 过。tests/integration/b12/_identify-harness.js:15 在 mockEgress 生命周期内隔离环境代理并还原，防止显式代理 dispatcher 绕开禁止外联的 MockAgent。未修改实机环境变量和产品网络路由。

## 验证

前三项涉及的集成文件（239-pixiv-refresh 与 1098-cookie-import-egress）红态 3 fail，改后 16/16 通过。扩展回归命令如下。

~~~powershell
node --test --test-concurrency=3 "tests/integration/platform/*.test.*" "tests/unit/platform/*.test.*" "tests/integration/crawl/*.test.*" "tests/unit/crawl/*.test.*" "tests/integration/identity/*.test.*" "tests/unit/identity/*.test.*" "tests/integration/b12/83[15]-*.test.mjs" tests/integration/b12/946-profile-homepage.test.mjs tests/unit/b03/119-source-button-order.test.mjs
~~~

需求包改前改后 PASS_PACKAGE_CHECKS_ONLY，verify-batch-plan 末行 PASS V1–V7，verify-schedule 为 PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table 对 B02、B03、B04、B12 均 PASS，verify-readers 为 PASS ZERO-READER keys=2227。src、tests 按钩子扩展名统计 CODE_COUNT=0，原始全文件超过 20000 字节仍有 103 件（101 PNG、pinyin-table.json、tag-cn.json）。本轮最大改动文件 login.js 17861 B。git -c core.whitespace=cr-at-eol diff --check 限本轮文件无输出。

工具 export-contract.mjs --seqs 119,239,835,946,1098 --out 临时文件，SNAPSHOT modules=541 seq=405/5 missing=0 state=33，SHA256 FAD7D8389ABA2ED30C609ECA316BA717F12C41EE05CCDA007E9789F45ED3C56C。临时文件已清理，未覆盖项目既有快照。未改终局矩阵或他人并行修改的 UI 文件。

上述扩大回归实得 tests 900 / pass 899 / fail 0 / cancelled 0 / skipped 1 / duration_ms 120987.8015。覆盖 platform、crawl、identity 的单元及集成目录、相关 B12 识别夹具消费方与 119 按钮。未跑全仓或发起独立审核。生产进程仍有任务执行，未强制重启、未清通知或批量重试。绑定已在生产持久化，代码需服务下次加载后才能以新一轮观测判实际改善。未提交或推送。

## 第 2—5 项逐条自证

2. 模块化。身份写入只经 identity 公共函数和仓储事务，面板沿用现有组件。移除出口观测则预探一并失效，移除节点优选则隔离扫描合并失效，移除授权则重排等待失效，移除登录则会话预算传递失效。通过函数注入组合，没有新增继承、模块级可变状态或直接访问池内部字段。测试夹具只在用例内管理代理环境并恢复。
3. 禁止补丁套补丁。按既有职责修改四个产品文件，继续使用原排重、端口复核、授权、故障分类与会话协议；未新建替代代理链、数据迁移或 UI 覆写。
4. 不给不存在的情况加判定。线路超时、隔离内核失败、重排撤销资格、代理抢占测试请求均有反例。新注入参数由测试实际消费。真实无口仍失败，未将 TCP、主页 200 或出口独立当作授权成功。
5. 修改空间。会话预算只引用原常量，重排等待复用同一刷新过程，绑定证据由现有合并函数处理。节点排名和账号判定仍各有单一实现，外站变更无需同步修改面板或任务通知。
