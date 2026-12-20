import { createDownloadRepository } from '../../../src/server/download/repository.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { profileRequester } from '../../../src/server/wiring/startup-identity.js';

import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoopProjection } from '../../../src/server/identity/coop-credits.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { mockEgress } from '../b12/_identify-harness.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';

function setup(context) {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const ports = createSitePorts({ db, pool: { exitOwner: () => null }, wake() {}, unbind() {},
    credentials: () => ({ cookies: 'bound' }), launch: async lane => lane.ready(`8.8.8.${lane.port - 18000}`) });
  ports.add({ source: 'Y', port: 18100 });
  ports.remove({ source: 'Y', port: 8377 });
  return { ports, db };
}

test('716 a queued gallery original keeps its source across repository reopen', context => {
  const { db } = setup(context);
  createDownloadRepository(db).createTask({ artistId: 1, workId: 4, pageIndex: 0, source: 'r34',
    url: 'https://cdn.invalid/4.png', ext: 'png', targetRelPath: '4.png', runEpoch: 1, now: 1 });
  assert.equal(createDownloadRepository(db).nextPending().source, 'r34');
});

test('742 catalog and cover bytes stay on the selected Y lane', async context => {
  const { ports } = setup(context);
  const seen = [];
  const fetcher = createCoverFetcher({ runSite: ports.run, priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async ({ egress }) => {
      seen.push(egress?.port);
      return { ok: true, works: [{ fileUrl: 'https://example.invalid/image.jpg' }] };
    } }),
    fetchRemote: async (url, options) => {
      seen.push(options.egress?.port);
      return { ok: false, status: 404, headers: {} };
    },
  });
  await fetcher.fetchCover({ versions: [{ source: 'Y', sourcePid: '4' }] });
  assert.deepEqual(seen, [18100, 18100]);
});

test('716 buffered and streamed originals use the shared physical quota', async context => {
  const { ports } = setup(context);
  const seen = [];
  const get = async (url, { egress }) => {
    seen.push(egress?.port);
    return { ok: true, status: 200, body: Buffer.from('image') };
  };
  const transfer = createHttpTransfer({ pool: {}, runSite: ports.run, accountUidOf: () => undefined,
    get, getStream: get, openSink: () => ({ close() {} }) });
  for (const stream of [false, true]) await transfer({ source: 'y', url: 'https://yande.re/image', stream });
  assert.deepEqual(seen, [18100, 18100]);
});

test('212 Y profiles use live lanes and S uses its own default', async context => {
  const { db, ports } = setup(context);
  const clients = createPlatformClientFactory(db, undefined, undefined, { runSite: ports.run });
  const request = profileRequester(clients, async (url, { egress }) => egress.port);
  assert.equal(await request('Y', '/artist.json'), 18100);
  assert.equal(await request('S', '/artist.json'), 7897);
});

test('742 ordinary credits skip account enumeration and a cover miss takes one ownership snapshot', async () => {
  let scans = 0, reads = 0;
  const repo = { listSocieties: () => [], listAccounts: () => [{ platform:'Y', catalogTag:'one' }],
    listAllAccounts() { scans++; return []; },
    classifiedSources: () => new Set(['Y','D','S','G','R34']) };
  const generator = createCoverGenerator({
    factsOf() {
      reads++;
      createCoopProjection(repo)({ source:'Y', tags:['one','blue'], types:{ one:'artist' } }, 1, null);
      return { artistId:1, versions:[] };
    },
    priority:{ pick:() => null }, cache:{ read:() => null }, scheduleTimer() {},
  });
  await generator.getCover({ workId:1 });
  assert.deepEqual([reads, scans], [1, 0]);
});

test('716 stream releases physical slot before close and verification', async () => {
  const log = [];
  const transfer = createHttpTransfer({ pool:{}, accountUidOf:() => undefined,
    runSite: async (_, request) => {
      log.push('enter');
      try { return await request({port:8377}); } finally { log.push('leave'); }
    },
    openSink:() => ({ close:() => log.push('close') }),
    getStream: async () => ({ok:true,status:200}), verifyStreamed:() => log.push('verify'),
  });
  await transfer({source:'Y',stream:true});
  assert.deepEqual(log,['enter','leave','close','verify']);
});

test('821 Y display 429 stops original, schedules Retry-After and cools the physical port', async t => {
  const { ports } = setup(t);
  const calls = [];
  const delays = [];
  const generator = createCoverGenerator({
    factsOf:() => ({ artistId:1, versions:[{ source:'Y', sourcePid:'9' }] }),
    priority:{ pick:() => 'Y' }, cache:{ read:() => null }, runSite:ports.run,
    clients:() => ({fetchPosts:async () => ({ok:true,works:[{fileUrl:'https://x/full', sampleUrl:'https://x/sample'}]})}),
    fetchRemote:async url => { calls.push(url); return {status:429,headers:{retryAfter:'71'}}; },
    scheduleTimer:(_,ms) => delays.push(ms),
  });
  await generator.getCover({workId:9});
  assert.deepEqual([calls,delays],[['https://x/sample'],[71000]]);
  ports.add({source:'Y',port:18101});
  for (let i=0;i<2;i++) assert.equal(await ports.run('Y', route => route.port),18101);
});

test('212 Y timeout deprioritizes the affected route while healthy capacity remains', async t => {
  const { ports } = setup(t);
  ports.add({source:'Y',port:18101});
  t.mock.timers.enable({apis:['Date','setTimeout'], now:100});
  await ports.run('Y', () => { t.mock.timers.tick(20000); return {outcome:'timeout'}; }, {onlyPort:18100});
  assert.equal(await ports.run('Y', route => route.port),18101);
  t.mock.timers.tick(800);
  assert.equal(await ports.run('Y', route => route.port),18101);
});

test('219 shared physical counters are attributable to source and timed cover phase', t => {
  const { ports, db } = setup(t);
  let now = 100;
  const observer = createPortObserver({repository:createCrawlRepository(db),pool:createPortPool(),sitePorts:ports,clock:()=>now});
  const recorder = observer.taskRecorder({source:'TWITTER',kind:'image',category:'cover',phase:'original',variant:'thumb'});
  const token = recorder.attempt(7897);
  now += 31;
  recorder.done(token,{status:200});
  const rows = observer.portsView().other.filter(row => row.port===7897);
  assert.equal(rows.reduce((sum,row)=>sum+row.window.ok,0),1);
  const detail = JSON.parse(db.prepare('SELECT detail_json FROM port_observation').get().detail_json);
  assert.deepEqual([detail.source, detail.phase, detail.variant, detail.elapsedMs],['TWITTER','original','thumb',31]);
});

test('821 a free cooling lane wakes waiters even when every healthy lane stays full', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:100});
  const {ports} = setup(t);
  ports.add({source:'Y',port:18101});
  await ports.run('Y', () => ({outcome:'http_429',retryAfter:'2'}), {onlyPort:18100});
  const held = Promise.withResolvers();
  const running = Array.from({length:3}, () => ports.run('Y', () => held.promise));
  let granted;
  const queued = ports.run('Y', route => { granted=route.port; });
  t.mock.timers.tick(800);
  t.mock.timers.tick(800);
  t.mock.timers.tick(399);
  await Promise.resolve();
  assert.equal(granted,undefined);
  t.mock.timers.tick(1);
  await new Promise(setImmediate);
  const atDeadline = granted;
  held.resolve();
  await Promise.all([...running,queued]);
  assert.equal(atDeadline,18100);
});

for (const stream of [false,true]) {
  test('716 non-P original passes the physical Retry-After to permanent retry, stream='+stream, async t => {
    const { ports } = setup(t);
    const transfer = createHttpTransfer({
      pool:{}, accountUidOf:() => undefined, runSite:ports.run,
      get:async () => ({ok:false,status:429,headers:{retryAfter:'11'}}),
      getStream:async () => { throw Object.assign(Error('download_http_429'),{retryAfter:'11'}); },
      openSink:() => ({discard(){}}),
    });
    await assert.rejects(transfer({source:'Y',stream}),{message:'download_http_429',retryAfterMs:11000});
  });
}

test('219 P 原图实际发起才落一条 image 观测，不能归到 Ajax', async t => {
  const { db } = setup(t);
  const repository = createCrawlRepository(db);
  const pool = createPortPool({ candidates: () => [7911], recorder: task => observer.taskRecorder(task) });
  const observer = createPortObserver({ repository, pool, candidates: [7911] });
  pool.setQualification(7911, {
    listener: true, cookieAccountUid: 'fixture', cookies: 'fixture',
    resourceAccess: true, exitHealth: true, isolation: true, cooldownClear: true,
  });
  const agent = mockEgress(t);
  agent.get('https://i.pximg.net').intercept({ path: '/img-original/219_p0.png' }).reply(200, 'bytes');
  const transfer = createHttpTransfer({
    pool, accountUidOf: () => 'fixture',
    get(url, options) {
      // 仅替换物理出口，保留授槽、请求时钟、HTTP 记录器和端口身份。
      return httpGet(url, { ...options, egress: { ...options.egress, kind: 'direct' } });
    },
  });
  assert.deepEqual(repository.listPortObservations({ limit: null }), []);
  const result = await transfer({ source: 'P', url: 'https://i.pximg.net/img-original/219_p0.png' });
  agent.assertNoPendingInterceptors();
  assert.equal(result.bytes.toString(), 'bytes');
  assert.deepEqual(repository.listPortObservations({ limit: null }).map(({ port, outcome, detail }) =>
    [port, detail.source, detail.kind, detail.category, outcome]), [[7911, 'P', 'image', 'original', 'ok']]);
});
