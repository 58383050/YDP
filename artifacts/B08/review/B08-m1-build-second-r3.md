SECOND_REVIEW_FULL: FAIL/1

# B08 M1 施工二审 r3

## 1 候选与独立门禁

- `node D:/tmp/b05-fp.cjs` 实测 `FILE=1103 BYTES=78077 SHA=cce1f9cbf17b8688bfef0fe5029ce0e392d625cf255aa76820b3e053427e9110`，与派单一致。按钩子后缀复查 `CODE_COUNT=0`，`src/server/main.js` 为 19,271 B。
- `node --test --test-concurrency=1` 定向执行通知单元与集成、日志集成、备份 773、导入 789、下载 1066 的暂时失败、空响应与缺登录三文件，实测 81 通过、0 失败。范围内回归未运行构建。
- 四校验器实测 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1694`。状态为 6 已实现、5 待依赖、13 待填。零读者统计 `ZERO_READER 0 / TEST_ONLY 101`，本轮改动路径未命中 `TEST_ONLY`。
- 在内存截获 `export-contract.mjs` 输出，逐字节等于候选快照。`SNAPSHOT modules=404 seq=180/11 missing=0 state=16`，SHA-256 `47ac310cda3942d9066ec7ab4fb64b9e36a4a061a039df7d220cb2bd9d0c7496`。

## 2 F01 取源断网与下载恢复

**FAIL。连接建立前的报错已修正，取源正文途中断线仍漏 C04。**

- 提取并重跑 r2 报告的只读探针，得到 `C04_OFFLINE_REQUEST {"outcome":"connection","response":{"accepted":true,"created":false,"reason":"source_deferred"},"panel":["waiting"],"retries":1,"c04":1}`。`1051-offline-source-wait.test.js:88–137` 实证连续断网保持一张卡，重开后首次续跑重建，恢复建单撤卡，429、503、缺登录及断网转限流不出卡。`1051-download-waiting-provider.test.js` 的原图执行器 `ENOSPC` 反例通过。下载 1066 的同站等待、已确认下架换站与正常建单回归通过。
- 反例落在同一个根因。G27 原件 `GENERAL_LOCKED.json:91–92` 要求无网络时正式下载等待恢复进普通区。`src/server/platform/http-get.js:89–101` 在已收到响应头、正文读取期间连接断开时返回 `errorKind='read_failed'`。`src/server/platform/adapters/yandere.js:35–42` 将该传输错误和正常结束后 JSON 解析失败都投影为 `outcome='read_failed'`。`src/server/download/card-resolver.js:23–27,120–122` 只把 `connection/timeout` 传成 `offline: true`。两种 `read_failed` 都经 `download/service.js:215–226` 正常受理并自动重试，但面板行缺少断网事实，`src/server/notifications/cards.js:75–78` 因此漏掉真实连接中断的等待项。
- 复现使用相同的真实下载路由、Y 适配器、持久等待仓储和通知组合。回环服务分别返回 HTTP 200 后发送部分正文并切断连接，以及发送完整但无效的 JSON。输出如下。断线项与解析失败一样被隐藏，形成 G27 的功能缺段。单纯把 `read_failed` 全部认作断网会让控制组误报。

```text
C04_BODY_FAILURE {"mode":"truncated","outcome":"read_failed","response":"source_deferred","panel":"waiting","error":null,"retries":1,"c04":0}
C04_BODY_FAILURE {"mode":"bad_json","outcome":"read_failed","response":"source_deferred","panel":"waiting","error":null,"retries":1,"c04":0}
```

## 3 F02 开放故障链与恢复撤卡

**PASS。** `src/server/wiring/notification-domain.js:27–33` 将 `queued/running/yielding/failed_retryable` 及其真实事件交给聚合。`src/server/notifications/cards.js:28–34` 只计最后一次恢复事件之后的失败，保持按画师和失败类型分卡，计数来自事件，时间取最近失败，状态取当前任务。

- r2 探针在真实 `createEngine().runTasks()` 连续失败回队后输出 `N04_OPEN_CRAWL_CHAIN {"status":"queued","events":[["failure","crawl","task-1-chain-1"],["failure","crawl","task-1-chain-1"]],"b04":1}`。
- 追加调用 `scheduler.claimNext()` 再调用 `scheduler.complete(task.id)`，期间读真实通知端点，核对两次投影的 `lastAt` 均等于最后一次失败事件。输出 `B04_LIFECYCLE {"queued":[{"key":"B04:1:crawl","count":2,"lastAt":1795786451625,"state":"queued"}],"running":[{"key":"B04:1:crawl","count":2,"lastAt":1795786451625,"state":"running"}],"recovery":"task-1-chain-1","remaining":0}`。
- `1048-crawl-failure-provider.test.js:33–63` 还在任务继续为 `queued` 时单独写入匹配的 `recovery`，当即撤卡。该反证区分了真实恢复与仅由任务终态触发撤卡。原有不同错误类型分卡和抓取重试调度用例均通过。

## 4 账目及跨层结构

- 回读 11 条原件及三账。`fill.json`、`rule-table.md`、`m1/rows-b08-m1.csv` 的 ID、实现位置、计划、证据、状态差异为 0，JSON 与 CSV 的依赖一致。`rows-b08-m1.csv:6` 的 1048 已登记 `待依赖` 和 `B08 M2（F13 侧栏宿主展示）`。核对 1048、1051、1054 更新锚点均命中对应实现，1051 仍仅把侧栏展示列为待 M2。F01 的服务端反例留在当前里程碑。
- **WARNING，差异附件仍旧。** 将 `D:/tmp/b08-m1/baseline.json` 的路径统一成 `/`，按实际文件 SHA-256 对 `src/tests` 加 `fill.json` 核算。真实为基线 1069、当前 1104、相同 1053、新增 35、修改 16、删除 0。仓库与 `D:/tmp/b08-m1/` 两份 `baseline-delta.json:2–7` 字节相同，SHA-256 `9484376e7fc447a365448b3466b409889bf1b29eb778e253e4462a408f3c0892`，均报当前 1103、新增 34、修改 10。缺少新增 1051 断网测试及四个整改下载模块、两件 r2 回归夹具的修改条目。`cards.js`、`notification-domain.js`、1048 集成、1051 单测与 `fill.json` 的记录哈希也落后。复审基于已验证指纹的工作树，并独立读取实际改动文件。
- `download/repository.js:20–23` 的 `offlineWaits` 是工厂实例内集合，归属快照在同文件第 20 行登记。读写全量搜索只命中 `holdDeferred` 置／清、`dropDeferred` 清和 `listDeferred` 读。下载启动在 `download/domain.js:127–130` 续跑持久等待，`deferred-request.js:15–34,45–47` 重新执行真实请求后恢复观测。未将本次进程的断网观测写成永久事实。`DownloadPanel.vue:23` 仍只在 `failed` 显示错误文案，`waiting` 补充字段由通知聚合消费。
- 按新增输出与实际调用核对共灭。解析器移除后，正常来源选择与临时等待判定一起失效。准入服务移除后，请求和续跑失去同一个入口。下载仓储移除后，等待队列的写读和观测失效。面板模块移除后，下载面板 DTO 与通知所需状态投影一起失效。通知装配与卡片聚合依赖公开仓储调用及事件载荷。新增代码无 `extends`、无新 ESM 导出、无无主公开面。F01 的传输与解析事实合流见 §2。
- 额外定向复跑 15 通过、0 失败，覆盖 `708-card-payload`、`1066-response-bound-version-race`、`1066-stream-truncated-admission`、`715-restart-resume`、`717-panel-progress`、`717-download-panel-ui`、`714-continuous-retry` 及 `crawl/engine-egress`。

### F01 复现命令

在仓库根执行。沿用 r2 报告已经落盘的内存库探针，仅替换回环源站响应与探针采样。

```powershell
$source = Get-Content -Raw -Encoding UTF8 'artifacts/B08/review/B08-m1-build-second-r2.md'
$probe = [regex]::Match($source, '(?ms)^\x60{3}js\r?\n(.*?)^\x60{3}').Groups[1].Value
$probe = $probe.Replace('const listener = createServer();', @'
  let mode = 'truncated';
  const listener = createServer((_req, res) => {
    if (mode === 'truncated') {
      res.writeHead(200, {'content-type':'application/json','content-length':100});
      res.write('[{"id":42');
      setTimeout(() => res.socket.destroy(), 30);
      return;
    }
    res.writeHead(200, {'content-type':'application/json'});
    res.end('invalid json');
  });
'@)
$probe = $probe.Replace('  await new Promise(resolve => listener.close(resolve));', '')
$start = $probe.IndexOf('  const response = await request.handler')
$end = $probe.IndexOf('  const scheduler =', $start)
if ($start -lt 0 -or $end -le $start) { throw 'Probe anchors missing' }
$probe = $probe.Substring(0, $start) + @'
  try {
    for (const nextMode of ['truncated', 'bad_json']) {
      mode = nextMode;
      const response = await request.handler({body:{workId:1,pageKey:null}});
      const row = panel().running[0];
      console.log('C04_BODY_FAILURE', JSON.stringify({
        mode, outcome: observed, response: response.reason, panel: row.status, error: row.error ?? null,
        retries: scheduled.length, c04: cards().cards.filter(card => card.code === 'C04').length,
      }));
    }
  } finally {
    listener.closeAllConnections();
    await new Promise(resolve => listener.close(resolve));
  }

'@ + $probe.Substring($end)
$probe | node --input-type=module
```

## 5 结论

F02 关闭。F01 仍有一个经生产路径复现的阻断，归并为取源传输故障经过适配器后丢失断网事实。F03–F05 维持 r2 结论。本轮末行按重审的两个根因计数。

B08_M1_BUILD_REVIEW_SECOND_R3: PASS 1 / FAIL 1
