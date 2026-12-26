# 7911 网络错误实机核查与修复

2026-12-14 北京时间 00:19 起，工作区基线 59a2eb1fcf72a60c5ee8d488a6b6d05b241118c1。执行席修复及相关回归通过，生产进程未重启。未修改生产数据库，未改历史计数。

## 实机与现场证据

- netstat -ano 显示 127.0.0.1:3001 由 node PID 49620 监听（00:11:43 启动），7911 由 verge-mihomo PID 15940 监听，两者有 ESTABLISHED 连接。
- 00:19:45，curl.exe --noproxy "*" http://127.0.0.1:3001/api/platform/ports 返回 200，7911 为 P，已绑定。GET /api/dashboard/ports 返回 200，7911 为 idle、unique、nodeStale=false。当前窗口网络错误 0，上次可靠窗口 11，本轮 299，最近 AJAX catalog 事件 status=null、error=unknown error，节点与 Pixiv 均 unreachable。
- Edge 实际打开 http://127.0.0.1:3001/#/dashboard，仅放行同源 GET。00:24 展开 port-card-head-7911，显示登录有效、运行中、出口独立、不可连接 · 不可连接、最近错误 unknown error。近五分钟网络错误 1，详情本轮 300。最近观测 00:20:28。两次采样间新增一条，时间窗与本轮累计口径不同。显示位置为 src/web/dashboard/PortCard.vue:63、PortCardDetail.vue:14、PortCardStatus.vue:61。
- node:sqlite DatabaseSync('.data/r275.db',{readOnly:true}) 对该口最新 collectionId 按 kind、outcome、status、detail_json 的 category 和 error 分组。出口检查 ok 1 条，catalog 请求 300 条全部 network_error、NULL、unknown error，时间戳 1797178394328 至 1797178828186。旧记录没有保留真实状态，不能据此反推 300 次都成功。

## 经 7911 实测与同链复现

curl 的 CONNECT 返回 200，随后本机 Schannel 报 SEC_E_NO_CREDENTIALS，未得到源站响应。改用项目 Node v24.21.0 的 httpGet，显式 egress={kind:'port',port:7911}，保留证书验证，不读取生产 Cookie。8 秒探测下首页 https://www.pixiv.net/ 返回 403（912 ms），verifyLine 另测为 wrong_endpoint、lineFault=false。https://www.pixiv.net/ajax/user/11/profile/all 返回 200（386 ms），verifyLine 为 ok、lineFault=false。首页结果不代表目录接口状态。

复现方式为独立 Node 进程创建内存库、真实 createCrawlRepository 与 createPortObserver，pool.run 固定将 7911 传给请求函数。createRecordFetcher 调用真实 createPixivClient().fetchProfileAll，fetchAccountRecords('P','11',null,{onCatalog}) 在回调处停止，避免继续下载作品。用 node:diagnostics_channel 的 undici:client:connected 与 undici:request:headers 核对传输，随后读取 observe.portsView().pixiv[0]。未向运行中服务提交任务。

|同一目录接口|源站 HTTP|收到响应头 ms|完整取数 ms|内存卡片本轮成功 / 网络错误|节点 / Pixiv|
|---|---|---|---|---|---|
|修复前|200、200|701、244|819、313|0 / 2|unreachable / unreachable|
|修复后|200、200|691、255|817、301|2 / 0|reachable / ok|

两轮 TLSv1.3，authorized=true，TLS_AES_256_GCM_SHA384。修后两次 Content-Type 均为 application/json; charset=utf-8，Server 为 cloudflare，无 Retry-After。四次目录取数均未触发适配器 10 秒超时。修前两次适配器均为 true、ok、status undefined，观测却均为 null、unknown error。修后观测均为 200、错误摘要为空。此次实测证明误报可稳定复现，未评估节点长期可用率。

## 原因和修复边界

src/server/platform/adapters/pixiv.js:81–85 的目录结果只交付业务字段，详情与分页也会精简结果。原启动查新和抓取在适配器返回后才调用 done。src/server/crawl/port-observer.js:132、143 将缺状态的结果记为 network_error 和 unknown error，port-observer-query.js:203 据最近事件显示双不可达。network-health.js:15、request-chain.js:41 按业务 outcome 决定线路故障与换口，观测误报本身不会触发该换口分支。没有发现需要调整超时的证据。

[选择] 采用 src/server/platform/request-chain.js:2 的 runObserved，每条池链创建一次记录器，由 refresh.js:83 和 works/record-fetcher.js:58、60、77 共用。通过 egress 交给已有 http-get.js:82、88 逐次记录原始响应。另一种做法需在每个适配器业务返回分支复制状态、传输失败和响应头，容易再次遗漏。本次未改适配器契约、健康判据、冷却、资格、重试或前端。port-observer.js 仅更正参数注释。

## 可运行证据

- seq 221、226 的 node --test tests/integration/platform/221-pixiv-http-observation.test.mjs 在实现前 2 fail，实际 [null, network_error]，期望 [200, ok]。修后 2 pass。第 33 行验证启动查新及卡片可达，第 50 行验证目录、分页、详情、403、429、503、断连的顺序、次数和错误摘要。
- 首轮相关回归 557 项，551 pass、5 fail、1 skipped。4 项 seq 239 的本地夹具替换整个 egress，丢了端口及记录器。tests/integration/crawl/1098-catalog-start.test.mjs:134 改为只替换 kind，保留原断言。另一项 835/946⑤ 的 MockAgent 在环境代理下得到 ok，测试进程将 www.pixiv.net 加入 NO_PROXY 后 refresh-challenge.test.js 3/3 通过。未改系统代理或生产配置。
- 复跑下列 PowerShell 命令，121 文件，557 tests / 556 pass / 0 fail / 1 skipped，exit=0。范围为相关回归，未跑全仓。

```powershell
$env:NO_PROXY="$env:NO_PROXY,www.pixiv.net"
$cases=rg --files tests | Where-Object {$_ -match '\.test\.(mjs|js)$' -and ($_ -match '\\(platform|crawl)\\|record-fetcher|port-observer|port-card|port-monitor|reauth-resume')}
node --test --test-concurrency=4 $cases
```

- 改前、改后均执行 AGENTS §6。核查R275.py --zip 返回 PASS_PACKAGE_CHECKS_ONLY。node tools/verify-batch-plan.mjs → PASS V1–V7，verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table.mjs B03、B04 均 PASS，verify-readers.mjs → PASS ZERO-READER keys=2190。按钩子代码扩展名扫描 src、tests，CODE_COUNT=0。未筛扩展名有 101 PNG 和 2 JSON 超过 20000 B。改动文件最大 17670 B。git diff --check 通过。
- export-contract.mjs --help 实际生成默认快照，已将误写的 B05 快照按原索引字节还原并确认无差异。生成结果中 seqTests[221] 指向新增集成测试，request-chain.js 为 2410 B，导出 runObserved、createRequestChain，无导入和状态持有者。默认 B05 序列缺 124、125，与本次范围无关。

生产仍运行旧代码。重新启动服务加载新代码后，新的请求才会按真实传输结果计数。未执行可能触发生产写入的启动流程，未清库、未重算历史，无线上部署后验收声明。

## 第 2—5 项自证

2. 模块化。移除池请求链后，执行链和观测接入一起失效。两个调用方仅使用导出函数，HTTP 层持有逐次记录职责。未新增继承、全局状态或深读内部字段。内存库与本地 HTTP 测试脱离 UI。
3. 禁止补丁套补丁。删除两处适配器结果记账，复用唯一 HTTP 记录点。未加覆盖、重复分类、迁移或历史修补。
4. 禁止无对象判定。新增函数由启动查新和抓取直接消费。未把缺状态猜作成功，断连仍有实测用例，夹具保留原有状态断言。
5. 修改空间。观测绑定只在 runObserved 组装，业务响应可继续精简。更改 HTTP 分类不需要逐一修改 Pixiv 的业务返回分支。
