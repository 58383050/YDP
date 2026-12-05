# CLOSING-20 独立审核 r2

审核基线 `artifacts/closing-20/review.md`，候选为当前工作树，HEAD `e84470a7a728949754cddcb21720818f3e3348ec`。范围为 B02／seq 1098 派单所列 F-01、F-02、F-03，包含对应改动及直接消费方。


## F-01 · Pixiv 当前上游节点证据（未闭合）

单层选择器的生产接线已验证。重新运行 `239/1098 production startup acquires a qualified Pixiv port using controller evidence`，实际 `main.js` 将 7911 的节点别名写入临时库，使用该口请求画师目录，结果 `completed=1 pending=0`。入口为 `src/server/main.js:158–162,284–293,420–427`，从观察器、资格器到启动查新可达。

**F-01.a · 策略组名被当成上游节点（REVIEW.md §1.1、§1.5，G-CAND-251／seq 239）。** `src/server/platform/clash-node.js:51–57` 对一次选择器响应的 `now` 做散列。该字段也可指向另一个策略组。用内存 SQLite、回环 Mihomo HTTP 夹具、真实观察器、资格器及端口池复现。夹具返回 `PX-7911 → GROUP-A → same-leaf`、`PX-7912 → GROUP-B → same-leaf`，两个端口的出口回显分别为 `8.8.8.8` 和 `1.1.1.1`。调用 `observeExits()` 后逐口 `qualifyPort()` 和 `pool.run({kind:'ajax',category:'catalog',tier:'background',…})`，控制器只收到四次外层选择器请求。两口均返回 `qualified=true, grant=ok`，写入的别名分别为 `node-32a26fb30feb8ba6` 和 `node-6bcd7f972dbbb66c`。对照夹具令两个外层组直接返回 `same-leaf`，两口均 `failedItems=["node_isolation"], grant=no_eligible_port`。规则要求节点和公网出口分别互异，两个不同公网出口不解除同节点冲突。实际启动与 S04 的联动输出见 F-03。[Mihomo 代理与策略组响应](https://wiki.metacubex.one/en/api/#proxies)

**F-01.b · 无凭据且出口探测失败的候选口阻断唯一可用口（REVIEW.md §1.1、§1.5，G-CAND-251／seq 239）。** `src/server/crawl/port-observer.js:188–200,225–254` 仍为探测失败的候选口写入节点别名，也将该别名送入互异判定。`src/server/crawl/port-observation-repository.js:58–69` 的查询条件取本次运行最新检查，不限制当次出口已登记；`src/server/platform/port-qualification.js:34–36,99–115` 与所有读到的别名比对。沿用上面的单层同名节点夹具，7911 保存唯一凭据且公网出口探测成功，7912 无凭据且探针返回连接失败。实得 7912 `registered=false,ip=null`，7911 `registered=true, failedItems=["node_isolation"], grant=no_eligible_port, status=pending`。生产启动 `src/server/main.js:420–424` 在存在任一保存账号时先探测整个候选池，然后才由 `src/server/platform/authorization.js:27–32` 逐口取凭据。该候选口无法参与抓取，仍被算作正在使用的对等端口，导致唯一已取得出口、节点和会话证据的 7911 被拒绝。 用实际 `main.js` 重跑同一夹具，只让 7912 的外层选择器返回同名节点，保留其出口连接失败和无保存账号。日志实得 `completed=0,pending=1 (no_eligible_port), catalog requests=0`，S04 的 7911 为 `pending`。

## F-02 · Danbooru 历史分页（闭合）

按 GM-012、GM-059、GM-219、GM-324 核对手工 UID、首次历史抓取和手动历史重扫。绑定补捞经 `src/server/platform/authorization.js:38–52`，抓取经 `src/server/crawl/engine.js:34–40,130–182`，两路共享 `src/server/platform/works/record-fetcher.js:79–84`。适配器 `src/server/platform/adapters/danbooru.js:46–72` 用最旧 ID 推进 `page=b<ID>`，非推进游标和后续页失败沿既有失败通道返回。[Danbooru 分页契约](https://shima.donmai.us/wiki_pages/help:api#queries)

- `tests/integration/crawl/1098-catalog-start.test.mjs` 以真实 `main.js` 重跑绑定和重扫。两次均翻至 `b122`，补捞 21 件，重扫完成且入库 21 件，最旧 PID 121。
- 另用 40 件回环样本跑 `createDanbooruClient().fetchPosts({artistUid:'41',fullCatalog:true})`，请求游标为 `[null,"b81","b61"]`，空尾页后返回 40 件。第二页 503 与重复满页分别返回 `http_503`、`read_failed`，均发两次列表请求并返回 0 件，没有把部分结果当作扫描完成。按 `id:95,limit:1` 的单作品请求只发一页，返回 PID 95。封面、高清预览及下载直接消费方仍调用该单作品接口，见 `src/server/cover/fetcher.js:87`、`src/server/preview/hd.js:40`、`src/server/download/card-resolver.js:91`。

## F-03 · S04 端口状态投影（原复现闭合，联动回归仍阻断）

缺节点身份的原场景已经修复。`tests/integration/crawl/port-observer.test.js:185–186` 在最近窗口内、过期后均返回 `pending`。`artifacts/closing-20/rem-r1-s04-browser.mjs` 用真实 GET 和 Chrome 重跑，输出 `api status=pending, nodeRef=null, Chrome badge=待确认`。同一口的节点连接、Pixiv 访问、冷却详情继续按原观测字段呈现。

**F-03.a · 嵌套组冲突未投影为待确认（REVIEW.md §1.1、§1.2，F-01.a 的直接消费回归）。** 在内存中替换 `rem-r1-pixiv-startup.mjs` 的回环输入，按 F-01.a 的两个策略组、同一末端节点和两个出口回显配置 7911、7912。临时库为同一测试账号绑定两口，经实际 `main.js` 自动启动查新，实得 `completed=1,pending=0`。真实 `GET /api/dashboard/ports` 返回 `7911 status=running, 7912 status=unknown`，系统 Chrome 的两枚状态徽标为「运行中」「未知」。规则要求对证据不足或违反节点互异的口显示不可用或待确认，并暂停请求。路径为 `src/server/crawl/port-observer.js:271–301` → `src/server/crawl/port-observer-query.js:197–209,281–290` → `src/web/dashboard/PortCard.vue:22,166–168`。根因与 F-01.a 相同，视图消费的是两个不同的中间组别名；无需单独修改前端徽标。


## 最高要求复核

| 项目 | 裁决与依据 |
| --- | --- |
| 1 · 功能完整 | 未通过。Danbooru 历史翻页已闭合。节点互异判定对两层选择器产生假通过，也会把无可用出口的候选口纳入比较。S04 随之错误投影，见 F-01.a、F-01.b、F-03.a。 |
| 2 · 模块化 | 本轮结构检查通过。组合根将节点读函数注入观察器，观察器通过观测仓储和端口池公开接口读写。节点读取器的唯一输出是控制器选择证据，资格模块履行端口资格核验，观察模块登记并提供端口观测，查询模块投影该观测。移除各自问题，对应输出共同失效。Danbooru 适配器负责站点取数与身份查询，记录获取器负责把目录结果交给抓取与补捞。核对 `rem-r1-contract-snapshot.json` 和源码调用面，新增读函数、`nodeRefs`、`nodeIsolationOf` 均有生产调用。观察器与资格器的在途 Map 属于已登记实例持有者，未新增 `extends` 或未登记模块级可变状态。代码后缀体积检查均为 0 超限。 |
| 3 · 禁止补丁套补丁 | 本轮检查通过。路由观测仍经一个仓储写入点，观察器与资格器共享 `nodeIsolationOf`。历史展示和本次资格分别查询同一份观测记录。Danbooru 单作品和全目录共享请求及解析。 |
| 4 · 禁止给不存在的东西加判定 | 本轮检查通过。控制器失败、无节点、出口探测失败、后续页请求失败或游标反复均有实际路径。新增公开面有生产读者。F-01.b 判的是实际候选口参与比较的边界，见运行结果。 |
| 5 · 修改空间 | 本轮检查通过。Danbooru 游标细节留在适配器，绑定和抓取只声明需要全目录。上游节点别名与互异判据各有一个代码落点，F-03.a 可以随同节点事实修正验证。 |

## 门禁与候选

- 同席位 r1 报告 SHA-256 为 `55630901a6ee2c20fd6dcf71b5ac446cee7ab8ea27039303f50b9ba387cbcaf3`。整改报告 SHA-256 为 `d852548becb65354c8a9ce1ae3bdf43ede7b688a8ef1d969cde47e838a915d31`。关键候选 `clash-node.js` 为 `d8d36cf83c8ca7e0e24d00b4851c8eab0784f64e97091fdf035fd67cb549186c`，`danbooru.js` 为 `18a1311edebb9a0f69aaf115e9871e3e71f66ad3c88307ed064edee4bcad153b`。工作树含并行批次修改，独立审核范围限本轮差异与直接消费方，全量测试覆盖当前工作树。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B02` → `PASS BATCH-TABLE B02`。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1974`。四项均退出 0。
- 按提交钩子 12 种代码后缀查 `Length -gt 20000`，实得 `src CODE_COUNT=0`、`tests CODE_COUNT=0`，`main.js=19380 B`。全文件扫描还包含 2 个源码数据文件和 101 个测试非代码文件超过 20 KB。
- 定向 `node --test --test-concurrency=1` 覆盖 `1098-catalog-start.test.mjs`、`611-normal-visit-tags.test.mjs`、`dashboard-routes.test.js`、`1098-port-credentials.test.mjs`、`danbooru-fetch-post.test.mjs`、集成及单元的 `port-observer` 与 `port-qualification`、`port-observer-query.test.js` 和两个 `rem-r1-*.mjs` 运行验证。实得 62 tests / 61 pass / 0 fail / 1 skipped，退出 0。跳过为当前八个候选口均已占用，旧用例无法构造一个空监听口。独立回环样本验证了实际生产入口的正反链和 S04 Chrome 徽标。
- 启动与页面证据来自回环服务、测试会话和临时数据库。未接入生产实例、真实 Pixiv 会话或实机代理控制器。对外资料仅用于核对公开 API 契约。

- 全量 `node --test --test-concurrency=1` 已独立运行完毕，实得 `NODE_EXIT=0`（0 fail）。本轮输出过滤器未保留 Node 默认 spec reporter 的测试总数与通过数，因此全量记录以实际退出码为准。定向及反例使用回环控制器，普通测试进程的 `R275_CLASH_RUNTIME_FILE` 置为 `NUL`。
- 复跑前后 15 个在审源文件、测试及运行夹具的清单指纹一致。按审核顺序以每行「文件 SHA-256 + 空格 + 相对路径」构成 UTF-8 清单，LF 分隔，最终 SHA-256 为 `5c74056b266bee29e34d09c16fb0c6e007290b2e99a39425a7075ba249b4f59d`。

## 裁决

F-02 已闭合。F-01.a、F-01.b 是两项阻断根因，F-03.a 是 F-01.a 在 S04 的联动回归。独立串测与结构门禁通过，运行反例仍触发 G-CAND-251 的节点互异义务。

CLOSING20_AUDIT_R2: FAIL
