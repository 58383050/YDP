# CLOSING-29 独立二审 r5

B02 / seq 1098。基线为 `artifacts/closing-29/review-r4.md`。复核 F-01、F-02、F-03、F-04、F-06、两项结构清理、r5 差异及直接消费方。

## 1. 候选与独立门禁

HEAD 为 `256f6a5eeab1879c566c39f10041622962b3c806`。沿用 r4 的内容指纹口径，对 `src/`、`tests/`、`artifacts/B01`、`artifacts/B02`、`artifacts/acceptance` 相对 HEAD 的改动与未跟踪文件，按 UTF-8 路径排序后依次散列路径、NUL 和文件原始字节的 SHA-256 摘要。开审为 `FILES=138 SHA256=0cbd810393c7b751b4777531869dbe6246a83613f4ef7cad2028dc45b240df77 INDEX_COUNT=0`。r4 报告保留 128 文件的总摘要。本轮依据 r4 的文件锚点、整改记录、当前 diff 和文件修改时间定位增量。

| 命令或检查 | 独立结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖，exit 0 |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2027`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0，exit 0 |
| `Get-ChildItem src,tests -File -Recurse`，按钩子 12 种后缀扫描 | `SCANNED=1499 CODE_COUNT=0 MAX=19942`，最大文件 `src/server/platform/port-pool.js` |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r5.md` | `OK … (11 lines)`，exit 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |

定向执行 `node --test --test-concurrency=1 --test-reporter=tap <218 个文件>`，结果为 **642 tests / 641 pass / 0 fail / 1 skipped**，262282.187 ms，exit 0。文件由 `tests/integration/{closing29,platform,preview,download,cover,image}` 与 `tests/unit/{platform,arbitration,preview,download}` 直接收集 `*.test.js`、`*.test.mjs`。唯一跳过是既有 r5 B1 的监听故障夹具，TAP 报告该环境无法构造。

单独执行 `node --test --test-concurrency=1 --test-reporter=tap <tests/integration/closing29 下的六个测试文件>`，**23 tests / 23 pass / 0 fail / 0 skipped**，8206.2143 ms，exit 0。

另串行执行 `tests/unit/b12/946-port-pool-query.test.mjs`、`tests/unit/b12/946-r8-first-port.test.mjs` 与 `tests/integration/settings/516-verified-source-joins-orders.test.mjs`，复核候选口排序、同批成功记录和三套来源顺序，**11 tests / 11 pass / 0 fail / 0 skipped**，exit 0。

全量执行 `node --test --test-concurrency=1 --test-reporter=tap`，**2906 tests / 2905 pass / 0 fail / 1 skipped**，927912.4162 ms，exit 0。唯一跳过同定向测试。

结束后复算 `FILES=138 INDEX_COUNT=0`，候选 SHA-256 与开审逐字一致。体积复扫 `SCANNED=1499 CODE_COUNT=0 MAX=19942`，四支校验器、B01 补充校验、需求包核查和 diff 空白检查各自 exit 0。

## 2. 逐项复核


执行席红态日志 `rem-r5-red.log` 为 21 项、10 通过、11 失败。逐项核对失败名称与本轮用例，包含相对 URL、重登抢先、等待排位、HTTP 日期和缓存退出点。独立定向验证在未改动候选上运行。

### F-01 · 闭合 · 验收与正式下载消费同一地址

seq 88／G-CAND-94。实例验收 `src/server/platform/adapters/registry.js:150–185` 将适配器的 `work.fileUrl` 原值交给 `downloadPlanOf` 和传输链。正式消费者从活跃来源工厂取得同类 Moebooru 客户端（`src/server/wiring/platform-clients.js:33–36`），由卡片解析器交出原值（`src/server/download/card-resolver.js:91,109–122,165–175`），再由 `src/server/download/service.js:142–156` 调同一准入函数。独立复跑 `tests/integration/closing29/1098-f01-instance-download-chain.test.mjs:78,121,131,143,166`。绝对地址可验收并按正式规则建单，相对地址两条路径均拒绝且未置 active、未建单。真实适配器空 ID 和 null 条目在协议阶段拒绝。另以真实注册表、生产客户端工厂、卡片解析器与下载仓储连跑，相对地址在 `original_image` 拒绝且工厂未构造客户端，同一实例交付绝对地址后成功启用并创建任务，得到 `F01_REGISTERED_FACTORY {"relative":{"passed":false,"stage":"original_image","client":false},"absolute":{"passed":true,"state":"active","created":true,"receivedPath":"/data/1.png","targetRelPath":"alice/127.0.0.1_6057 1 alice.png"}}`。

结构清理闭合。身份有效性由 `src/server/platform/adapters/yandere.js:93–117` 提供，`registry.js:127–134` 消费 `invalidPost`。空作品列表在 L150–152 处理，随后直接读取首项及 URL。原 r4 的第二次身份判定已移除。

### F-02 · 闭合 · 在途重登信号由收口后恢复轮消费

seq 90／G-CAND-96。生产回调在 `src/server/main.js:148–161` 等待资格登记后调用恢复入口。 `src/server/platform/refresh.js:264–278` 先记录活动轮已有恢复请求，L166–174 写入失败事实，L194–203 收口后重新读取待办。端口池在 `src/server/platform/port-pool.js:432–436` 以获授凭据比较保护新登记资格。独立复跑 `tests/integration/closing29/1098-f02-reauth-resume.test.mjs:25,53,124`，真实池复现了新凭据已获授、旧响应后到的次序。恢复请求先返回 `deferred:true`，随后同进程用新凭据完成第二轮，待办清零。

### F-03 · 闭合 · 排位只计同槽类且有共同可竞争端口的等待者

seq 94／G-CAND-100。池的仲裁与排位分别在 `src/server/platform/port-pool.js:249–269,274–301`，共同使用 `rankOf` 与 `portAvailableForTask` 的资格事实。排位同时过滤指定端口与槽类。 `src/server/preview/detail-channel.js:32–45` 将准入等候与实际开始分别报告，`src/server/preview/detail-queue.js:135–174` 投影到 `src/server/preview/routes.js:74–79`。独立复跑 `tests/integration/closing29/1098-f03-queue-projection.test.mjs:20,43,70` 及 `tests/integration/platform/94-preview-download-fairness-consumers.test.mjs:14,43`。只可竞争 7912 的等待者和已晋升的普通图片下载均未占 7911 Ajax 的当次排位。释放 Ajax 时详情开始，普通图片任务继续等待自身槽位。

### F-04 · 未闭合 · 封面丢失限流头，正式下载在冷却期改口重发

**类别为跨层契约断裂、需求义务缺失及可复现运行缺陷（REVIEW §1.1、§1.2、§1.5）。** seq 92／G-CAND-98、GM-196。r4 的解析器分歧已闭合。 `src/server/platform/port-pool.js:192–206` 用 `src/server/platform/failure.js:66–72` 解析日期与秒数，并先登记冷却再释放槽。 `markRateLimited` 在 L111–120 为内部写入点，L457–460 不再导出。独立复跑 `tests/integration/closing29/1098-f04-cooldown-authority.test.mjs:16,31,65,70`，冷却只延长，HTTP 日期能进入截止值，到期会唤醒等待者。两项指定结构清理均通过。

生产封面调用链为 `src/server/http/routes.js:150–160` → `src/server/wiring/cover-domain.js:19–31` → `src/server/cover/generator.js:37,105` → `src/server/cover/fetcher.js:162–176`。 `src/server/platform/http-get.js:149–162,261–269` 已采集 `Retry-After`。封面图像请求在 `fetcher.js:88,95–96` 只传 `outcome`，元数据请求在 L130–131、L163–165 也只传分类。L61 调用本轮复核的池结算时，`result.retryAfter` 已丢失。L198–205 于是未登记冷却就释放槽位。r5 的绿用例直接向 `grant.release` 提供头值，覆盖了解析与结算，真实封面链的头值遗失发生在这一入口之前。该反例属于 r5 所修冷却契约的直接调用链。

独立复现用环回 429、真实 `httpGet`、真实封面取图器及真实端口池。两个普通图片槽已占用，封面占第三槽，另一个封面任务已排队。上游响应一到，排队任务在冻结时钟下立即拿到同一端口。对照运行中，默认 Pixiv 正式原图使用的流式传输保留了头值，对应端口进入冷却且下一任务仍等待。

```text
F04_CONSUMER {"mode":"cover_image","receivedHeader":"Tue, 08 Dec 2026 00:00:30 GMT","firstEgress":7911,"finished":{"ok":false,"reason":"cover_unavailable","retryable":true},"available":[7911],"nextGrant":7911}
F04_CONSUMER {"mode":"download_streamed","receivedHeader":"Tue, 08 Dec 2026 00:00:30 GMT","firstEgress":7911,"finished":{"error":"download_http_429","propagatedHeader":"Tue, 08 Dec 2026 00:00:30 GMT"},"available":[],"nextGrant":null}
```


正式流式传输保留头值后，自动重试仍能绕过本次 429。本轮候选的接线 `src/server/wiring/download-domain.js:109–126` 将同一个池传给下载域，`src/server/download/domain.js:105–115` 将其交给正式原图传输。 `src/server/download/transfer.js:102–106,127–129` 在本次取件收到 429 后正确冷却获授口并上抛错误。 `src/server/download/runner.js:13,99–116` 随后用固定 3 秒安排原任务重试，未消费冷却期限。重试回到 `transfer.js:102–106` 时从所有合格口重新选口，原口处于冷却，另一口遂接到同一请求。

用迁移后的内存 SQLite、实际下载仓储与执行器、真实端口池和 `httpStream` 环回夹具独立复现。两个口资格属于同一测试账号。服务器为 7911 返回 429 与 30 秒 HTTP 日期，为 7912 返回可完整解码的 PNG。用执行器交给生产定时接缝的实际延迟推进时钟后，同一个任务在 3 秒时从 7912 重发同一个地址，并完成落盘。

```text
F04_DOWNLOAD_RETRY {"taskId":1,"failed":"failed","reason":"download_http_429","until":1796688030000,"eligible":[7912],"retryMs":3000,"requests":[{"port":7911,"at":1796688000000,"path":"/original.png"},{"port":7912,"at":1796688003000,"path":"/original.png"}],"final":"completed","wrote":true}
```

两条路径属于同一个问题类别。封面在结算前丢失平台冷却事实，正式下载在调度下一次尝试时丢失同一事实。权威原件 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-98 明确要求 429 遵守 GM-196 冷却/退避，并禁止通过切换代理绕过平台限制。

### F-06 · 闭合 · 同键未提交的新字节与已提交配对分离

seq 100、101、1086–1088。 `src/server/preview/cache-store.js:15–18,65–87` 将内容摘要纳入字节文件名，以元数据改名为提交点。L98–141 清临时文件与无元数据引用的字节。这保留了同键替换中断前的旧字节与旧到期时间。

`rem-r5.md` 将 `tests/integration/closing29/1098-f06-integrity-and-temp-bytes.test.mjs:117` 描述为子进程走完整预取与详情链。实际夹具 `tests/integration/closing29/_f06-crash-writer.mjs:7–27` 直接调用两次 `store.write`，其覆盖面是持久层提交。为核 r4 的完整路径，另以两份可完整解码的静态 PNG 运行 `createHdFetcher → createPreviewCache.prefetch/get → store.write`，在第二次字节改名后、元数据改名前退出 79。新进程走 `cache.get`，读回旧红图、旧期限，孤儿已清且未重新取图。

```text
F06_PROCESS_EXIT {"exit":79,"before":[".bin",".bin",".json",".part"],"after":[".bin",".json"],"expiresAt":11000,"pixel":[255,0,0],"refetch":0}
```

## 3. 账目与五项判据


机检逐列对照 seq 88、90、92–95、99–101、1086–1088。矩阵共 555 数据行，所核 12 行的实现位置、证据和状态全部同 `artifacts/B02/fill.json` 一致，所引 `src/`、`tests/` 文件范围均存在。内存重跑规则表生成器得 `REGENERATED_MATCH B01 true`、`REGENERATED_MATCH B02 true`。内存截获 `tools/export-contract.mjs --seqs 9,49,60,76,88,90,92-101,536,1086-1088,1098` 得 `modules=498 seq=294/21 missing=0 state=29`。

**账目阻断（REVIEW §1.1）。** 本轮 F-04 改动的直接义务 GM-196／seq 821 仍在 `artifacts/B02/fill.json:402–407` 及同步生成的 `artifacts/B02/rule-table.md:64` 以旧版 `port-pool.js:306–310` 的 `Number(res?.retryAfter)` 片段证明冷却。该位置现为 `hasEligiblePort` 且该解析片段零命中。现行期限在 `src/server/platform/failure.js:66–72` 与 `src/server/platform/port-pool.js:192–206`。seq 92 的更新证据证明池收到完整头值后能结算，尚不能支持封面与正式下载都遵守 429 冷却的结论。此处仅复核本轮改及的义务锚点。

1. **功能完整 · FAIL。** F-01、F-02、F-03、F-06 的 r4 问题已有可运行证据。F-04 仍可在冷却窗口内实际授槽和重发，GM-196 的原有账目证据也失效。
2. **模块化 · FAIL。** r5 的边沿已核对导出面和直接调用方。端口仲裁、端口存在性候选排序、近期成功事实各有独立职责。移除对应职责时各模块输出一并失去用途。 `port-success-log.js:4` 新增登记与工厂闭包的唯一写口 `record`、读口 `hasSince` 一致，调用方在 `port-pool.js:48,387–394`。其余活动状态仍由登记的池或各自工厂持有。新增范围无 `extends`，体积通过。F-04 在 HTTP → 封面 → 池、池 → 取件 → 执行器两处接缝丢失同一限流事实，实际运行契约失配。
3. **禁止补丁套补丁 · FAIL。** URL 准入、限流头解析与缓存提交点已有单点权威。正式下载执行器以独立的 3 秒定时从另一口重发同一请求，实际绕过池已登记的限流期限，见 F-04。
4. **禁止给不存在的东西加判定、校验 · PASS。** `registry` 的重复身份校验和池的测试专用公开方法均清除。当前调用方只经池结算入口。
5. **必须留下良好的修改空间 · PASS。** 本轮的候选端口资格、队列排序、成功事实日志与持久配对各自集中维护。账目锚点问题归第 1 项。


## 4. F-04 自动重试复现命令

在仓库根目录运行。环回服务用请求头区分两个模拟获授口，其余路径使用真实下载执行器、仓储、传输、端口池与原图校验。输出见 §2 的 `F04_DOWNLOAD_RETRY`。

```powershell
@'
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import sharp from 'sharp';
import { openDatabase, migrate } from './src/server/db.js';
import { createPortPool } from './src/server/platform/port-pool.js';
import { httpStream } from './src/server/platform/http-get.js';
import { createDownloadWorker } from './src/server/download/worker.js';
import { createDownloadRepository } from './src/server/download/repository.js';
import { createHttpTransfer } from './src/server/download/transfer.js';
import { createOriginalSink } from './src/server/download/writer.js';
import { assertOriginalFileAdmission } from './src/server/download/size-admission.js';
import { FULL } from './tests/unit/platform/port-pool-helpers.js';

let now = 1796688000000;
const clock = () => now;
const until = now + 30000;
const requests = [];
const png = await sharp({ create: { width: 1700, height: 770, channels: 3, background: '#8899aa' } }).png().toBuffer();
const server = http.createServer((req, res) => {
  const port = Number(req.headers['x-fixture-port']);
  requests.push({ port, at: now, path: req.url });
  if (port === 7911) res.writeHead(429, { 'Retry-After': new Date(until).toUTCString() }).end();
  else res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length }).end(png);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const db = openDatabase(':memory:');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-audit-r5-download-'));
try {
  migrate(db);
  const artistId = Number(db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
  const workId = Number(db.prepare('INSERT INTO work(created_at) VALUES (1)').run().lastInsertRowid);
  const repo = createDownloadRepository(db);
  const task = repo.createTask({
    artistId, workId, pageIndex: 0,
    url: 'http://127.0.0.1:' + server.address().port + '/original.png',
    targetRelPath: 'artist/original.png', stream: 1, ext: 'png', runEpoch: 1, now,
  });
  const pool = createPortPool({ now: clock });
  for (const port of [7911, 7912]) pool.setQualification(port, { ...FULL, cookies: 'fixture' });
  const transfer = createHttpTransfer({
    pool, accountUidOf: () => 'u1',
    openSink: (task) => createOriginalSink({ root, relPath: task.target_rel_path }),
    verifyStreamed: assertOriginalFileAdmission,
    getStream: (url, { egress, ...options }) =>
      httpStream(url, { ...options, headers: { 'x-fixture-port': String(egress.port) } }),
  });
  const timers = [];
  const settled = [Promise.withResolvers(), Promise.withResolvers()];
  let transitions = 0;
  const worker = createDownloadWorker({
    repo, transfer, rootOf: () => root, libraryRepo: { upsertFile() {} }, clock, runEpoch: 1,
    schedule: (fn, ms) => timers.push({ fn, ms }),
    onTaskSettled: () => settled[transitions++].resolve(),
  });
  worker.start();
  await settled[0].promise;
  const failed = repo.getTask(task.id);
  const eligible = pool.detailPorts({ accountUid: 'u1', capacity: false }).map((x) => x.port);
  const retry = timers.shift();
  now += retry.ms;
  retry.fn();
  await settled[1].promise;
  const final = repo.getTask(task.id);
  console.log('F04_DOWNLOAD_RETRY', JSON.stringify({
    taskId: task.id, failed: failed.status, reason: failed.last_error, until, eligible,
    retryMs: retry.ms, requests, final: final.status,
    wrote: fs.existsSync(path.join(root, final.target_rel_path)),
  }));
} finally {
  db.close();
  fs.rmSync(root,{recursive:true,force:true});
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
'@ | node --input-type=module -
```

## 5. 结论

F-01、F-02、F-03、F-06 与指定的两项结构清理闭合。F-04 的两条生产路径仍可在明确冷却期限内授槽或改口重发，直接对应的 GM-196 账目仍引旧实现。独立测试、体积及校验门禁通过，候选指纹一致。依据最高要求第 1–3 项及 REVIEW §1.1、§1.2、§1.5，本轮二审 FAIL。

CLOSING29_AUDIT_R5: FAIL
