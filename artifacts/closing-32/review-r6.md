# CLOSING-32 独立审核 r6

## 候选与范围

`BATCH=B03`，`SEQ=25`。以同席位 `review-r5.md` 为增量基线，复核 `rem-r5.md` 涉及的 F-01、F-05、F-12、本轮改动的直接消费方、B03 账目及全仓门禁。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。`src/`、`tests/` 和三份账目共 1786 个已跟踪或未忽略路径，逐文件 SHA-256 清单指纹为 `25908215c229fd3dfd8d2e919bd38ce9f6e4b5ffeee5f3ba2f9687c01352c9fb`。`rem-r5.md` 的 SHA-256 为 `d22e8b5b751373d5e85520afe345438f0b22924e0c6fd65c0986ab5fa29825f1`。

## 增量复核

义务对照为需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-128（783 行）、G-CAND-155、162–165（983、1025–1043 行）、G-CAND-203–204（1265、1271 行）。普通区通知安排见 G-CAND-203 引用的 D017。

### F-01 · 关闭

`src/server/crawl/failure-target.js:19–35` 用事件和 `null` 区分已有开放失败与无开放失败，未知类型保留在事件的 `detail.type`。`artist-panel-read.js:76–88` 和 `src/server/notifications/cards.js:37–47` 都用同一 `failureKey` 和同一目标解析。源码检索 `${artistId}:` 仅命中 `failure-target.js:28`，`latestFailureType` 已无引用。公开面均有生产消费者。

独立经真实重扫队列、`createScheduler().failRetryable(..., null)`、通知路由和现场行内 `RowStatus.open()` 复现 r5 输入。左侧实得 `errorEntry=true`，左右均打开 `#/dashboard/task/1`，左侧无失效提示。再走 `scheduler.complete(task.id)`，行状态及 B04 卡均消失。`1006-error-entry-real-chain.test.mjs:181,233` 的合并后安全失效及未分类失败同源验证均通过。

### F-05 · 关闭

`src/web/shell/NotificationSidebar.vue:201,280–295` 按右侧组件实例维护读请求代次，且仍核对当前批次身份。`191-sidebar-batch-resolve.test.mjs:155,177` 覆盖先发旧结果早到和晚到两种顺序，原先面板更新后的复核用例也通过。实例字段随组件持有，没有新增模块级可变状态。

再次通过临时数据库及审核 HTTP 路由确认关闭一个事项，保留第一次 `/api/review/items?status=open` 空响应。撤销后让右侧先读较新的开放事项，再释放旧响应。实得 `{"close":200,"undo":200,"older":0,"current":["acct:2:homepage_404"],"afterNew":false,"batch":{"ids":[2],"seq":1},"afterOld":false,"seq":2}`。批次未被旧响应清除，卡仍未解决。

### F-12 · 标题首部文本仍不足以确认正常主页（REVIEW §1.1、§1.5）

原页重试链接和旧反例的标题句中 UID 现均不触发恢复。`src/server/account-health/page-identity.js:187–209` 对原始 HTML 搜索第一段 `<title>` 或 `<h1>`，再只核对标识前缀及下一字符是否为字母或数字。可显示的错误标题与不可显示的注释内容都能成为成功证据，账号标识实际包含连字符时还会把带连字符的其他账号误作原账号。G-CAND-155、G-CAND-162–165 要求可靠确认响应为原账号的正常主页。`src/server/account-health/probe-verdict.js:94–105` 因上述判断接受了响应，`probe-runner.js:57–71` 随后解除停用并发出成功事件。

独立用 `tests/integration/account-health/_fixture.js` 的回环 HTTP 服务及临时库，为 D 账号 `db-3` 保存同一 `/users/123` 主页证据，走真实 `/api/accounts/<id>/action` 停用，再推进时钟调用 `runDueProbes()`，实际请求均落到该保存地址。各响应均为 HTTP 200。

| 响应页面 | 实测分类及持久状态 |
| --- | --- |
| `<title>Service unavailable</title>`，正文含原页 `Try again` 链接 | `uncertain`，账号保持 `disabled`，`nextDueAt=1703196800000` |
| `<title>db-3 - Service temporarily unavailable</title>`，可见 `<h1>Maintenance</h1>` | `success`，账号转 `active`，`nextDueAt=0` |
| `<title>Scheduled maintenance</title>`，正文为 `<!-- <h1>db-3</h1> --><h1>Maintenance</h1>` | `success`，账号转 `active`，`nextDueAt=0` |
| 标题和一级标题均标识另一账号 `db-3-archive` | `success`，账号转 `active`，`nextDueAt=0` |
| 正常主页对照，标题 `db-3 - Danbooru` 且可见 `<h1>db-3</h1>` | `success`，账号转 `active`，`nextDueAt=0` |

上述测试未访问外部平台。反例表明本轮已限制信号出现的位置，正常主页确认仍缺独立依据。该根因沿用 r5 的 F-12，继续适用已登记的 `REVIEW.md` §4.1 熔断约束。

## 账目与结构

按 `rows-update-r5.json` 的七个 seq 独立解析三份账目。`fill.json` 对验收矩阵、`fill.json` 对 `rule-table.md` 的实现位置、验收计划、证据及状态各一致 7/7。矩阵 555 行，原件 536 行的前六列全部一致。F-12 锚点对应的用例能复跑，覆盖边界见上述回环反例。

`contract-snapshot-rem-r5.json` 含 520 个模块、31 个状态持有者，仍记录 `review-revision`。本轮无新模块。同一报错目标的分组、当前开放事件和目标解析有真实消费方，移除报错目标识别后三种输出一起失效。边栏的读取代次只服务于该实例的批次完成判定。保存主页分类改动沿用既有导出和调用边，未引入模块级可变状态或继承。同一报错键格式本轮已经收口。功能完整仍因 F-12 未通过，其他已复核项无需重新定性。

## 门禁

| 验证 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，196 条，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子的代码后缀筛选大于 20000 B | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| 定向串行 | B03 单元和集成，以及抓取事实、故障卡、探活分类、备份和导入的直接消费者用例，共 `tests 254 / pass 254 / fail 0 / skipped 0`，退出 0，30641.3522 ms。 |

全仓原命令使用 Node v24.21.0、`rg` 15.2.0，仅在测试进程内清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。JXL 恢复模式用例再次停在 Windows 清理钩子（`tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120`）。同一工具会话以自建短期子进程独立验证 `taskkill /T /F` 实得退出 1、`ERROR: Access denied`。查明本次测试的 `npm start --silent` 子进程链、回环监听进程与 `/api/health` 的 `db_corrupt` 返回后，仅清理该临时测试子服务。原命令随后输出 `✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (43199.9082ms)`，并继续测试。

`node --test --test-concurrency=1` 完成，退出 0。实际 `tests 3236 / pass 3235 / fail 0 / cancelled 0 / skipped 1`，788800.5972 ms。全量运行未加跳过参数。

## 判定

F-01、F-05 关闭。F-12 仍阻断，正常主页识别的业务义务未通过。

1. 功能完整未通过。实际保存主页探活链仍可因维护页标题、注释中的旧标题或另一账号的标识前缀而解除停用。
2. 模块化核对通过本轮的依赖方向、目标解析职责、实例状态边界、组合方式和体积门禁。
3. 报错目标及分组键共用一个实现，批次收口沿用同一个完成谓词。F-12 仍走同一分类器，其证据强度见反例。
4. F-01 的有效未知类型不再被当成无失败；新导出的函数均有真实消费方。批次代次和批次身份分别应对不同的在途变化。
5. 报错键格式由单点维护。右侧保留共享批次状态及实例级请求代次各自的权威来源。

五项未能同时满足。本轮写入限于审核报告。

CLOSING32_AUDIT_R6: FAIL
