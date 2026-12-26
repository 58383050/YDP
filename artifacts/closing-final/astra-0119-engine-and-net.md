# 0119 抓取引擎与网络层验证 · 2026-12-15

**本轮部分完成，未收口。** 已修改平台、抓取、下载与测试。最终相关测试 180/180 通过，四校验器通过，代码超限数为零。真实 Chrome 校验仍超时，全仓回归未通过。未读取或导入真实 Cookie，未验证真实 `.mpkg` 的清晰度、重复率或吞吐量。相似度检索、发布去重和打包规则未改。

<details>
<summary>原有阶段记录，保留红态与当时结论。本轮交付见折叠区之后。</summary>

## B04 · seq 221 · 抓取与网络验证

2026-12-15，部分完成，未收口。正文要求改源码，末尾 MUTATE 只列测试和本报告。按后者执行，未写生产库、未读取真实 Cookie，未修改引擎、节点选择、相似度检索、发布去重或打包逻辑。无实包质量或提速结论。

## 间隔缺口（红）

在仓库根目录用 PowerShell 将以下代码通过单引号 here-string 管道送入 `node --input-type=module`。测同一合格端口，前一请求成功释放后，在 1599 ms 申请详情槽。已获批的请求无法取消。

```js
import assert from 'node:assert/strict';
import {createPortPool} from './src/server/platform/port-pool.js';
import {ajax, FULL, fakeClock} from './tests/unit/platform/port-pool-helpers.js';
const early = [];
for (const [first, next] of [[0,1],[1,1],[100,100],[100,101],[101,100],[101,101]]) {
  const clock = fakeClock();
  const pool = createPortPool({now:clock.now});
  pool.setQualification(7911,FULL);
  (await pool.acquire(ajax({batchCount:first})).wait).release({ok:true});
  clock.advance(1599);
  const pending = pool.acquire(ajax({category:'detail',batchCount:next}));
  pending.wait.then(grant=>grant.release(),()=>{});
  await Promise.resolve();
  if (!pending.cancel()) early.push([first,next]);
}
console.log(JSON.stringify(early));
assert.deepEqual(early, []);
```

实测 `[[0,1],[1,1],[100,100],[100,101],[101,100]]`，`AssertionError [ERR_ASSERTION]`。`src/server/platform/port-pool.js:176` 只给大批记录时间，`:228` 也只为大批读取时间。两方向跨阈值都提前放行。现有 221 小批用例还要求同口立即填满，统一间隔后需同步核对这些时间断言。该红例保留在报告中，未计入下方通过数。

## 已验证的行为

`tests/integration/crawl/221-multi-port-concurrency.test.mjs:14` 新增四例，按目录到详情的实际授权时间断言。101 条成功、429 等 1 秒均在 1600 ms 放行，101 条和 1 条收到 2 秒冷却均在 2000 ms 放行。每例检查即时、截止前 1 ms 与截止时刻。只验证重新申请槽位，未覆盖完整网络重试。参考 [gallery-dl 官方配置](https://gdl-org.github.io/docs/configuration.html) 对请求间隔、失败退避与 429 等待的区分。没有引入其默认参数。

`src/server/platform/pixiv-node-ranking.js:4` 至第 11 行仅按出口去重并按延迟排序。东京和首尔优先级未交付。多站扩展及会话重构未交付。

匿名访问 Pixiv 首页，经本机 7916，`httpGet` 设 15000 ms，结果 `elapsed=564 status=403 error=null`。同机 curl 返回 `SEC_E_NO_CREDENTIALS`、`status=000`。未复现用户的 200，也未复现导入恒超时。`accounts/login.js:17` 传入 15 秒，`http-get.js:100` 计时包含正文读取，`accounts/pixiv-session.js:38` 后的浏览器校验也可能返回超时。单凭提示无法区分阶段，未确定根因。

## 验证记录

变更前 221 文件 16/16。变更后执行以下相关测试，65 pass / 0 fail / 0 skipped。未跑全仓测试，统一间隔未实现，不能据此判定红转绿。

```powershell
node --test --test-concurrency=1 tests/integration/crawl/221-multi-port-concurrency.test.mjs tests/unit/platform/limits.test.js tests/unit/platform/port-pool-*.test.js tests/integration/platform/port-pool.test.js tests/unit/platform/239-pixiv-node-*.test.mjs
```

前后需求包检查 `PASS_PACKAGE_CHECKS_ONLY`。四校验器前后均为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=2231`。代码体积 `CODE_COUNT=0`，测试文件 16989 B，`git diff --check` 通过。

## 第 2—5 项自证（仅限新增测试）

2. 模块化。沿用公开端口池和测试夹具，虚拟时钟按用例隔离，无新增继承和模块可变状态。移除起始时间验证，新增四例一同失效。
3. 单一实现。测试观察授权时刻，未覆写调度函数或复制生产限流实现。
4. 有效判定。每个断言都对应真实申请及释放操作，无新增公开面或后备逻辑。
5. 修改空间。四组输入共用一段时间推进和断言逻辑，未改变生产配置。

</details>

## 本轮实机结果与限制

在 7916 上用 `httpGet` 匿名访问 Pixiv 首页，普通请求用时 518 ms，使用 `pixivRequestHeaders` 用时 501 ms。两者都是 HTTP 403，后者带 `cf-mitigated: challenge`。同机 `curl.exe` 报 `SEC_E_NO_CREDENTIALS`，未复现用户的 HTTP 200。不能由匿名响应推断登录有效性。

Chrome 158.0.8127.108 在等待初始页面时复现 15000 ms 超时，实耗 16286 ms。关闭初始页面等待的对照实验中，启动用时 1104 ms，`newPage()` 约 30 秒后超时，未出现导航响应。Chrome 日志出现子进程退出码 -1073741790。当前环境无法证明用户机器上每次超时都出自同一原因。

`accounts/pixiv-session.js:37` 与 `accounts/pixiv-browser-home.js:5` 让首页请求和浏览器共用一次预算，复用新建临时配置中的首个页面，超时中止浏览器。浏览器超时返回 `browser_verification_timeout`，`accounts/session-egress.js` 给出阶段提示。只有同源首页的登录身份匹配才成功。隔离测试 `node node_modules/@playwright/test/cli.js test --config=tests/e2e/waterfall 1098-pixiv-chrome-session.spec.js --workers=1 --output=D:/tmp/engine0119-chrome-isolated --reporter=line` 仍报 `TimeoutError`，未把诊断改善计为实机导入成功。

**数据库边界。** 未直接执行生产库写入或生产导入。首次运行 Chrome 用例时误用根 Playwright 配置，其中 `webServer` 会启动 `node src/server/main.js`，未指定临时数据目录。已中止该命令，随后 15199 返回 `ECONNREFUSED`。启动入口在监听前执行 `bootstrapDatabase`，配置指向 `.data`，无法排除该次启动对默认库的写入，也无法从并行运行的服务所更新的 WAL 时间戳判断归因。后续 Chrome 单例使用无 webServer 的目录配置，最终相关测试显式指定临时数据和图库目录。

## 规则与可运行证据

参考 [gallery-dl 官方配置](https://gdl-org.github.io/docs/configuration.html) 中请求间隔、限流等待、重试和响应验证的职责划分。保留本项目的站点适配器、账号隔离、线路故障换口与 Retry-After 规则。未引入外部引擎、固定重试次数或新的站点。

| seq | 实现与证据 |
|---|---|
| 92、93、94、221 | `src/server/platform/port-pool.js:178` 每口所有 Ajax 批量都记录下一次起始时刻。`src/server/platform/pixiv-ajax.js:25` 按出口对实际 Pixiv Ajax 起始排队，覆盖单次授槽内的多个请求，队列等待不占 HTTP 超时。`221-multi-port-concurrency.test.mjs` 的 0→1、1→1、100→101、101→100 四例先红后绿，1599 ms 不放行，1600 ms 放行。`221-pixiv-http-observation.test.mjs` 的本地代理实测端口和 URL 访问共用间隔，首页不排队。常规 3 在途、慢批 2 重叠、每口 3 图片槽不变。 |
| 90、594 | `src/server/platform/works/record-fetcher.js:56`、`request-chain.js:29` 在允许账号范围内按实际授槽挑选账号，后续详情和线路重试保持身份。221 覆盖八口、冷却、动态增减资格、PID 顺序，`594-pixiv-page-batch.test.mjs` 覆盖 PID 去重、重访与多页顺序。 |
| 226 | `src/server/crawl/port-observer-query.js:162` 只比较 Ajax。`226-ajax-frequency.test.mjs` 用 0、800、1599/1600 ms 三行验证夹在中间的大批图片不参与计算。旧实现遗漏小批，红转绿。 |
| 239 | `src/server/platform/pixiv-node-ranking.js:4` 与 `pixiv-node-probe.js` 共享节点分层。先 GCP 东京、再首尔，层内按延迟，其余按最快独立出口。保留固定口和实测门槛。`239-pixiv-node-ranking.test.mjs` 两个新增用例先红后绿，包括优先节点正式复验失败时释放未占用的同 IP 候选资格。未切换生产节点。 |
| 654、1098 | `src/server/platform/http-get.js:145` 允许不消费错误正文的调用方及时取消读取。`654-port-login-timeout.test.mjs` 复现已收 401 却等到 timeout，修复后返回 requires_login，同时验证挂起的 429 保留 7 秒。另测首次超时后显式重试，延迟 5400 ms 的模拟首页可成功。`1098-pixiv-challenge.test.mjs` 覆盖共享预算、超时分类及身份不匹配。真实 Chrome 限制见上。 |
| 716、1066 | `src/server/download/transfer.js:91` 正文读取故障优先于成功状态码。`1098-y-cover-original-body-timeout.test.mjs` 从错误的 download_http_200 改为 download_http_timeout。`1066*.test.js` 覆盖流式停滞和长度验证，错误响应释放正文。 |
| 821 | `src/server/platform/adapters/pixiv.js:135` 用户查询原先把 429 映射成 403 并丢掉 Retry-After。`821-pixiv-user-cooldown.test.mjs` 以真实回环 HTTP 验证原口冷却 9000 ms，备用口 0 ms，只尝试一次。 |
| 946 | `946-success-window-original-port.test.mjs`、`946-r8-first-port.test.mjs` 按起始间隔构建在途夹具，仍核对原口优先、近期成功与跨日失效。 |

[选择] 以代理 origin 归并同一出口的两种配置写法，区别于按调用方各自计时。节点按名称识别供应商和城市，未标识者进入实测速率排序，不用 IP 推测地理归属。实际网络门控识别 pixiv.net 及子域的 `/ajax/`，自定义镜像域仍依赖端口池。不同代理地址是否共用出口由现有 IP 复验负责。

## 最终验证

```powershell
$env:R275_DATA_DIR=Join-Path $env:TEMP ('engine0119-tests-'+[guid]::NewGuid())
$env:R275_LIBRARY_ROOT=Join-Path $env:R275_DATA_DIR 'library'
node --test --test-concurrency=4 tests/integration/crawl/221-multi-port-concurrency.test.mjs tests/integration/crawl/pool-coexistence.test.js tests/integration/closing29/1098-f03-queue-projection.test.mjs tests/integration/closing29/1098-f04-cooldown-authority.test.mjs tests/integration/b12/946-success-window-original-port.test.mjs tests/unit/b12/946-r8-first-port.test.mjs tests/unit/b12/946-port-pool-query.test.mjs tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs tests/integration/platform/*pixiv*.test.mjs tests/integration/platform/654-port-login-timeout.test.mjs tests/unit/platform/239*.test.mjs tests/unit/platform/port-pool*.test.js tests/unit/platform/93-independent-queues.test.mjs tests/unit/platform/limits.test.js tests/unit/platform/egress-whitelist.test.js tests/unit/crawl/port-observer*.test.js tests/unit/crawl/226-ajax-frequency.test.mjs tests/unit/download/1066*.test.js tests/integration/preview/*admission*.test.mjs tests/integration/preview/95-cooldown-arbitration.test.mjs
```

最终 `180 tests / 180 pass / 0 fail / 0 cancelled / 0 skipped`，19091 ms。需求包 `PASS_PACKAGE_CHECKS_ONLY`。`verify-batch-plan` 为 `PASS V1–V7`，`verify-schedule` 为 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`verify-batch-table` 的 B02、B03、B04、B06、B12 均 PASS，`verify-readers` 为 `PASS ZERO-READER keys=2233`。按钩子扩展名检查 src 和 tests，`CODE_COUNT=0`，`port-pool.js` 19777 B。`node tools/export-contract.mjs --out artifacts/closing-final/astra-0119-engine-and-net-contract.json --seqs 90,92-94,221,226,239,594,654,716,821,946,1066,1098` 输出 `modules=543 seq=410/14 missing=0 state=34`。

中途全仓 `node --test --test-concurrency=8 --test-timeout=30000 --test-force-exit` 结果为 3601 项，3580 通过，12 失败，8 取消，1 跳过。946 旧夹具已修复并定向通过。其他失败涉及画师发现、通知预览、Y 先 P 后归同断言，超时涉及启动和图像解码。未为通过测试改变归同规则或其他并行工作。该轮不代表最终版本全仓通过。没有独立审核、提交或推送。

## 第 2—5 项自证

2. 模块化。端口池管理资格和授槽，Ajax 调度模块管理实际出网起始，HTTP 层处理传输，身份核验归账号域。移除 Ajax 起始调度时截止计算和待发队列共同失效。新状态 `pixiv-ajax-starts` 已登记，队列由调度器创建、唤醒和回收。无新增继承。体积检查通过。
3. 单一实现。间隔值仍只取 LIMITS，两个启动点共用 nextAjaxStart。节点排序和探测共用 pixivNodeTier，冷却截止仍由池结算写入。无旁路登录成功或发布去重改写。
4. 有效判定。错误正文取消仅由不依赖错误正文的校验和下载调用方启用。正常首页必须通过身份核验。新增导出均有生产调用和用例。
5. 修改空间。站点响应分类、节点偏好、请求间隔各有独立修改点。多账号抓取复用请求链，尚未接入新站点，未增加假想站点配置。
