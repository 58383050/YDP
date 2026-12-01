不通过（FAIL/5）

# B12 M5 独立全量二审

## 候选与范围

`node D:/tmp/b05-fp.cjs` 实测 `FILE=1349 BYTES=96970 SHA=947530094c3d50ec8f3b512c8b3f951854a49129518b23bd0653af9ace067ff3`，与派单一致。对照原件 PF-118、GM-076、GM-329、FS012、PF-029，采用 `artifacts/B12/rulings.md:43,74,84-93,116-124` 及 `artifacts/B12/debt.md:13,16-17` 的裁决口径。以候选源码、用例及本轮运行结果独立判定。

## 九项核验

| # | 验收项 | 判定与证据 |
| --- | --- | --- |
| 1 | 946 三站专属缺失信号与临时故障反例 | **闭合**。`work-status.js:57-105,141-175` 按端点、读取结果和正文判定。离线重放三站存活、缺失及断线的留存字段，分别得到 `present`、`not_found`、`inconclusive`。错路由 404、裸 404、401、半读、403 challenge 为 `inconclusive`。单口 `http_404` 与 `source_not_found` 都由 `failure.js:22-41` 判为 `temporary`。 |
| 2 | 946 同批成功证据与池健康 | **F-01**。既有资格登记加缺失响应即可写入永久失效，同批没有成功请求也能通过。 |
| 3 | 946 原口、备用口资格及登录身份 | **F-02**。初查走直连，确认走无 Cookie 的池请求。不同账号资格的备用口进入同一次确认。池已有冷却过滤与五口上限。 |
| 4 | 946 多口一致、存在及不可判的停机条件 | **F-03**。已有用例证明有效 `present` 与不可判都会立即结束确认，P 的真实匹配 envelope 能保持 `available`。错误 PID 的 envelope 也被判成 `present`。 |
| 5 | 946 三态写入真实来源行与后续恢复 | **F-04**。`released-facts.js:36-45` 投影真实 `work_source.id`，`repository.js:83-106` 将来源行交给下载读面。复跑 8 条作品下载集成用例，覆盖 P/Y/D 置位、D 空列表触发单作品端点、临时失败不换站及取件成功恢复临时失败。已确认失效的来源在正常抓取成功后仍未恢复。 |
| 6 | 960 现行来源面 G 缺席 | **闭合**。`960-g-source-absent.test.mjs:24-54` 四条用例均通过。真实迁移库的三套排序、可选源、注册表、设置 GET handler 与客户端工厂均覆盖。排序与可用源保留 P/Y/D，注册表保留既有 K 登记，工厂以显式来源分支返回 P/Y/D 客户端，对 G 返回 `null`。 |
| 7 | 857 暂缓仍抓取 | **闭合**。`857-snooze-keeps-fetch-scope.test.mjs:45-64` 两条用例均通过。真实 `source_reminder_snooze` 的到期及次数写入可读，同画师经启动登记写入真实 `crawl_task`。从 `artist_fetch_scope` 移出后，登记不再建任务。 |
| 8 | 模块边界、唯一实现及公开接口 | **F-05**。生产接线共用既有 `classifyOutcome`、`isChallenge`、`availability`、`existencePorts()`。新增三个仅测试调用的导出违反最高要求 4。 |
| 9 | 定向、B12、全量门禁、体积与归属 | **闭合**。定向 142/0，B12 275/0，全量 2519 pass／0 fail／1 skip。四校验器通过，`CODE_COUNT=0`，归属 `missing=0`。 |

## 阻断与复现

### F-01 同批成功证据缺失时仍会确认删除（REVIEW.md §1.1）

R-05 第 1、4 点和 R-06 第 4 步要求本批还有其他抓取成功，以证明线路、登录和站点取数仍正常。`src/server/wiring/download-domain.js:33-44` 只交付 `pool.existencePorts()`，该读面在 `src/server/platform/port-pool.js:70-83,106-110,214-224` 消费已登记资格、冷却与槽位，没有本批成功条件。`src/server/platform/works/work-status.js:122-136,222-233` 遍历非空列表后直接写永久失效。

附录 A 的 `ONE` 与 `TWO` 只发生 404，两种容量都写成 `unavailable_confirmed`。一口时甚至只有一次正确作品端点响应，初查的 `/pages` 走直连。复现独立于是否允许可用口数不足时缩减确认数量。应在永久确认之前消费同一批次真实成功事实。

### F-02 初查和复核没有保持已核验的出口及登录身份（REVIEW.md §1.1）

R-05 要求原口及合格备用口、Cookie 与账号一致。`src/server/download/card-resolver.js:47-55` 初查只把会话 Cookie 传给 `fetchIllustPages`，未传 `egress`（`src/server/platform/adapters/pixiv.js:131-133` 与 `src/server/platform/http-get.js:52-60`）。随后 `src/server/wiring/download-domain.js:33-43` 固定调用无 `accountUid` 的池选择，向 `createWorkExistenceProbe` 省略请求头，`src/server/platform/works/work-status.js:141-145,184-202` 只透传出口。池在任务没有 `accountUid` 时不执行账号过滤（`port-pool.js:106-109,214-218`）。

附录 A 的 `TWO` 中端口 7911 和 7912 已分别登记给不同账号，实际请求轨迹为 `direct,pool,pool`，两次确认都没有 Cookie，并写入永久失效。应让确认串复用初查的已核验身份及其原口，并按匹配资格取备用口。

### F-03 Pixiv 正文 PID 不匹配仍判存在（REVIEW.md §1.1）

R-06 三态口径要求正确端点返回匹配 ID。`src/server/platform/works/work-status.js:74-80` 已解真实 envelope，但判断式右半使用 `payload?.illustId != null`。附录 A 实测请求 PID 9402、正文两个 ID 都为 9403，仍返回 `present`。真实下载链在 `work-status.js:128-135,227-229` 因此提前结束复核，并调用 `recover` 清除目标行已有的临时失败。应以目标 PID 与可信作品 ID 的一致性作为存在证据。

### F-04 正常抓取已失效作品后不能恢复（REVIEW.md §1.1、§1.5）

R-05 第 6 点及 R-06 第 5 步要求后续正常抓到即回 `available`。`src/server/download/card-resolver.js:123-135` 在下载解析前排除 `unavailable_confirmed`；`work-status.js:210-214,227-229` 的恢复入口仅由下载解析消费。正常抓取走 `src/server/crawl/engine.js:45-50` 至 `src/server/platform/works/admission.js:102-152`，再次成功识别同一来源行时没有调用 `availability.markRecovered`。附录 A 实测 `REVISIT result=revisited sameRow=true status=unavailable_confirmed`，随后真实下载入口未请求该来源便返回 `card_source_unavailable`。

应将完整成功的重访接到既有恢复写入口。现有下载集成用例只覆盖 `failed_temporary → available`（`946-work-status-download.test.mjs:128-143`），无法检出此粘滞情况。

### F-05 测试专用导出进入生产模块公开面（REVIEW.md §1.4）

`src/server/platform/works/work-status.js:57,113,122` 将 `classifyWorkSignal`、`needsAbsenceProbe`、`confirmWorkAbsence` 导出。运行 `rg -n 'classifyWorkSignal|needsAbsenceProbe|confirmWorkAbsence' src tests -g '*.js' -g '*.mjs'`，生产命中只在定义及本文件内部调用（第 132、218、222 行），唯一外部导入方为 `tests/unit/b12/946-work-status.test.mjs:11-15`。接线只消费第 141、184、209 行的三个工厂（`src/server/wiring/download-domain.js:13-17,33-44`）。应经实际生产接口验证这些判定，收回三个内部导出。

### 其余结构核对

- `work-status.js` 的探测、复核、落状态协调都随作品存在性问题撤销。下载装配、站点客户端装配和瀑布流来源投影分别拥有各自的输出，消费方通过函数和约定的来源行字段取值。检查本轮新边未发现跨模块读取私有实现或新增继承。
- `work-status.js:9-10` 与 `identity/artist-existence.js:3,44` 共用挑战谓词。作品及画师的置位经 `works/availability.js:7-8,22-49` 的统一分类与写入口，画师写侧在 `works/artist-unavailable.js:56`。端口候选上限由 `port-pool.js:39,214-224` 提供。站点正文判定与存储层各保持一个实现。
- `main.js:61,109` 的工厂实例持有客户端缓存，`wiring/platform-clients.js:8-24` 是其唯一读写点。作品状态机按次请求与写库，无新增模块级可变状态。快照登记数为 20。

## 独立门禁

Node `v24.21.0`。以下命令从仓库根运行。

| 门禁 | 命令与实测结果 |
| --- | --- |
| 本轮变更用例 | `node --unhandled-rejections=strict --test --test-concurrency=1 --test-reporter=tap` 加派单所列 5 个测试文件。26 项，26 pass，0 fail。 |
| 按 seq 定向 | 同一命令加 `tests` 下 seq 前缀为 946、960、857 的用例及 `tests/unit/platform/egress-whitelist.test.js`，30 个文件。142 项，142 pass，0 fail。 |
| B12 回归 | 同一命令加 `tests/unit/b12` 和 `tests/integration/b12` 全部 93 个测试文件。275 项，275 pass，0 fail。 |
| 全量串行 | `node --test --test-concurrency=1 --test-reporter=tap` 退出 0，2520 项，2519 pass，0 fail，1 skip，0 cancelled。 |
| 规则包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 输出 `PASS_PACKAGE_CHECKS_ONLY`，`files=102`，`zip_compared=true`。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B12` → `PASS BATCH-TABLE B12`（账面 153／3／6）。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1832`。均退出 0。 |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 -and $_.Name -match '\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' }`，`CODE_COUNT=0`。最大代码文件为 `526-batch-persist.test.js`（19,912 B）。两个数据 JSON 超过 20 KB。 |
| 归属快照 | 按 `node tools/export-contract.mjs --seqs 946,960,857` 的参数执行原脚本，进程内截获快照输出以遵守报告唯一路径。实际输出 `SNAPSHOT modules=447 seq=256/3 missing=0 state=20`。seq 857／946／960 分别 1／27／1 个归属文件。 |
| 候选复核 | 完成执行后再次运行 `node D:/tmp/b05-fp.cjs`，`FILE=1349 BYTES=96970 SHA=947530094c3d50ec8f3b512c8b3f951854a49129518b23bd0653af9ace067ff3`。 |

## 附录 A · 下载链缺失与恢复复现

用内存迁移库、真实下载装配、平台客户端工厂、瀑布流来源读面以及真实端口池。发布集合用一条固定输入，HTTP 由 Undici MockAgent 应答并禁止外网，以便记录生产代码实际选择的传输方式和请求头是否带 Cookie。用 `createAdmission` 模拟正常抓取拿到完整同源记录后的生产准入调用。把以下内容粘贴到仓库根 PowerShell 执行。

```powershell
@'
import { MockAgent, ProxyAgent, fetch } from 'undici';
import { openDatabase, migrate } from './src/server/db.js';
import { createPortPool } from './src/server/platform/port-pool.js';
import { LIMITS } from './src/server/platform/limits.js';
import { activateSession } from './src/server/platform/sessions.js';
import { createPlatformClientFactory } from './src/server/wiring/platform-clients.js';
import { createDownloadWiring } from './src/server/wiring/download-domain.js';
import { createReleasedFacts } from './src/server/waterfall/released-facts.js';
import { createWaterfallRepository } from './src/server/waterfall/repository.js';
import { createPageIdentity } from './src/server/waterfall/page-identity.js';
import { createPriorityResolver } from './src/server/platform/priority.js';
import { createAdmission } from './src/server/platform/works/admission.js';
import { classifyWorkSignal } from './src/server/platform/works/work-status.js';

const origin = 'http://r275-audit.invalid';
const requests = [];
const agent = new MockAgent();
agent.disableNetConnect();
const wire = agent.get(origin);
for (const [path, body] of [
  ['/ajax/illust/9402/pages', { error: true, message: '', body: [] }],
  ['/ajax/illust/9402', { error: true, message: '', body: [] }],
]) {
  wire.intercept({ path }).reply(404, ({ path, headers }) => {
    const cookie = new Headers(headers).has('cookie');
    requests.push({ path, cookie });
    return JSON.stringify(body);
  }).persist();
}
const egress = [];
globalThis.fetch = (url, opts) => {
  egress.push('direct');
  return fetch(url, { ...opts, dispatcher: agent });
};
ProxyAgent.prototype.dispatch = function (opts, handler) {
  egress.push('pool');
  return agent.dispatch(opts, handler);
};
const db = openDatabase(':memory:');
migrate(db);
db.prepare("UPDATE source_adapter SET target_domain=? WHERE source='P'").run(origin);
activateSession({ platform: 'P', accountUid: 'download-account', cookies: 'audit=fixture' });
const pool = createPortPool();
const portIds = LIMITS.PORT_CANDIDATES.slice(0, 2);
function qualify(port, account) {
  const q = pool.setQualification(port, {
    listener: true, cookieAccountUid: account, resourceAccess: true,
    exitHealth: true, isolation: true, nodeIsolation: true,
  });
  if (!q.qualified) throw Error('qualification fixture failed');
}
qualify(portIds[0], 'download-account');
const record = {
  source: 'P', sourcePid: '9402',
  pages: [{ originUrl: origin + '/image.png', width: 3, height: 4, contentKey: 'abcd' }],
};
const admission = createAdmission(db);
const initial = admission.admitSourceRecord(record, { now: 1 });
const facts = createReleasedFacts({
  db, roundIds: () => [1],
  gates: { releaseSet: () => [{ work_id: initial.workId, artist_id: 1, source: 'P' }] },
});
const libraryRepo = { listFiles: () => [] };
const waterfall = createWaterfallRepository({
  db, released: facts, libraryRepo, priority: createPriorityResolver(db),
  pageIdentity: createPageIdentity({ db }),
});
const status = () => facts.sourcesOf(initial.workId)[0].status;
const wiring = createDownloadWiring({
  db, dataDir: '.', library: { repo: libraryRepo, pathConfig: { root: () => '.' } },
  identityRepo: { listArtists: () => [{ id: 1 }], currentName: () => 'audit' },
  waterfallOf: () => waterfall,
  clients: createPlatformClientFactory(db), clock: () => 2, pool,
});
const attempt = async (label) => {
  requests.length = 0;
  egress.length = 0;
  try { await wiring.requestCard({ workId: initial.workId, pageKey: 'p0' }); }
  catch (e) { console.log(label + ' result=' + e.message); }
  console.log(label + ' ports=' + pool.existencePorts().join(',') +
    ' egress=' + egress.join(',') + ' wire=' + JSON.stringify(requests) + ' status=' + status());
};
await attempt('ONE');
const revisit = admission.admitSourceRecord(record, { now: 3 });
console.log('REVISIT result=' + revisit.result + ' sameRow=' +
  (revisit.workSourceId === initial.workSourceId) + ' status=' + status());
await attempt('AFTER_REVISIT');
db.prepare("UPDATE work_source SET status='available' WHERE id=?").run(initial.workSourceId);
qualify(portIds[1], 'different-account');
console.log('SESSION_ACCOUNT=download-account QUALIFIED_PORT_ACCOUNTS=download-account,different-account');
await attempt('TWO');
const envelope = { error: false, body: { id: '9403', illustId: '9403' } };
const verdict = classifyWorkSignal({
  source: 'P', sourcePid: '9402', status: 200, endpointCorrect: true,
  readComplete: true, error: false, body: envelope,
});
console.log('WRONG_PID requested=9402 returned=9403 verdict=' + verdict.verdict);
await agent.close();
db.close();
'@ | node --input-type=module -
```

实际输出

```text
ONE result=card_source_unavailable
ONE ports=7911 egress=direct,pool wire=[{"path":"/ajax/illust/9402/pages","cookie":true},{"path":"/ajax/illust/9402","cookie":false}] status=unavailable_confirmed
REVISIT result=revisited sameRow=true status=unavailable_confirmed
AFTER_REVISIT result=card_source_unavailable
AFTER_REVISIT ports=7911 egress= wire=[] status=unavailable_confirmed
SESSION_ACCOUNT=download-account QUALIFIED_PORT_ACCOUNTS=download-account,different-account
TWO result=card_source_unavailable
TWO ports=7911,7912 egress=direct,pool,pool wire=[{"path":"/ajax/illust/9402/pages","cookie":true},{"path":"/ajax/illust/9402","cookie":false},{"path":"/ajax/illust/9402","cookie":false}] status=unavailable_confirmed
WRONG_PID requested=9402 returned=9403 verdict=present
```

## 附录 B · 留存 HTTP 样本离线重放

向生产探测接口提供归档状态、错误类型与判定所需 JSON 字段。归档中只有正文前缀的长响应，按留存字段还原最小有效 JSON。错误端点和半读反例从留存结果与传输契约构造，真实网络在本轮探针中没有参与。以下同样从仓库根执行。

```powershell
@'
import { readFileSync } from 'node:fs';
import { classifyOutcome } from './src/server/platform/failure.js';
import { classifyWorkSignal, createWorkExistenceProbe } from './src/server/platform/works/work-status.js';

const read = (file) => readFileSync('artifacts/B12/' + file, 'utf8').trim().split('\n').map(JSON.parse);
const pairs = read('seq-946-user-pairs-2026-11-30/output.jsonl');
const wire = read('seq-946-live-probe-2026-11-30/wire.jsonl');
async function replay(source, label, url, reply) {
  const expected = new URL(url);
  const sourcePid = source === 'Y' ? expected.searchParams.get('tags').slice(3) : expected.pathname.match(/\d+/)[0];
  const service = createWorkExistenceProbe({
    originOf: () => expected.origin,
    httpGet: async (actual) => {
      const a = new URL(actual);
      if (a.pathname !== expected.pathname || a.searchParams.get('tags') !== expected.searchParams.get('tags')) {
        throw Error('wrong request path: ' + a);
      }
      return reply;
    },
  });
  const verdict = classifyWorkSignal(await service.probe({ source, sourcePid }));
  console.log(source + '/' + label + '=' + verdict.verdict + '/' + verdict.outcome);
}
for (const sample of pairs.filter(s => s.kind === 'api' || s.kind === 'api-refused')) {
  const { body, code, site: source, url } = sample;
  let data = '';
  if (sample.kind === 'api') {
    if (source === 'P') data = sample.sample === 'missing' ? body.prefix200
      : JSON.stringify({ error: body.error, body: { id: body.foundId, illustId: body.foundId } });
    if (source === 'Y') data = JSON.stringify(body.count ? [{ id: body.foundId }] : []);
    if (source === 'D') data = JSON.stringify(body.foundId ? { id: body.foundId } : { error: body.error, message: body.message });
  }
  await replay(source, sample.kind === 'api' ? sample.sample : 'refused', url, { ...code, body: data });
}
const p = pairs.find(s => s.site === 'P' && s.kind === 'api' && s.sample === 'missing');
const d = pairs.find(s => s.site === 'D' && s.kind === 'api' && s.sample === 'missing');
const wrong = wire.find(s => s.id === 'P-api-invalid-route-control');
await replay('P', 'wrong-route', p.url, { status: wrong.http, wrongEndpoint: true, headers: {}, body: p.body.prefix200 });
await replay('P', 'bare-404', p.url, { status: 404, headers: {}, body: '' });
await replay('P', '401', p.url, { status: 401, headers: {}, body: p.body.prefix200 });
await replay('P', 'partial', p.url, { status: 404, errorKind: 'read_failed', headers: {}, body: p.body.prefix200 });
await replay('D', 'challenge', d.url, { status: 403, headers: { cfMitigated: 'challenge' }, body: '' });
console.log('http_404=' + classifyOutcome('http_404') + ' source_not_found=' + classifyOutcome('source_not_found'));
for (const i of [11, 14, 15, 16, 17, 18, 28]) {
  const entry = wire[i - 1];
  const source = entry.id[0];
  const pid = entry.data.id;
  const label = entry.id;
  let data = entry.prefix200;
  if (source === 'P' && entry.http === 200) data = JSON.stringify({error:false, body:{id:pid, illustId:pid}});
  if (source === 'Y' && entry.data.count) data = JSON.stringify([{id:Number(new URL(entry.url).searchParams.get('tags').slice(3))}]);
  if (source === 'D') data = JSON.stringify(entry.http === 404
      ? {error:entry.data.error} : {id:pid, is_banned:entry.data.isBanned});
  await replay(source, label, entry.url, {status:entry.http, headers:{}, body:data});
}
'@ | node --input-type=module -
```

实际输出

```text
Y/live=present/ok
Y/missing=not_found/source_not_found
Y/refused=inconclusive/connection
D/live=present/ok
D/missing=not_found/source_not_found
D/refused=inconclusive/connection
P/live=present/ok
P/missing=not_found/source_not_found
P/refused=inconclusive/connection
P/wrong-route=inconclusive/wrong_endpoint
P/bare-404=inconclusive/http_404
P/401=inconclusive/http_401
P/partial=inconclusive/read_failed
D/challenge=inconclusive/http_403
http_404=temporary source_not_found=temporary
P/P-api-live=present/ok
P/P-api-missing-135000000=not_found/source_not_found
Y/Y-api-live=present/ok
Y/Y-api-missing-999999999=not_found/source_not_found
D/D-api-live=present/ok
D/D-api-missing-2000000000=not_found/source_not_found
D/D-api-restricted=inconclusive/read_failed
```

B12_M5_SECOND_END: closed=4/9 fail=5 warn=0
