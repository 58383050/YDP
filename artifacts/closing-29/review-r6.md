# CLOSING-29 独立二审 r6

B02 / seq 1098。以 `artifacts/closing-29/review-r5.md` 为上一轮审核基线，复核 F-04、GM-196、`artifacts/closing-29/rem-r6.md`、本轮差异与直接消费方。

## 1. 候选与独立门禁

HEAD 为 `256f6a5eeab1879c566c39f10041622962b3c806`。对 `src/`、`tests/`、`artifacts/B01`、`artifacts/B02`、`artifacts/acceptance` 相对 HEAD 的修改和未跟踪文件，按 UTF-8 路径排序，依次散列路径、NUL 和原始文件字节的 SHA-256 摘要。开审 `FILES=141 SHA256=bfa42814390a4d814c9405a009e7e0cd8e14e96bb86e0e755e9bc89df0eb4d68 INDEX_COUNT=0`。

r5 报告保存了上轮总摘要。r6 以整改报告、当前 diff 与 r5 报告落盘后的文件修改时间交叉定位增量，共八个文件。生产差异集中在 `cover/fetcher.js`、`cover/generator.js`、`download/transfer.js`、`download/runner.js`，另有一份 F-04 用例和三个账目文件。

| 独立检查 | 结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2027`，exit 0 |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0，exit 0 |
| 按提交钩子的 12 种代码后缀递归检查 `src/`、`tests/` | `SCANNED=1500 CODE_COUNT=0 MAX=19942`，最大文件 `src/server/platform/port-pool.js` |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r6.md` | `OK … (11 lines)`，exit 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |
| `node --test --test-concurrency=1 --test-reporter=tap tests/integration/closing29/1098-f04-cooldown-authority.test.mjs tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs` | 8 tests / 8 pass / 0 fail / 0 skipped，1497.0553 ms，exit 0 |

扩大定向以 `node --test --test-concurrency=1 --test-reporter=tap` 运行 161 个文件。范围为 `tests/integration/{closing29,cover,download}`、`tests/unit/{cover,download,platform}` 的测试文件，以及 `tests/integration/platform/` 内 seq 92–94 和 `tests/integration/preview/95-cooldown-arbitration.test.mjs`。实测 437 tests / 435 pass / 1 fail / 1 skipped，163150.3777 ms，exit 1。跳过的是既有 r5 B1 监听故障夹具。失败为 `tests/integration/download/1066-alternate-size-binding.test.js:52–61` 的完成断言，夹具在固定次数的 `tick` 后读到 `running`。单独重跑该文件为 2 pass / 0 fail，exit 0。失败发生在成功尺寸校验路径，本轮执行器差异仅影响失败排期，未发现其与 F-04 的因果关联。

直接消费方核心定向以同一串行命令运行 28 个文件。覆盖 `closing29/1098-*`、平台 seq 92–94、预览冷却仲裁、封面优先级与退避、下载持续重试和流式取件，以及端口池、参数边界用例。实测 **101 tests / 101 pass / 0 fail / 0 skipped**，62530.4644 ms，exit 0。

串行全量 `node --test --test-concurrency=1 --test-reporter=tap` 实测 **2910 tests / 2909 pass / 0 fail / 1 skipped**，905954.6991 ms，exit 0。唯一跳过为 r5 B1 监听故障夹具，运行时报告候选端口均被外部占用，无法构造该场景。

结束复扫的候选指纹与开审一致，`FILES=141 INDEX_COUNT=0`。代码体积复扫仍为 `SCANNED=1500 CODE_COUNT=0 MAX=19942`，四支校验器、需求包核查和 diff 空白检查再次 exit 0。报告内复现命令摘出重跑，两次 `F04_LATER_429` 输出与 §2 一致。

## 2. F-04 生产路径验证

**F-04 未闭合。** 类别为跨层契约断裂、需求义务缺失及可复现运行缺陷，适用 `REVIEW.md` §1.1、§1.2、§1.5。`G_CURRENT_EFFECTIVE_CLEAN.json:597,600` 的 G-CAND-98 要求遵守 GM-196 规定的 429 冷却，并明确禁止切换代理绕过限流。

单次 429 的原始反例已得到覆盖。封面取图的 `httpGet` 读取头值，`src/server/cover/fetcher.js:94–101,132–146,171–192` 保留图片与元数据响应所带的 `Retry-After`，L61–66 先结算再回传期限。池在 `src/server/platform/port-pool.js:192–206` 登记冷却后释放槽位。独立运行的消费者用例 L45 验证排队任务直到到期才能拿到同一口，L128 验证生成器按池返回的期限排期。正式原图取件在 `src/server/download/transfer.js:89–93,128–136` 也保留头值，`src/server/download/runner.js:105–118` 消费池结算给出的等待时长。消费者用例 L170 实跑流式 429、到期再请求和落盘，L257 验证缓冲分支。

另用真实 Pixiv 客户端通过环回 HTTP 返回元数据 429。`fetchIllustPages` 的 HTTP 日期被封面生成器用于排期，测试输出为 `F04_METADATA {"requests":["/ajax/illust/1/pages"],"egress":[7911],"eligible":[7912],"timers":[30000],"result":{"ok":false,"reason":"cover_unavailable","retryable":true}}`。

### 同口在途响应延长冷却时，两条路径均提前重发

同一 Pixiv 账号的封面和原图可同时占用同一端口的共享槽。后到的 429 可以在前一项排定重试后继续延长该口冷却（`port-pool.js:111–120`）。`settleGrant` 在结算时返回剩余毫秒（L198–206）。`cover/generator.js:80–91,173–189` 和 `download/runner.js:105–118,26–37` 却在原定时到点后直接重新发起任务。重试丢失了原获授口与当前冷却期限的关系。`cover/fetcher.js:33–43` 和 `download/transfer.js:103–110` 会重新在池中选择端口，命中尚可授槽的 7912。整个过程从自动重试重新入池，绕过了同一次取件内对 429 的换口禁令。

独立复现使用真实共享端口池、封面生成器、下载执行器、SQLite 仓储及环回 HTTP。两个任务同时从 7911 发出。第一条 429 在 `t=0` 返回 `Retry-After: 30`。第二条在 `t=1000 ms` 返回 `Retry-After: 60`，7911 冷却延长至 `t=61000 ms`。执行第一个任务生产排期的回调时，池仅允许 7912。交换响应顺序，两条路径都在 `t=30000 ms` 实际从 7912 重发，原图先失败的轮次还完成了落盘。分别查询第 60,999 和 61,000 毫秒的候选，确认 7911 在后一时点才恢复资格。

```text
F04_LATER_429 {"first":"cover","deadline":61000,"eligibleAtRetry":[7912],"beforeDeadline":[7912],"atDeadline":[7911,7912],"requests":[{"kind":"original","port":7911,"at":0},{"kind":"cover","port":7911,"at":0},{"kind":"cover","port":7912,"at":30000}],"originalStatus":"failed"}
F04_LATER_429 {"first":"original","deadline":61000,"eligibleAtRetry":[7912],"beforeDeadline":[7912],"atDeadline":[7911,7912],"requests":[{"kind":"original","port":7911,"at":0},{"kind":"cover","port":7911,"at":0},{"kind":"original","port":7912,"at":30000}],"originalStatus":"completed"}
```

`1098-f04-cooldown-authority.test.mjs:16` 已覆盖池内期限只延长，消费者用例 `:128,170` 各只处理一次 429。复现将期限延长与两个真实重试消费者接在同一次运行里。`rem-r6.md` 的定向绿态证明单次期限的传递，报告对冷却期内禁止重发的结论仍需覆盖这条联动路径。

## 3. 账目与五项判据

内存执行批次表导出器得到 `REGENERATED_MATCH B01 true`、`REGENERATED_MATCH B02 true`。`artifacts/B02/fill.json:402–407` 和 `artifacts/B02/rule-table.md:64` 的 GM-196（seq 821）已同步为当前 `settleGrant`、`parseRetryAfterMs` 与两个生产消费点，旧 `Number(res?.retryAfter)` 锚点已移除。核到 16 个当前文件行号锚点，8 条配套用例均独立通过。G-CAND-98（seq 92）的三列与矩阵 555 行中的对应记录一致，规则表第 21 行相符。GM-196 的实现和证据锚点问题已闭合。两个账目仍填「已实现」，其冷却消费断言被 §2 的实际重发反证。

归属快照在内存重跑得到 `modules=498 seq=294/5 missing=0 state=29`。`cover/fetcher.js` 的输出服务于封面取件，仅由生成器消费；生成器的输出服务于封面生成与调度，由 `wiring/cover-domain.js` 装配。`download/transfer.js` 的取件和错误分类服务于原图传输，调用方为正式下载域和实例验收；`download/runner.js` 的执行循环由 `download/worker.js` 装配。端口池是登记的冷却状态持有者（`port-pool.js:45`）。本轮变动经注入对象、公开函数和结算结果传递，没有新增内部路径引用、继承或模块级可变状态。

1. **功能完整 · FAIL。** seq 92／821 仍有明确冷却期限内改口重发的可运行反例。
2. **模块化 · FAIL。** 导出职责、依赖方向、继承、状态登记与体积检查通过。两条直接消费链将可延长的冷却事实当成一次性等待时长，定时触发时与池的当前状态失配。
3. **禁止补丁套补丁 · FAIL。** 解析与冷却写入仍各自集中在 `parseRetryAfterMs` 和 `settleGrant`。两个定时回调会按旧期限从另一端口重发，形成限流旁路。
4. **禁止给不存在的东西加判定、校验 · PASS。** 新增期限字段有封面与下载的生产读点，未新增无调用方的公开面或重复的限流头解析。
5. **必须留下良好的修改空间 · PASS。** 本轮没有新增独立的冷却策略或第二处冷却状态。失败集中于两个既有重试入口如何消费池的当前期限。

## 4. 独立复现命令

在仓库根目录用 PowerShell 运行。时钟和两个域的定时器由夹具驱动，真实请求限定在环回地址。请求头只标记获授口，两个端口资格使用同一夹具账号。

```powershell
@'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import sharp from 'sharp';
import { openDatabase, migrate } from './src/server/db.js';
import { createPortPool } from './src/server/platform/port-pool.js';
import { httpGet, httpStream } from './src/server/platform/http-get.js';
import { createCoverGenerator } from './src/server/cover/generator.js';
import { createDownloadRepository } from './src/server/download/repository.js';
import { createDownloadWorker } from './src/server/download/worker.js';
import { createHttpTransfer } from './src/server/download/transfer.js';
import { createOriginalSink } from './src/server/download/writer.js';
import { assertOriginalFileAdmission } from './src/server/download/size-admission.js';
import { FULL } from './tests/unit/platform/port-pool-helpers.js';

const png = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: '#8899aa' },
}).png().toBuffer();

for (const first of ['cover', 'original']) {
  const second = first === 'cover' ? 'original' : 'cover';
  const start = 1796688000000;
  let now = start;
  const clock = () => now;
  const release = {
    cover: Promise.withResolvers(),
    original: Promise.withResolvers(),
  };
  const bothRequested = Promise.withResolvers();
  const requests = [];
  const server = http.createServer(async (req, res) => {
    const kind = req.url.slice(1);
    const requestedBefore = requests.some((entry) => entry.kind === kind);
    requests.push({ kind, port: Number(req.headers['x-fixture-port']), at: now - start });
    if (requests.length === 2) bothRequested.resolve();
    if (!requestedBefore) {
      const seconds = await release[kind].promise;
      res.writeHead(429, { 'Retry-After': String(seconds) }).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': png.length }).end(png);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const db = openDatabase(':memory:');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-r6-late-429-'));
  try {
    migrate(db);
    const artistId = Number(db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
    const workId = Number(db.prepare('INSERT INTO work(created_at) VALUES (1)').run().lastInsertRowid);
    const repo = createDownloadRepository(db);
    const task = repo.createTask({
      artistId, workId, pageIndex: 0, url: origin + '/original',
      targetRelPath: 'artist/original.png', stream: 1, ext: 'png', runEpoch: 1, now,
    });
    const pool = createPortPool({ now: clock });
    for (const port of [7911, 7912]) {
      pool.setQualification(port, { ...FULL, cookies: 'fixture' });
    }
    const tagged = ({ egress, headers, ...options }) => ({
      ...options, headers: { ...headers, 'x-fixture-port': String(egress.port) },
    });
    const timers = {};
    const schedule = (kind) => (fn, ms) => { timers[kind] = { fn, ms }; };
    const coverWritten = Promise.withResolvers();
    const cover = createCoverGenerator({
      cache: { read: () => null, has: () => false, write() { coverWritten.resolve(); } },
      factsOf: () => ({ workId, artistId, pageKey: null, relPath: null,
        versions: [{ source: 'P', sourcePid: '1', status: 'ok' }] }),
      priority: { pick: () => 'P' },
      clients: () => ({ fetchIllustPages: async () => ({ ok: true, pages: [{ coverUrl: origin + '/cover' }] }) }),
      session: () => ({ cookies: 'fixture', accountUid: 'u1' }),
      pool, fetchRemote: (url, options) => httpGet(url, tagged(options)),
      scheduleTimer: schedule('cover'),
    });
    const transfer = createHttpTransfer({
      pool, accountUidOf: () => 'u1',
      openSink: (entry) => createOriginalSink({ root, relPath: entry.target_rel_path }),
      verifyStreamed: assertOriginalFileAdmission,
      getStream: (url, options) => httpStream(url, tagged(options)),
    });
    const originalFailed = Promise.withResolvers();
    const originalWritten = Promise.withResolvers();
    let transitions = 0;
    const worker = createDownloadWorker({
      repo, transfer, rootOf: () => root, libraryRepo: { upsertFile() {} }, clock,
      runEpoch: 1, schedule: schedule('original'),
      onTaskSettled: () => (transitions++ === 0 ? originalFailed : originalWritten).resolve(),
    });
    const failure = {
      cover: cover.getCover({ workId, pageKey: null }),
      original: originalFailed.promise,
    };
    worker.start();
    await bothRequested.promise;
    assert.deepEqual(requests.map(({ port }) => port), [7911, 7911]);

    release[first].resolve(30);
    await failure[first];
    now += 1000;
    release[second].resolve(60);
    await failure[second];
    assert.equal(repo.getTask(task.id).status, 'failed');
    assert.equal(timers[first].ms, 30000);
    assert.equal(timers[second].ms, 60000);

    now = start + timers[first].ms;
    const eligibleAtRetry = pool.detailPorts({ accountUid: 'u1', capacity: false }).map(({ port }) => port);
    assert.deepEqual(eligibleAtRetry, [7912]);
    timers[first].fn();
    await (first === 'cover' ? coverWritten.promise : originalWritten.promise);
    assert.deepEqual(requests.at(-1), { kind: first, port: 7912, at: 30000 });
    const deadline = 1000 + timers[second].ms;
    const eligiblePorts = () => pool.detailPorts({ accountUid: 'u1', capacity: false }).map(({ port }) => port);
    now = start + deadline - 1;
    const beforeDeadline = eligiblePorts();
    now += 1;
    const atDeadline = eligiblePorts();
    assert.deepEqual(beforeDeadline, [7912]);
    assert.deepEqual(atDeadline, [7911, 7912]);
    console.log('F04_LATER_429', JSON.stringify({
      first, deadline, eligibleAtRetry, beforeDeadline, atDeadline, requests,
      originalStatus: repo.getTask(task.id).status,
    }));
  } finally {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}
'@ | node --input-type=module -
```

## 5. 结论

单次 429 的头值传递、原口授槽门禁和初始重试排期已验证，GM-196 账目已同步到当前实现。F-04 仍阻断。后到的 429 延长同口冷却后，先失败的封面和正式原图均可在延长后的期限内从另一合格端口重发。独立全量测试 0 fail，现有用例未覆盖该响应次序。按最高要求第 1–3 项及 `REVIEW.md` §1.1、§1.2、§1.5，本轮二审 FAIL。

CLOSING29_AUDIT_R6: FAIL
