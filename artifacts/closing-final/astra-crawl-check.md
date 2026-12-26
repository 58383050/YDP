# B03 派单 25 · 启动抓取与仪表盘实机核查

2026-12-13，上海时间，HEAD bb028f0，Node v24.21.0。现有进程未重启，未提交。生产库仅用 node:sqlite DatabaseSync 的 readOnly 模式查询。调度重放用内存副本，main.js 实测用临时库、临时图库和回环代理。

## 结论与实机时间线

用户看到的停滞属实。上次的任务仍在库中，本进程尚未完成启动轮登记和中断恢复。另有独立显示缺陷，Y、D 目录请求没有交给端口观测器。任务 API 有数据，未复现整个任务页列表为空。

- Get-Process node 和 netstat -ano 核对 PID 8808 于 13:16:06 启动，监听 127.0.0.1:3001。13:21–13:22 查 .data/r275.db，488 个 active 账号（Y 469、D 19、P 0），去重 479 位，artist_fetch_scope 479 位。916 个目录，24,351 个 present 文件。8 位范围成员从无任务。
- 13:25:35 GET /api/dashboard/tasks 返回默认 474 条、全量 501 条。GET /api/dashboard/runtime 返回 queued 470、running 1、yielding 0、failedRetryable 3，全部请求计数为 0。另 27 条 done。GET /api/dashboard/ports 中 Pixiv 1 idle、7 pending，其他来源 2 pending。端口表本次只有 7911–7918 共 8 条 exit-check，最近一次 13:16:13。端口检查、身份发现、绑定补捞均不能代替抓取执行证据。
- 唯一 running 为 #64，轮 1，画师 5，Y 进度 33/87。最后一条事件 #3439 为 10:52:10 的 pair，早于进程启动。13:30:06 已有 6 条本次 binding_auto，13:31:25 范围增到 481，任务仍 501，启动后创建任务 0、任务事件 0、端口 request 0，#64 仍 running。仅看 running 标签会误判。
- 下列查询以进程启动秒为界。数字是分时快照，运行中的身份发现会继续改变绑定数。

```sql
SELECT platform,count(*),count(distinct artist_id) FROM account GROUP BY platform;
SELECT count(distinct artist_id) FROM account;
SELECT count(*) FROM artist_fetch_scope;
SELECT count(*) FROM artist_fetch_scope s WHERE NOT EXISTS
  (SELECT 1 FROM crawl_task t WHERE t.artist_id=s.artist_id);
SELECT status,count(*) FROM crawl_task GROUP BY status;
SELECT count(*) FROM crawl_task WHERE created_at>=1797138966000;
SELECT id,task_id,kind,datetime(ts/1000,'unixepoch','localtime') FROM crawl_task_event ORDER BY id DESC LIMIT 1;
SELECT count(*) FROM crawl_task_event WHERE ts>=1797138966000;
SELECT port,kind,count(*) FROM port_observation WHERE ts>=1797138966000 GROUP BY port,kind;
```

## 根因与修复

1. src/server/main.js:425–448 启动后台作业。修前 wiring/startup-jobs.js:74–81 先等端口，再等 libraryReady 和 artistRenameJob.run()，最后才查新、register、runTasks。library/routes.js:31–55 逐件核实剩余原图，wiring/artist-rename.js 的 run 逐目录等待反查。crawl/startup.js:9–34 在尚无 round 时不能动态加入，register 才枚举范围并 recover。故在这个窗口里，身份绑定可以增加，旧 running 仍未恢复，新任务也未登记。没有可读取的实机控制台，无法把某一时刻精确定位到扫描、某次反查或某个端口，未断言具体站点故障。
2. 13:31:06 从同一只读事务复制 artist、artist_fetch_scope、artist_selection、account、crawl_round、crawl_task、rescan_queue 的建表 SQL 与行到 :memory:，关闭源库。按 main.js 组合 createIdentityRepository、createCrawlRepository、createRounds、createScheduler、createRescanQueue 和 createCrawlStartup。调用 register() 前范围 481、无任务 10、queued 470、running 1。收到 startup-recover 后无任务 0、queued 481，27 done 和 3 failed_retryable 不变。#64 回队，progress_json 逐字相同。claimNext() 实际返回 #504 running。生产库复查仍是 501 条。由此验证同一批数据可登记、恢复和认领。
3. [选择] src/server/wiring/startup-jobs.js:74–90 保留迁移启动与端口准备，改名仍等扫描，查新和抓取独立于扫描、改名。沿用原 register、enroll、单飞引擎、DPY 和相似轮续跑。相比增加超时或第二个调度器，不引入时间阈值或重复开轮。
4. [选择] src/server/platform/works/record-fetcher.js:105–108 给专用目录出口传递已有 taskRecorder，src/server/platform/http-get.js:72–83 逐请求报告开始和实际响应。原 P 池链不重复计数。D 7907、Y 8377 沿用 platform/egress-ports.js。整目录仅记一次会丢分页与 HTTP 状态，故在请求边界取证。沿用 crawl/port-observer.js:125–166 判定、脱敏、落库与 SSE。覆盖目录抓取和共用该取数链的补捞，未把其他身份请求伪装成抓取。

## 红绿与门禁

派单 B03/25 沿用现有启动用例编号。ledger/rules.jsonl 的 seq 25 是 EXIF，未改其规则或账目。实际联动为 614/616 启动与恢复、236 端口观测。红态可用修前产品源码与本轮测试重放。

- 614-startup-during-scan.test.mjs、616-startup-during-rename.test.mjs 初次在 25-startup-jobs-pending.test.mjs 同跑，修前 2 fail，首次任务读数 undefined，预期两个 queued。修后扫描阻塞期间实际取到 101、102，改名阻塞期间旧任务回队并与新任务一同 done。最终按 seq 分文件，共用 _blocked-startup.mjs 和 _startup-jobs.mjs。
- 25-real-startup.test.mjs 的 stalled 场景真实 fork main.js。阻塞原图未放行时，预绑定画师已完成且仅一条任务，输出 beforeScanRelease=[{"status":"done"}]，8377 有 request/ok，随后释放扫描。未在生产库启动第二个写进程。
- node --test tests/integration/crawl/236-auxiliary-catalog.test.mjs 修前 D、Y 均为 [[],[]]，2 fail。修后两站均观察到第一请求 pending、第二请求 pending 与上一页 ok，最终倒序 429、ok，原抓取错误仍为 posts_failed:http_429，2 pass。
- 最终定向命令如下。串行 225 tests / 225 pass / 0 fail / 0 cancelled / 0 skipped。并发 3 曾出现一次 seq 239 同出口冲突测试首口 registered=false，另一轮并发及最终串行均通过，未确认偶发原因。未跑全仓测试。

```powershell
node --test --test-concurrency=1 "tests/integration/identity/61*-startup-during-*.test.mjs" tests/integration/identity/25-real-startup.test.mjs tests/integration/identity/25-startup-jobs-pending.test.mjs "tests/integration/identity/1098-startup*.test.mjs" "tests/integration/**/946-startup-autorename.test.mjs" "tests/integration/crawl/*.test.*" "tests/integration/platform/90-startup-refresh*.test.mjs" "tests/integration/platform/*egress*.test.*" "tests/integration/platform/*danbooru*.test.*" "tests/unit/platform/*http*.test.*"
```

- 改前改后需求包 PASS_PACKAGE_CHECKS_ONLY、PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2153。node tools/export-contract.mjs --out 临时文件 --seqs 25,236,614,616 输出 modules=524 missing=0 state=33。
- Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } 改前改后均 103 件，101 张既有 PNG 和 src/server/pinyin-table.json、tag-cn.json。按钩子代码扩展名过滤后 0 件，本轮最大文件 http-get.js 13,106 B。全文件口径未达 0，未删除既有数据或截图。git -c core.whitespace=cr-at-eol diff --check -- src tests 通过。

## 第 2–5 项自查

2. 启动依赖由组合根调度，目录观测按出口注入，HTTP 层不引用抓取域。没有新增继承、模块可变状态或跨域内部字段访问。
3. 恢复和认领仍经原调度器，观测仍由原记录器判定并写入，没有第二条业务路径。
4. 新增调用均由生产目录链与回环用例消费，未增加定时器、虚构任务或默认成功值。
5. 出口号、失败分类、去重及优先级维持单一来源。更改启动顺序无需修改扫描、改名或引擎内部。

当前 PID 仍运行修前代码，正常退出并重新启动后才加载本轮改动。修复后生产环境的实际吞吐和画面尚未验证。
