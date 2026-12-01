不通过（FAIL/2）

# B12 M5 r3 独立增量二审

## 候选与范围

`node D:/tmp/b05-fp.cjs` 实测 `FILE=1349 BYTES=96970 SHA=173f9ab927154ecac5490cfa5b26bd7838927be65526942595a7369381d176df`，与派单一致。按 `artifacts/B12/review/B12-m5-second.md` 的 F-01 至 F-05 及本轮 Diff 和直接消费方复核。适用口径见 `artifacts/B12/rulings.md:72-93,114-124`。960、857 及此前闭合项仅纳入回归。

## 五项复审

| 编号 | 判定 | 独立核验 |
| --- | --- | --- |
| F-01 | **未闭合** | `NO_SUCCESS` 只发一次初查，写 `failed_temporary`。有效同账号成功后的 `CURRENT_SUCCESS` 走两口并确认失效。前一天的成功也让本次通过，见 `STALE_SUCCESS`。 |
| F-02 | **未闭合** | 实际 P 站初查及复核带同一会话 Cookie，当前候选口排除已登记为他账号的 7913。初查取得 7912 时，复核却从 7911 开始，可在访问原口之前被 403 提前中止，见 `ORIGINAL_ORDER`。 |
| F-03 | **闭合** | `src/server/platform/works/work-status.js:74-84` 比较 `id` 或 `illustId` 与目标 PID。真实接线下请求 9405、两项正文 ID 都为 9406，`WRONG_PID` 仍为 `failed_temporary`，初查后的复核只请求一口。派单所列 9402→9403 的现有用例也复跑通过。 |
| F-04 | **闭合** | `src/server/platform/works/admission.js:121-163` 将完整 `revisited` 与 `versioned` 恢复到原来源行，并让页事实待定分支提前返回。独立探针覆盖这三种结果，两个完整分支都恢复为 `available`，之后同一作品经真实下载装配创建任务 1。 |
| F-05 | **闭合** | 生产模块实际导出为 `createWorkExistenceProbe`、`createWorkProbeWithPort`、`createWorkStatus`。三者在 `src/server/wiring/download-domain.js:14-18,70-87` 都有调用方。三个内部判定留在 `work-status.js:57,114,123`，现有作品单测经生产工厂验证。 |

## 阻断证据

### F-01 同批成功闸使用了进程生命周期（REVIEW.md §1.1）

R-05 第 1 点和 R-06 第 4 步要求同一批次或同时段有其他正常抓取。`src/server/wiring/download-domain.js:34,85-87` 在创建下载域时只取一次 `startedAt`，并为随后所有作品复核沿用该值。`src/server/platform/port-pool.js:273-284,319-327` 记录池调用完成时刻。其读面能按账号和给定下界筛选，真实下载链提供的是组合根创建时刻。`work-status.js:232-247` 于是让此前任意批次中的成功为本次永久写入放行。

附录中的真实取数链 `createRecordFetcher.fetchIllustRecords` 在时钟 2 完成一次合法成功。时钟推进到次日之后才发起 9403 的下载，当前批次开始后没有成功请求，池的当前批次读数为 `false`。下载装配仍消费旧成功并写 `unavailable_confirmed`，正式下载返回 `card_source_unavailable`。整改需让成功证据对应本次确认所属的抓取批次或同时段。

### F-02 实际原口出现在候选列表时仍可能排在备用口之后（REVIEW.md §1.1）

本轮 `src/server/download/card-resolver.js:59-66` 已正确传递初查身份及实际获授口，`src/server/wiring/download-domain.js:74-83` 对复核复用 Cookie 与账号。`download-domain.js:36-40` 只在原口未出现在列表时将它放到开头。已在列表时直接返回按 `LIMITS.PORT_CANDIDATES` 排列的结果（`src/server/platform/port-pool.js:219-232`）。确认器依该顺序运行，首个不可判即可中止（`work-status.js:123-137`）。

附录中 7911 的三个常规 Ajax 槽已在用，初查因此获授 7912。初查响应到达时 7911 的槽已释放，合格列表是 `[7911,7912]`。复核先打备用口 7911，收到 403 并中止，原口 7912 的匹配 PID 响应没有被读取。初查与复核的 Cookie 均正确。这个缺口由本轮新增的原口列表装配引入。既有画师复核在 `src/server/wiring/artist-rename-startup.js:27-32` 先放原口，再排去重后的备用口。定向用例 `946-r8-first-port.test.mjs` 复跑通过。

## 最高要求第 2–5 项

- 单向依赖按 `main → wiring → pool / download / work-status`、`admission → availability` 核对。确认工厂、端口事实与状态持久化各有生产消费者，跨层走函数签名及来源行约定。作品判定、下载装配、准入与池的输出各随对应职责撤销。改动范围无新增 `extends`。
- `successLog` 属 `createPortPool` 实例，第 274–276 行写入，第 280–283 行读取。没有新增模块级可变状态，归属快照登记数为 20。
- 故障仍由 `failure.js:22-42` 分类，可用状态仍由 `availability.js:22-49` 写入。`admission.js:110-163` 的恢复进入既有事务，底层嵌套由 `db.js:62-80` 的 savepoint 边界处理。源码及运行导出检查确认内部判定已收回，新的 `hasSuccessSince` 有生产读点。剩余判据缺口是 F-01 的取证范围和 F-02 的实际排序。

## 独立门禁

- 变更用例 `946-work-status.test.mjs`、`946-port-pool-query.test.mjs`、`946-work-status-download.test.mjs`、`port-pool-switch.test.js` 串行运行 33 项，33 通过、0 失败。
- 定向从 `rg --files tests` 枚举 946、960、857 前缀的 29 个测试文件，经 `node --unhandled-rejections=strict --test --test-concurrency=1 --test-reporter=tap` 执行。148 通过、0 失败，包含 `tests/integration/b12/857-snooze-keeps-fetch-scope.test.mjs` 的两条用例。施工记录命令中的 857 路径指向 `tests/unit/b12`。
- B12 回归用同一命令执行 `tests/unit/b12` 与 `tests/integration/b12` 下 93 个测试文件，284 通过、0 失败、0 跳过。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，`zip_compared=true`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B12` → `PASS BATCH-TABLE B12`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1830`。四项均退出 0。
- `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀及 `Length -gt 20000` 筛选，`CODE_COUNT=0`，`src/server/main.js=19596 B`。11 个本轮文件检索 `extends` 为 0，`git diff --check` 退出 0。
- 按 `node tools/export-contract.mjs --seqs 946,960,857` 的参数执行原脚本，快照在进程内读取，终端实测 `SNAPSHOT modules=447 seq=256/3 missing=0 state=20`。857、946、960 分别归属 1、27、1 个用例文件。
- `node --test --test-concurrency=1 --test-reporter=tap` 首跑因 `FATAL ERROR: Zone Allocation failed - process out of memory` 退出 134。流式收集 TAP 的复跑退出 0，2529 项，2528 通过、0 失败、1 跳过、0 取消，耗时 370766 ms。跳过项为候选端口均已占用时无法构造的监听失败用例。
- 全量复跑后再运行 `node D:/tmp/b05-fp.cjs`，`FILE=1349 BYTES=96970 SHA=173f9ab927154ecac5490cfa5b26bd7838927be65526942595a7369381d176df`，与复审开始时一致。

## 附录 · 复跑命令与实际输出

在仓库根的 PowerShell 执行。内存库使用真实迁移、准入、库文件仓储、瀑布流来源读面及下载装配。MockAgent 封闭出网，仅提供站点响应。真实池授予的端口由装配边界记录，受控时钟模拟两个不同时间的抓取批次。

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
import { createLibraryRepository } from './src/server/library/repository.js';
import { createAvailability } from './src/server/platform/works/availability.js';
import { createRecordFetcher } from './src/server/platform/works/backfill.js';
import * as workStatus from './src/server/platform/works/work-status.js';

const origin = 'http://r275-audit.invalid';
const account = 'audit-account';
const cookies = 'audit=fixture';
const db = openDatabase(':memory:');
migrate(db);
db.prepare("UPDATE source_adapter SET target_domain=? WHERE source='P'").run(origin);
activateSession({platform:'P', accountUid:account, cookies});
let now = 1;
const clock = () => now;
const pool = createPortPool({ now: clock });
const [first, second, other] = LIMITS.PORT_CANDIDATES;
for (const [port, uid] of [[first, account], [second, account], [other, 'other-account']]) {
  pool.setExitMapping(port, String(port));
  const result = pool.setQualification(port, {
    listener:true, cookieAccountUid:uid, resourceAccess:true,
    exitHealth:true, isolation:true, nodeIsolation:true,
  });
  if (!result.qualified) throw Error('qualification fixture failed');
}
const task = {kind:'ajax', category:'catalog', tier:'download', batchCount:0, accountUid:account};
const acquire = pool.acquire;
let granted = null;
pool.acquire = (task, opts) => {
  const h = acquire(task, opts);
  return {...h, wait:h.wait.then(slot => { granted = slot.port; return slot; })};
};
const agent = new MockAgent();
agent.disableNetConnect();
const wire = [];
globalThis.fetch = (url, opts) => fetch(url, {...opts, dispatcher:agent});
ProxyAgent.prototype.dispatch = function (opts, handler) {
  return agent.dispatch(opts, handler);
};
const missing = {error:true, message:'', body:[]};
const pages = {error:false, body:[{urls:{original:'https://i.pximg.net/a.png'},width:10,height:10}]};
const present = (id) => ({error:false,body:{id,illustId:id}});
const blockers = [];
const site = agent.get(origin);
site.intercept({path:/^\/ajax\/illust\/\d+(?:\/pages)?$/}).reply(({path, headers}) => {
  const sent = {path, port:granted, sameCookie:new Headers(headers).get('cookie') === cookies};
  wire.push(sent);
  const answer = (statusCode, body) => ({statusCode, data:JSON.stringify(body)});
  if (path === '/ajax/illust/9404/pages') {
    for (const slot of blockers.splice(0)) slot.release();
  }
  if (path === '/ajax/illust/9404') {
    return granted === second ? answer(200, present('9404')) : answer(403, {});
  }
  if (path === '/ajax/illust/9405') return answer(200, present('9406'));
  if (path === '/ajax/illust/9401/pages') return answer(200,pages);
  if (path === '/ajax/illust/9406/pages') {
    return answer(200,{...pages, body:[{...pages.body[0], width:20, height:20}]});
  }
  return answer(404,missing);
}).persist();

const record = (id, resolution = '10x10') => ({
  source:'P', sourcePid:String(id), pages:[{resolution}],
});
const ids = [9402,9403,9404,9405,9406,9407];
const admission = createAdmission(db);
const availability = createAvailability(db);
const rows = new Map(ids.map(id => [id, admission.admitSourceRecord(record(id), {now})]));
const released = createReleasedFacts({
  db, roundIds:() => [1],
  gates:{releaseSet:() => [...rows.values()].map(r => ({work_id:r.workId,artist_id:1,source:'P'}))},
});
const libraryRepo = createLibraryRepository(db);
const waterfall = createWaterfallRepository({
  db, released, libraryRepo, priority:createPriorityResolver(db), pageIdentity:createPageIdentity({db}),
});
const clients = createPlatformClientFactory(db);
const download = createDownloadWiring({
  db, dataDir:'.', library:{repo:libraryRepo,pathConfig:{root:() => '.'}},
  identityRepo:{listArtists:() => [{id:1}],currentName:() => 'audit'},
  waterfallOf:() => waterfall, clients, clock, pool, isImportPending:() => true,
});
const records = createRecordFetcher({login:{cookiesFor:() => cookies}, clients, pool});
const status = (id) => availability.getSource(rows.get(id).workSourceId).status;

async function attempt(label, id) {
  wire.length = 0;
  let result;
  try { result = await download.requestCard({workId:rows.get(id).workId,pageKey:'p0'}); }
  catch (err) { result = {thrown:err.message}; }
  console.log(label + ' status=' + status(id) + ' result=' +
    JSON.stringify(result.thrown ?? result.reason ?? {created:result.created, taskId:result.task?.id}) +
    ' wire=' + JSON.stringify(wire));
}
await attempt('NO_SUCCESS',9402);
now = 2;
await records.fetchIllustRecords('P','artist',['9401'],account);
now = 1 + 24 * 60 * 60 * 1000 + 2;
console.log('STALE sameAccount=' + pool.hasSuccessSince(1,{accountUid:account}) +
  ' currentBatch=' + pool.hasSuccessSince(now,{accountUid:account}));
await attempt('STALE_SUCCESS',9403);

await records.fetchIllustRecords('P','artist',['9401'],account);
console.log('CURRENT sameAccount=' + pool.hasSuccessSince(now,{accountUid:account}) +
  ' candidates=' + pool.existencePorts({accountUid:account}).join(','));
for (let i=0; i<LIMITS.AJAX_CONCURRENCY_PER_PORT; i++) {
  blockers.push(await acquire(task,{onlyPort:first}).wait);
}
await attempt('ORIGINAL_ORDER',9404);
await attempt('WRONG_PID',9405);
await attempt('CURRENT_SUCCESS',9407);

const row = rows.get(9406);
const confirm = () => availability.confirmSourceDeletion(row.workSourceId, {outcome:'source_confirmed_deleted'});
confirm();
const pending = admission.admitSourceRecord({...record(9406),pagesPending:true,pages:null},{now});
console.log('PENDING result=' + pending.result + ' status=' + status(9406));
const revisited = admission.admitSourceRecord(record(9406),{now});
console.log('REVISIT result=' + revisited.result + ' sameRow=' +
  (revisited.workSourceId === row.workSourceId) + ' status=' + status(9406));
confirm();
const versioned = admission.admitSourceRecord(record(9406,'20x20'),{now});
console.log('VERSIONED result=' + versioned.result + ' sameRow=' +
  (versioned.workSourceId === row.workSourceId) + ' status=' + status(9406));
await attempt('RECOVERED_DOWNLOAD',9406);
console.log('EXPORTS ' + Object.keys(workStatus).join(','));
await agent.close();
db.close();
'@ | node --input-type=module -
```

实际输出

```text
NO_SUCCESS status=failed_temporary result="source_deferred" wire=[{"path":"/ajax/illust/9402/pages","port":7911,"sameCookie":true}]
STALE sameAccount=true currentBatch=false
STALE_SUCCESS status=unavailable_confirmed result="card_source_unavailable" wire=[{"path":"/ajax/illust/9403/pages","port":7911,"sameCookie":true},{"path":"/ajax/illust/9403","port":7911,"sameCookie":true},{"path":"/ajax/illust/9403","port":7912,"sameCookie":true}]
CURRENT sameAccount=true candidates=7911,7912
ORIGINAL_ORDER status=failed_temporary result="source_deferred" wire=[{"path":"/ajax/illust/9404/pages","port":7912,"sameCookie":true},{"path":"/ajax/illust/9404","port":7911,"sameCookie":true}]
WRONG_PID status=failed_temporary result="source_deferred" wire=[{"path":"/ajax/illust/9405/pages","port":7911,"sameCookie":true},{"path":"/ajax/illust/9405","port":7911,"sameCookie":true}]
CURRENT_SUCCESS status=unavailable_confirmed result="card_source_unavailable" wire=[{"path":"/ajax/illust/9407/pages","port":7911,"sameCookie":true},{"path":"/ajax/illust/9407","port":7911,"sameCookie":true},{"path":"/ajax/illust/9407","port":7912,"sameCookie":true}]
PENDING result=work_linked_page_pending status=unavailable_confirmed
REVISIT result=revisited sameRow=true status=available
VERSIONED result=versioned sameRow=true status=available
RECOVERED_DOWNLOAD status=available result={"created":true,"taskId":1} wire=[{"path":"/ajax/illust/9406/pages","port":7911,"sameCookie":true}]
EXPORTS createWorkExistenceProbe,createWorkProbeWithPort,createWorkStatus
```

B12_M5_R3_SECOND_END: closed=3/5 fail=2 warn=0
