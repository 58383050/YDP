# 账号关联确认等待排查

2026-12-14，基线 a84d0d9，Node v24.21.0。候选 442 的详情读本身很快。共用 Node 事件循环的同步端口聚合能独立复现长等待，抓取发布还有一处重复读取。两处均已改在原仓储或领域函数内。未改前端、接口、数据库结构或生产数据，未重启 PID 39748。修后 HTTP 数字来自独立回环服务，尚无部署后 3001 端口数据。

## 现场与定位

netstat -ano 确认 127.0.0.1:3001 由 node PID 39748 监听。用 node:sqlite DatabaseSync('.data/r275.db', {readOnly:true}) 查询。生产服务持续写入，分时样本行数会变化。

~~~sql
SELECT id, artist_id, platform, account_uid, status, length(evidence)
FROM binding_candidate WHERE artist_id=147 AND account_uid='26811762';
-- 442 | 147 | P | 26811762 | pending | 71
EXPLAIN QUERY PLAN SELECT * FROM binding_candidate WHERE id=442;
-- SEARCH binding_candidate USING INTEGER PRIMARY KEY (rowid=?)
~~~

~~~powershell
1..5 | ForEach-Object {
  curl.exe --noproxy "*" -sS -w " %{http_code} %{time_starttransfer} %{time_total}\n" http://127.0.0.1:3001/api/notifications/binding-candidates/442
}
~~~

全部 HTTP 200，均为 decision5021、#147、P、26811762、pending，证据为一条 homepage_link。五次首字节分别为 68.902709、0.994179、46.293116、25.354673、46.425140 秒，总耗时为 68.902770、0.994237、46.293158、25.354708、46.425171 秒。另一次 GET /api/health 在 2.015 秒超时，GET /api/notifications 用了 46.303411 秒。等待集中在首字节之前。

只读连接装配 createIdentityRepository 与 createNotificationWiring，调用 src/server/notifications/routes.js:39 的真实 handler。首次 3.404 ms，热态各测 1000 次均值，getCandidate 加 candidateView 0.0415 ms，artistDisplayName 0.0145 ms，sourceHref 单独样本 0.0007 ms，完整 handler 加 JSON 序列化 0.0563 ms。src/server/identity/candidate-reads.js:9 按主键读取并解析 JSON，src/server/wiring/notification-domain.js:25、78 接入画师名与候选，src/server/attribution/source-links.js:19 只生成链接。详情无外网或抓取队列等待。

## 两处主线程阻塞

端口监控页可见时由 src/web/dashboard/PortMonitorPage.vue:75、86、91 随抓取事件重取。src/server/crawl/port-observer.js:312 的 portsView 在主线程同步调用五次历史查询。旧查询以外层每行的 port 关联子查询求 MAX(id)，现有 (port, ts) 索引无法直接给出该口最大 id。现场两个端口分别有 15715、12672 行。连续多次刷新能累积等待。未取得现场逐请求调用栈，无法将每次 3001 等待精确拆给某几个后台调用。

同一个只读事务内以 33620 行 port_observation 对比 HEAD 与工作树两版仓储，按相同参数调用，五组结果均经 assert.deepStrictEqual。单位为毫秒。

| 查询 | 修前 | 修后 |
| --- | ---: | ---: |
| 每口最后观测 | 21511.59 | 2.77 |
| 历史已知节点 | 1317.83 | 24.17 |
| 当前采集节点 | 60.96 | 25.06 |
| 当前采集验证出口 | 1228.04 | 24.04 |
| 当前采集冲突 | 52.93 | 22.12 |

[选择] src/server/crawl/port-observation-repository.js:13、83、92、105、117 先分组求最新 id，再按主键读。无筛选用覆盖索引，有正文条件用顺序扫描。实测带节点条件按索引逐行回表 64.34 ms，顺序扫描 28.72 ms。替代方案为新增索引，本次不改生产库。先选本轮最新检查再判断验证与节点，历史展示则只在具名记录中选最新。

第二处为 src/server/crawl/publishing.js 的任务收尾、启动补发及封面恢复所调用的 applySimilarity。生产库只读重放第 1 轮，用计数函数替换 setWorkReleaseState，实际写调用均为 0。修前 4252 条回执触发 4253 次待发布集合读取，11608 ms。修后 4257 条回执读取 1 次，27.743 ms。两次均无新增发布。[选择] src/server/crawl/gates.js:38 按同轮唯一的来源和作品建立调用内 Map，成功后删除，用剩余行判定部分发布。保留回执顺序，避免逐条查库或跨请求维护缓存。

## 同进程 HTTP 复现

在仓库根目录用 node --input-type=module 从标准输入执行以下代码。只绑定回环随机端口，端口观察器使用独立采集代际，池仅提供无共享信息的读桩。预热后发候选请求并在同一事件循环同步读取一次端口视图，计时包含响应体解析。

~~~js
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createNotificationWiring } from './src/server/wiring/notification-domain.js';
import { sourceHref } from './src/server/attribution/source-links.js';
import { createCrawlRepository } from './src/server/crawl/repository.js';
import { createPortObserver } from './src/server/crawl/port-observer.js';
const db = new DatabaseSync('.data/r275.db', { readOnly: true });
const repo = createIdentityRepository(db);
const route = createNotificationWiring({ db, repo, review: { sourceHref } })
  .find(r => r.path.endsWith('candidates/:id'));
const observer = createPortObserver({
  repository: createCrawlRepository(db), candidates: [7911, 7912],
  pool: { exitSharedWithOtherAccount: () => null },
});
const server = http.createServer((req, res) => {
  res.end(JSON.stringify(route.handler({ params: { id: req.url.split('/').at(-1) } })));
});
server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + route.path.replace(':id', '442');
  await (await fetch(url)).text();
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    const request = fetch(url);
    const before = performance.now();
    observer.portsView();
    console.log('portsView', performance.now() - before);
    const response = await request;
    console.log(response.status, (await response.json()).artistName, performance.now() - start);
  }
  server.close();
  db.close();
});
~~~

基线单次 portsView 26307.11 ms，候选 26316.08 ms。最终五次视图 150.05、152.17、145.39、153.33、145.76 ms，候选 154.05、156.03、148.07、157.19、148.61 ms，均为 200 decision5021。没有对生产实例执行确认、否认、迁移或重启。

## 红绿与门禁

- 先写 tests/unit/crawl/637-publication-scan.test.mjs，旧实现 105 !== 1。改后与 gates.test.js 合跑 10/10。涵盖重复成功、同作品不同来源、部分发布和顺序。
- tests/unit/crawl/235-port-observation-plan.test.mjs 先以 219 前缀运行，红态出现 CORRELATED SCALAR SUBQUERY 1。改后验证查询计划、跨代、时钟回拨、缺失节点、验证失败与冲突。按历史节点职责归入 235，219、239 已有独立用例。最终两份新用例与 tests/integration/notifications/1046-binding-candidate-view.test.js 合跑 4/4。
- 以下相关单测和集成测试 341 tests / 341 pass / 0 fail / 0 skipped，74121.4 ms。未运行全仓测试。

~~~powershell
$files = Get-ChildItem tests/unit/crawl,tests/integration/crawl,tests/unit/notifications,tests/integration/notifications -File -Recurse | Where-Object Name -Match '\.test\.m?js$'
node --test --test-concurrency=1 @($files.FullName) tests/unit/web/1046-binding-candidate-entry.test.js
~~~

- 需求包 PASS_PACKAGE_CHECKS_ONLY。verify-batch-plan.mjs 为 PASS V1–V7，verify-schedule.mjs 为 PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table.mjs 对 B04、B08 均 PASS，verify-readers.mjs 为 PASS ZERO-READER keys=2227。
- node tools/export-contract.mjs --seqs 219,235,239,637,1046 --out 临时目录快照，SNAPSHOT modules=541 seq=408/5 missing=0 state=33。git diff --check -- src tests 无输出。按钩子代码扩展名 CODE_COUNT=0，两个源码 5466、6988 B，两份测试 1554、1560 B。无扩展名过滤的既有超限为 101 PNG 和 2 JSON。

## 第 2—5 项自证

2. 模块化。端口查询只在观测仓储，发布只在 gates。消费方接口未变，未新增深引用、继承或模块可变状态，临时集合仅存活于一次调用。
3. 单一实现。原查询与原循环就地替换，无弹窗旁路、超时兜底、缓存副本或数据库迁移。
4. 有效判定。latestIds 供四个现有读面调用，发布集合直接服务匹配、去重与部分发布。无预留公开方法或额外校验。
5. 修改空间。最新行分组规则只写一次，各口径独立保留筛选条件。发布后剩余集合直接推导阻塞画师，无第二份发布状态。
