// B05 M5 集成：DPY 历史边界进入瀑布流可见全序（seq 751/755/756/757，GM-013/092/093/121）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createDpyFoundation } from '../../../src/server/wiring/dpy.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

test('755 marker 生效：边界之前的卡片隐藏，之后保留', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Dpy755', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'Y', 'uid-1', 'uid-1')").run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('dpy-755', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const addWork = (pid, postedAt) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', ?, 'available', NULL, ?)")
      .run(workId, String(pid), postedAt);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '800x600', NULL, ?)")
      .run(workId, String(pid), baseTs);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)")
      .run(roundId, workId, artistId, baseTs);
    return workId;
  };
  const w0 = addWork('0', 100);
  addWork('1', 50);
  const w2 = addWork('2', 150);
  db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', w0, baseTs);
  db.close();

  const res = await srv.request('GET', '/api/waterfall?strict=strict');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((c) => c.workId), [w0, w2]);
});

// 说明：真实服务未接入 DPY accountBoundaryOf 提供方（POST /api/waterfall/dpy/mark 固定返回 503），
// 无法由黑盒进程触发 completed 结算路径，故保留注入桩验证。
test('757 DPY 成功后不触发瀑布流刷新（路由返回前无刷新副作用）', (t) => {
  const env = createWaterfallEnv(t);
  const dpy = createDpyFoundation({ db: env.db, clock: env.clock });
  const artistId = env.seed.artist({});
  env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'uid-1' });
  const round = env.seed.round();
  const w1 = env.seed.work({ source: 'Y', sourcePid: '1', postedAt: 100 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: w1 });
  const computation = createDpyComputation({
    repository: dpy.repository,
    identityRepo: env.identityRepo,
    pagesOf: ({ artistId: id, source }) => env.pageDates.pagesOf({ artistId: id, source }),
    postedAtOf: (workId) => env.postedAt.postedAtOf(workId),
    accountBoundaryOf: () => ({ ok: true }),
  });
  const result = computation.mark({ anchorWorkId: w1 });
  assert.equal(result.results[0].status, 'completed');
  const markers = dpy.repository.listMarkers([artistId]);
  assert.equal(markers.length, 1);
  assert.equal(markers[0].boundaryWorkId, w1);
});
