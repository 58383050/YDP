// 严格筛选集成：marker、补回与下载状态经真进程 HTTP 进入同一个排序投影。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { createWaterfallEnv } from './_waterfall-fixture.js';

function seedEarlierAttempt(db, { artistId, workId, sourcePid, success = false }) {
  const earlierId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'incremental', 'closed', 1000)")
      .run(`earlier-${workId}`).lastInsertRowid,
  );
  const taskId = Number(
    db.prepare("INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, ?, 1, 'incremental', 'done', 1000, 1000)")
      .run(earlierId, artistId).lastInsertRowid,
  );
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'candidate', 1000)")
    .run(earlierId, workId, artistId);
  if (success) {
    db.prepare("INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, 1000, 'pair', ?)")
      .run(taskId, JSON.stringify({ workId, source: 'Y', sourcePid, coverOk: true, similarityOk: true }));
  }
  return earlierId;
}

test('653/756 严格模式：已在盘的补回作品在 DPY 边界前后都排除', async (t) => {
  const srv = await startServer(t, { createLibraryRoot: false });
  const db = srv.openDb();
  const baseTs = 2000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Recovery756', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name) VALUES (?, 'Y', 'y1', 'y1')").run(artistId);
  const releasedRoundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('rescan', 'full-rescan', 'closed', 2000)")
      .run().lastInsertRowid,
  );
  const addWork = (sourcePid, postedAt) => {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', ?, 'available', NULL, ?)")
      .run(workId, sourcePid, postedAt);
    const versionId = Number(
      db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '800x600', NULL, ?)")
        .run(workId, sourcePid, baseTs).lastInsertRowid,
    );
    return { workId, versionId };
  };
  const release = (workId, state = 'released') => {
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, ?, 2000)")
      .run(releasedRoundId, workId, artistId, state);
  };

  const w0 = addWork('0', 100);
  const wSeen = addWork('1', 50);
  const wRecovery = addWork('2', 50);
  const wSuccess = addWork('3', 50);
  const wGate = addWork('4', 50);
  const wNew = addWork('5', 150);
  const wBoth = addWork('6', 50);
  const intactBefore = addWork('8', 50);
  const intactAfter = addWork('9', 150);

  seedEarlierAttempt(db, { artistId, workId: wRecovery.workId, sourcePid: '2' });
  seedEarlierAttempt(db, { artistId, workId: wSuccess.workId, sourcePid: '3', success: true });
  seedEarlierAttempt(db, { artistId, workId: wBoth.workId, sourcePid: '6', success: true });
  seedEarlierAttempt(db, { artistId, workId: intactBefore.workId, sourcePid: '8' });
  seedEarlierAttempt(db, { artistId, workId: intactAfter.workId, sourcePid: '9' });
  for (const w of [wSeen, wRecovery, wSuccess, wNew, intactBefore, intactAfter]) release(w.workId, 'released');
  release(wGate.workId, 'gate_pending');
  release(wBoth.workId, 'gate_pending');
  for (const w of [intactBefore, intactAfter]) {
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, 1, ?)')
      .run(artistId, `artist/${w.workId}.jpg`, w.versionId);
  }
  db.prepare('INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)')
    .run(artistId, 'Y', w0.workId, baseTs);
  db.close();

  const res = await srv.request('GET', '/api/waterfall?strict=strict');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((item) => item.workId), [wRecovery.workId, wNew.workId]);
});

// r15-04 S-01：说明：本用例直接删除/替换 crawlRepo.getRound 与 roundFacts 以证明内部依赖边界，
// 无法由无注入黑盒进程等价触发，故保留内部夹具验证。
test('756 补回只依赖公开轮次投影：抽掉存储行读面不影响，抽掉公开面即失效', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const releasedRound = env.crawlRepo.createRound({ batchId: 'rescan', kind: 'full-rescan', startedAt: 2000 });
  const workId = env.seed.work({ source: 'Y', sourcePid: '7', postedAt: 50 });
  const earlier = env.crawlRepo.createRound({ batchId: `earlier-${workId}`, kind: 'incremental', startedAt: 1000 });
  env.crawlRepo.createTask({ roundId: earlier.id, artistId, tier: 1, scope: 'incremental', now: 1000 });
  env.crawlRepo.recordWork({ roundId: earlier.id, source: 'Y', workId, artistId, releaseState: 'candidate', now: 1000 });
  env.seed.release({ roundId: releasedRound.id, artistId, source: 'Y', workId });

  const facts = env.crawlRepo.roundFacts(releasedRound.id);
  assert.deepEqual(Object.keys(facts).sort(), ['kind', 'startedAt']);
  assert.equal(facts.startedAt, 2000);
  assert.equal(env.recovery.recoveryOf(workId), true, '公开投影就位时补回成立');

  delete env.crawlRepo.getRound;
  assert.equal(env.recovery.recoveryOf(workId), true, '补回判定不依赖 crawl_round 存储行读面');

  env.crawlRepo.roundFacts = () => null;
  assert.equal(env.recovery.recoveryOf(workId), false, '唯一读取面缺席即无补回事实');
});
