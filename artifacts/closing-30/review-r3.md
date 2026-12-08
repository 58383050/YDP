# CLOSING-30 · B04 独立二审 r3

## 候选与范围

`BATCH=B04 / SEQ=239`。以上轮同席报告 `artifacts/closing-30/review-r2.md` 为基线，复核 F-01、F-02、F-03、F-04、F-09、F-10，以及整改差异、直接消费方与本轮指定门禁。

候选 HEAD 为 `b3664b9be705d242d4ed39a5c3ca877b5ed3c05e`。开始取证时对 `src/`、`tests/`、B04 两份账目和工作矩阵取指纹。按相对路径排序，逐文件汇入 UTF-8 路径、NUL、内容 SHA-256 的二进制摘要，共 1681 个文件，汇总 SHA-256 为 `44f59a2b825334e80c99642f5090706c0408b1e95d4b6d467c4b017cc691f802`。r2 记录 1680 文件，r3 新增一份迁移。

## 原阻断复核

| r2 问题 | r3 判定 | 独立运行与实际路径 |
| --- | --- | --- |
| F-01 · Y 目录分页与完成证据（seq 135，G-CAND-142） | 未闭合 | 两个 r2 样本通过。夹具按冻结原件 `:6044-6052、:6623` 观测到 `page=1,2`，取得全部 21 条。第 2 页返回无目录字段的对象时，真引擎给出 `failed_retryable / unfinished / checked=null`。同轮续跑测试仍保留冻结边界 9003，游标推进到 9001。第 2 页有目录外壳但条目损坏时仍会记作遍历结束，见下文。 |
| F-02 · 未发请求却标列表证据（seq 137/139/140/142） | 闭合 | `tests/integration/crawl/137-pixiv-partial-observation.test.mjs:109` 实走端口池、记录获取器、引擎和任务详情。无合格端口时请求调用数为 0，任务保留 `reason=no_eligible_port, evidence=null, aggregateState=pending`，UID 42 仍为 pending。`request-chain.js:8-10` 返回空 `tried`，`record-fetcher.js:89-94` 交付尝试事实，`fetch-facts.js:29-32` 据实标记。并验部分 UID、候选先到、无授权、全 404 和任务详情的真实账号装配。 |
| F-03 · 用响应条数充作总页数（seq 203，G-CAND-211） | 闭合 | `tests/integration/crawl/203-page-info-fetcher.test.mjs:16,66` 使用真 Pixiv 适配器、记录获取器和迁移库。已知 5 页回 4 条为 4/5。缺 `pageCount` 时 `record-fetcher.js:34-40` 保留 `pagesTotal=null`，`task-event-repository.js:39-46` 输出 `pageInfo=null`，`basicDetail=1 / validDetail=0`。 |
| F-04 · 复查登记改变发布集（seq 136，G-CAND-143） | 闭合 | `tests/integration/crawl/136-y-recheck-count.test.mjs:12,58` 经真库和引擎验证首轮发布 1 件，复查轮 `checked=1 / retained=0 / done=finished`，发布集合为空，登记行为 `checked`。`engine.js:86-95` 按旧作成功回执选择写入，`gates.js:17-20` 经同一 `repository.recordWork` 登记。`gates.js:25-40,58-64` 仍按原状态集合推进发布。`199-valid-detail.test.mjs:40` 与 `gates-flow.test.js:31` 分别覆盖 P 复查及旧作与新作同轮。 |
| F-09 · 宿主恢复后缓存替代序（PF-116 / GM-137） | 闭合 | `tests/unit/b12/832-name-order-host-fallback.test.mjs:6,22` 在 Windows 实跑。空 PATH 时给出完整排名，恢复 PATH 后原实例对 `A2,A02,A10` 返回 `[1,0,2]`，与新实例一致。`src/server/artist-panel/name-order.js:77-101` 清除已降级的当前 Promise，`routes.js:11,28-32` 继续消费同一排序器。归属接口的 474、SUP-06 直接回归通过。 |
| F-10 · 成果词汇旧锚点失效（seq 211，G-CAND-219） | 闭合 | `artifacts/B04/fill.json:188`、`artifacts/B04/rule-table.md:38` 和工作矩阵第 212 行均指到 `src/web/dashboard/pixiv-kpi-labels.js:3`。生产读点 `PixivKpiCards.vue:30,100`，词汇与主次级验证 `tests/unit/web/219-pixiv-kpi.test.js:32,53` 通过，组件挂载和窄屏回归亦通过。 |

### F-01 未闭合 · 后续页的无效作品条目仍能作为完成依据

类别为目录协议与遍历状态断裂，适用 REVIEW.md §1.1、§1.2。G-CAND-142（原件 `G_CURRENT_EFFECTIVE_CLEAN.json:900-903`）要求完成状态取自可信的抓取事实。本轮新增了目录外壳的失败判定（`src/server/platform/adapters/yandere.js:90-95`），但接收后续页时仍以原始数组长度判短页（`:111-113`）。`:117-148` 过滤无效条目并输出 `invalidPost=true`，`src/server/platform/works/record-fetcher.js:108-110` 仅以 `ok` 为准，`src/server/crawl/engine.js:199-202,230-243` 因取数成功与记录耗尽进入完成路径。

独立回环样本第 1 页是合法的 20 条，第 2 页 HTTP 200 正文为 `{"posts":[null],"tags":{}}`。探针实测适配器 `ok=true / invalidPost=true / works.length=20`，真引擎与任务详情为 `status=done / done=finished / checked=20`。样本中的 `null` 触发适配器既有的协议无效标记。根因仍是把不可信的后续页当成遍历结束依据。本条自 r1 延续至本轮，按 REVIEW.md §4.1 提交熔断分诊。

## 本轮差异与五项判据

### F-11 · Y 整账号分页覆盖上页的标签分类

类别为分页响应的元数据归属丢失，适用 REVIEW.md §1.1、§1.2。由本轮修正后可正常进入的多页目录路径触发。原有 Y 单页协议在 `tests/integration/platform/adapters.test.js:105-123` 验证 `{posts,tags}` 给出的分类随作品出料。GM-209、GM-309（原件 `GM_F03.json`）要求正常抓取再访问沿用并更新来源的真实元数据。

`src/server/platform/adapters/yandere.js:97-99` 每页重置 `queryTypes`，`:111,117-120` 在分页结束后用末页分类表解析全部作品。`src/server/platform/works/record-fetcher.js:113-115` 透传结果，`src/server/wiring/crawl-engine.js:28` 装配的 `createVisitAdmission` 将该字段写入 `work_meta`（`src/server/platform/works/metadata.js:21-27,64-85`）。`src/server/waterfall/repository.js:88,108` 经元数据公开读口送出分类，`src/web/waterfall/PreviewToolbar.vue:132-140` 将丢失的分类按默认 general 排列和着色。

同一回环夹具第 1 页给作品 9001 的 `first_character:character`，第 2 页给自己的 `second_copyright:copyright`。单页查询 9001 的名字与分类均正确。分页取数后第 1 页的 `first_character` 仍有名字，分类已丢，真实抓取任务最终在库中写入 `types={"audit_artist":"artist"}`。当第一页恰好 20 条，第二页是合法空页且分类表为 `{}` 时，库中该作品的分类全部变成 `{}`。两次任务均正常结束，说明问题发生在成功的目录路径。

### 直接消费方与账目

- 以真实迁移库和 `createPanelRoutes` 在回环 HTTP 复验 F-09。`GET /api/artist-panel` 在助手故障、同一路由实例恢复、新实例三次均返回 200，按 `nameRank` 排列分别为 `A2,A02,A10`、`A02,A2,A10`、`A02,A2,A10`。
- 迁移 037 独立用 SQLite 内存库复验。以版本 36 的 candidate、gate_pending、released、partial_released 各一行起步，经真 `migrate(db)` 升至 37，四行逐列全等，`foreign_key_check=0`。新增 checked 可写，同轮同源同作品唯一约束仍能拒绝第二行。发布、历史结算和备份读面继续过滤原有发布状态，`checked` 的生产读者是检查统计。
- 用原导出器在内存重生 B04 规则表，与盘上字节一致，SHA-256 为 `db6a78ecde821f8e491c0cde2e8c726f991943138c202430a9226b0d9efb84b4`。矩阵仍为 555 行、10 列，相比 HEAD 改动 24 行，前六列差异 0。24 行的实现位置、验收计划、实际证据、状态与 `fill.json` 全部相等，本轮八个相关 seq 为 8/8。同步后的 seq 135 状态仍受 F-01 反例阻断。
- 内存归属快照得到 `modules=506 / state=29`。审核读取实际调用面。`recordChecked` 的生产调用方是 `engine.js:89`。`listReached` 的生产读点是 `fetch-facts.js:32`。`panel-name-order` 登记仍在 `name-order.js:68`，读写集中于排序器闭包。各导出按自身职责交付分页解析、取数事实、发布门槛、名称排序或成果词汇。未见相关改动新增跨域内部访问、`extends` 或模块级可变状态。快照的文件名前缀提示仍为 138、140、141、142。138 属相邻 seq，140/141/142 的行为由 135、137、139 组合用例及来源读面断言核对。

| 最高要求 | 本轮判定 |
| --- | --- |
| 1 功能完整 | 未成立。F-01 的后续页反例和 F-11 的实存分类丢失均可运行复现。 |
| 2 模块化 | 所核改动沿导出函数、依赖注入与字段契约组合，检查统计在领域用例中独立可跑。体积、状态登记与继承项通过。F-01、F-11 的跨层契约分别列在问题池。 |
| 3 禁止补丁套补丁 | 所核检查事实与发布均由既有仓储及门槛承载。排序降级只服务助手故障时的读取，恢复后的下一次同输入回到宿主口径。 |
| 4 禁止给不存在的东西加判定、校验 | 新增的检查写入和取数尝试字段均有生产调用方。F-01 仍把含无效条目的响应当成完成证据。 |
| 5 良好修改空间 | 页总数、检查统计及 KPI 词汇各有可定位的权威来源。目录中作品和同页标签分类的归属在分页解析环节丢失，见 F-11。 |

## 独立门禁与结论

### 红态复现与定向绿态

对照 `rem-r2.md`、`rem-r2-red.log` 和 `rem-r2-red-f01b.log`，再用 Node 24.21.0 的 `node:module.registerHooks` 在测试子进程内逐项恢复 r2 的错误行为。每次用 `node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern <用例片段> <测试文件>` 运行单一用例。

| 项 | 恢复的行为 | 独立红态输出 |
| --- | --- | --- |
| F-01 分页 | `yandere.js:83` 改回从 0 开始的 `pid` 参数 | `135-y-resume-boundary.test.mjs:79` 退出 1，`posts_failed:read_failed`。 |
| F-01 正文 | `yandere.js:93` 恢复目录不兼容时的成功返回 | `135-y-resume-boundary.test.mjs:117` 退出 1，`Missing expected rejection`。 |
| F-02 | `fetch-facts.js:32` 恢复仅查 `outcome` | `137-pixiv-partial-observation.test.mjs:109` 退出 1，实际 `profile_all`，期望 `null`。 |
| F-03 | `record-fetcher.js:37` 恢复 `declaredPages ?? pages.length` | `203-page-info-fetcher.test.mjs:66` 退出 1，分母实际 4，期望 `null`。 |
| F-04 | `engine.js:89` 令复查也走 `submitCandidate` | `136-y-recheck-count.test.mjs:58` 退出 1，第二轮又出现一条 `released` 行，期望 `[]`。 |
| F-09 | `name-order.js:98` 保留降级缓存 | `832-name-order-host-fallback.test.mjs:22` 退出 1，恢复后的原实例仍给替代序。 |
| F-10 | 对照 r2 锚点与当前定义、消费方及三份账目 | `source-labels.js:105` 无该定义。当前三份账目统一命中新定义 `pixiv-kpi-labels.js:3`，成果卡用例通过。 |

原样候选定向运行退出 0，实际 `64 tests / 64 pass / 0 fail / 0 cancelled / 0 skipped`，耗时 29409.4447 ms。命令如下。

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  tests/integration/crawl/135-y-resume-boundary.test.mjs `
  tests/integration/crawl/135-source-progress-facts.test.mjs `
  tests/integration/crawl/136-y-recheck-count.test.mjs `
  tests/integration/crawl/137-pixiv-partial-observation.test.mjs `
  tests/integration/crawl/139-task-account-wiring.test.mjs `
  tests/integration/crawl/199-valid-detail.test.mjs `
  tests/integration/crawl/203-page-info-fetcher.test.mjs `
  tests/integration/crawl/gates-flow.test.js `
  tests/integration/platform/adapters.test.js `
  tests/unit/crawl/engine.test.js `
  tests/unit/web/135-source-progress-labels.test.js `
  tests/unit/web/211-pixiv-kpi-mount.test.js `
  tests/unit/web/219-pixiv-kpi.test.js `
  tests/unit/b12/832-name-order-host-fallback.test.mjs `
  tests/integration/attribution/reception.test.js `
  tests/integration/attribution/sup-06-coop-review-unique.test.js
```

### 结构门禁

| 命令 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B04` | 退出 0，`PASS BATCH-TABLE B04`，290 已实现、24 待依赖、1 未实现。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2079`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 nonG，`zip_compared=true`。 |
| `node tools/check-dispatch.mjs artifacts/closing-30/dispatch-review-r3.md` | 退出 0，`OK ... (11 lines)`。 |
| `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0 / CODE_FILES=1523 / MAX=19926`，最大文件 `tests/integration/waterfall/view.test.js`。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B04 artifacts/acceptance` | 退出 0。 |

### 回环复现命令

以下 PowerShell 命令在仓库根目录运行，同一次执行复现 F-01 和 F-11。HTTP 服务绑定 `127.0.0.1`，数据库在内存中。

```powershell
@'
import http from 'node:http';
import { once } from 'node:events';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createRecordFetcher } from './src/server/platform/works/record-fetcher.js';
import { setupCrawl, createTestEngine } from './tests/unit/crawl/_crawl-fixture.js';
import { createVisitAdmission } from './src/server/platform/works/metadata.js';
import { createTaskView } from './src/server/crawl/task-view.js';
import { createCounters } from './src/server/crawl/counters.js';
import { createSettlement } from './src/server/crawl/settlement.js';
import { createVersions } from './src/server/platform/works/versions.js';

const pageOne = Array.from({length: 20}, (_, index) => ({
  id: 9001+index, md5: 'page-one-'+index, width: 800, height: 600,
  file_url: 'https://example.test/y/'+(9001+index)+'.jpg', tags: 'audit_artist first_character',
}));
const pageTwo = [{id: 9021, md5:'page-two-0', width:800, height:600, file_url:'https://example.test/y/9021.jpg', tags:'audit_artist second_copyright'}];
const firstBody = {posts: pageOne, tags: {audit_artist:'artist', first_character:'character'}};
const secondBody = {posts: pageTwo, tags: {audit_artist:'artist', second_copyright:'copyright'}};
const requests = [];
const server = http.createServer((req, res) => {
  const q = new URL(req.url, 'http://127.0.0.1').searchParams;
  const page = Number(q.get('page') ?? 1);
  const tag = q.get('tags');
  requests.push({tag, page});
  const body = page === 1 ? firstBody
    : tag === 'bad-short' ? {posts: [null], tags: {}}
    : tag === 'empty-short' ? {posts: [], tags: {}}
    : secondBody;
  res.writeHead(200, {'content-type':'application/json'}).end(JSON.stringify(body));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const client = createMoebooruClient({origin:'http://127.0.0.1:'+server.address().port});
const fetcher = createRecordFetcher({clients: () => client});
async function run(accountUid) {
  const accounts = [{platform:'Y', accountUid}];
  const crawl = setupCrawl();
  try {
    const fetchRecords = () => fetcher.fetchAccountRecords('Y', accountUid, undefined);
    const engine = createTestEngine({
      ...crawl, admission: createVisitAdmission(crawl.db, {now:crawl.clock}),
    }, {accountsOf: () => accounts, fetchRecords});
    const round = crawl.rounds.ensureStartupRound();
    const {task} = crawl.scheduler.ensureTask({roundId:round.id, artistId:1, scope:'incremental'});
    await engine.executeTask(task);
    const counters = createCounters({
      repository:crawl.repository,
      settlement:createSettlement({repository:crawl.repository,listVersions:createVersions(crawl.db).listByWork}),
    });
    const view = createTaskView({db:crawl.db,repository:crawl.repository,counters,artistName:()=> 'Audit',clock:crawl.clock,accountsOf:()=>accounts});
    const saved = crawl.db.prepare('SELECT m.tags_json FROM work_source s JOIN work_meta m ON m.work_id=s.work_id WHERE s.source_pid=?').get('9001');
    const y = view.taskDetail(task.id).sourceProgress.find(row=>row.key==='Y');
    return {status:crawl.repository.getTask(task.id).status, done:y.done, checked:y.checked, saved:JSON.parse(saved.tags_json)};
  } finally { crawl.db.close(); }
}
try {
  const single = await client.fetchPosts({tags:'wrapped'});
  const records = await fetcher.fetchAccountRecords('Y','wrapped',undefined);
  const malformed = await client.fetchPosts({tags:'bad-short', fullCatalog:true});
  const success = await run('wrapped');
  const empty = await run('empty-short');
  const bad = await run('bad-short');
  console.log(JSON.stringify({
    single:single.works[0].tagTypes, recordFirst:records[0].tagTypes, recordLast:records.at(-1).tagTypes,
    wrapped:success, emptyShort:empty, malformed:{adapterOK:malformed.ok,invalidPost:malformed.invalidPost,workCount:malformed.works.length,run:bad}, requests,
  },null,2));
} finally {
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
'@ | node --input-type=module -
```

### 全量串行与终判

独立运行 `node --test --test-concurrency=1 --test-reporter=tap`，实际 `2952 tests / 2951 pass / 0 fail / 0 cancelled / 1 skipped`，`duration_ms 933180.1268`，退出 0。

全量结束后，HEAD 及 1681 个候选文件的指纹与开跑前一致。复查 `CODE_COUNT=0`，最大受限文件 19926 B。

F-02、F-03、F-04、F-09、F-10 共五项闭合。F-01 的后续页完成判定仍有实测反例，F-11 的合法跨页标签分类丢失已在真实写库链复现。两项阻断依 REVIEW.md §1 判定。

CLOSING30_AUDIT_R3: FAIL
