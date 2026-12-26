// seq 94 / G-CAND-100（F-03）：当前高清详情在 Ajax 槽位准入等待时，必须能从状态读面
// 看到真实阶段、排队位置和“上游是否已开始”，而不是提前报 running。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { FULL, ajax, granted } from '../../unit/platform/port-pool-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

function qualifiedPool() {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'fixture-port-cookie' });
  return pool;
}

test('94 Ajax 槽满时当前详情读面显示准入等待位置，不显示上游已开始', async () => {
  const pool = qualifiedPool();
  const held = [];
  for (let i = 0; i < 3; i += 1) held.push(await granted(pool.acquire(ajax())));

  const channel = createDetailChannel({ pool });
  const queue = createDetailQueue({
    fetchDetail: (args) => channel.run(
      { accountUid: 'u1' },
      async () => ({ ok: true, body: Buffer.from([1]), contentType: 'image/png' }),
      args.report,
    ),
  });
  const opening = queue.open({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  await tick();

  const waiting = queue.status({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(waiting.upstreamStarted, false);
  assert.equal(waiting.phase, 'admission');
  assert.equal(waiting.state, 'waiting_admission');
  assert.equal(waiting.admissionPosition, 0);

  held[0].release();
  const result = await opening;
  assert.equal(result.ok, true);
  held[1].release();
  held[2].release();
});

test('94 取图层把准入/传输进度报告交给详情队列', async () => {
  const reports = [];
  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 1,
      pageKey: 'p0',
      relPath: null,
      versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async () => ({ ok: true, pages: [{ originUrl: 'https://example.test/1.png' }] }),
    }),
    session: () => ({ cookies: 'session-cookie', accountUid: 'u1' }),
    readBytes: () => Buffer.alloc(0),
    detailChannel: {
      run: async (_task, _fn, report) => {
        report({ phase: 'admission', position: 0 });
        report({ phase: 'fetching', port: 7911 });
        return {
          ok: true,
          outcome: 'ok',
          result: { ok: true, body: Buffer.from([1]), contentType: 'image/png' },
        };
      },
    },
  });

  const result = await hd.fetchPreview({
    workId: 1,
    pageKey: 'p0',
    scope: 'P:u1',
    report: (patch) => reports.push(patch),
  });
  assert.equal(result.ok, true);
  assert.deepEqual(reports.map((patch) => patch.phase), ['admission', 'fetching']);
});

test('95 newest detail can claim the first free grant even after two abandoned admissions', async () => {
  const pool = qualifiedPool();
  const held = [];
  for (let i = 0; i < 3; i++) held.push(await granted(pool.acquire(ajax())));
  const channel = createDetailChannel({ pool });
  const order = [];
  const queue = createDetailQueue({
    fetchDetail: args => channel.run({ accountUid: 'u1', get tier() { return args.tierOf(); } },
      async () => { order.push(args.workId); return { ok: true }; }, args.report),
  });
  const jobs = [1,2,3,4].map(workId => queue.open({ workId }));
  held[0].release();
  const results = await Promise.all(jobs);
  held[1].release();
  held[2].release();
  assert.ok(results.every(row => row.ok));
  assert.equal(order[0], 4);
  assert.deepEqual(order.toSorted(), [1,2,3,4]);
});
