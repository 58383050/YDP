import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createNewSiteSimilarityGate } from '../../../src/server/similarity/new-site-gate.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { createArtistNewSiteRead } from '../../../src/server/waterfall/new-site-ack.js';

function makeRecord(source, pid, postedAt = 1700000000000 + Number(pid)) {
  return {
    source,
    sourcePid: String(pid),
    contentKey: `ck-${source}-${pid}`,
    originUrl: `https://example.test/${source}/${pid}`,
    resolution: '1600x1200',
    postedAt,
  };
}

test('#83/#84/#85 硬门控: 新站须完全抓完(无429/未完页)且全部图与画师已有全部图完成相似度检索后才统一释放', async (t) => {
  let now = 50000;
  const crawl = setupCrawl(t, { clock: () => now });
  const identity = createIdentityRepository(crawl.db);
  const simStores = createSimilarityStores(crawl.db, { clock: () => now });
  const events = [];

  // 已有画师：旧站 Y(first_full_done=1) 已有 2 张已发布作品 E1, E2
  const artistId = identity.createArtist({ status: 'confirmed' });
  identity.setSelection(artistId, true);
  const accY = identity.addAccount({ artistId, platform: 'Y', accountUid: 'y-base' });
  crawl.repository.setAccountFirstFullDone(accY, true);
  const accTw = identity.addAccount({ artistId, platform: 'TWITTER', accountUid: 'tw-added' });
  identity.addAccount({ artistId, platform: 'TWITTER', accountUid: 'tw-added-2' });

  const oldRound = crawl.repository.createRound({ batchId: 'b-old', kind: 'incremental', startedAt: now });
  const e1 = crawl.admission.admitSourceRecord(makeRecord('Y', 1001), { now }).workId;
  const e2 = crawl.admission.admitSourceRecord(makeRecord('Y', 1002), { now }).workId;
  for (const workId of [e1, e2]) {
    const row = crawl.repository.recordWork({ roundId: oldRound.id, source: 'Y', workId, artistId, releaseState: 'candidate', now });
    crawl.repository.setWorkReleaseState(row.id, 'released', now);
  }

  // Case 0 (#85): 新站抓取期间遇 429（第二账号遇 429 失败），整站未抓完 → 任何已抓回作品均不得提前释放
  let tw2RateLimited = true;
  let w2SimOk = false;
  const newSiteGate = createNewSiteSimilarityGate({ db: crawl.db });
  const gates = createGates({
    repository: crawl.repository,
    clock: () => now,
    verifyNewSiteWorks: newSiteGate.listIncompleteWorkIds,
    onNewSiteReleased: (detail) => events.push(detail),
  });
  const engine = createEngine({
    repository: crawl.repository,
    rounds: crawl.rounds,
    scheduler: crawl.scheduler,
    gates,
    admission: crawl.admission,
    accountsOf: (id) => identity.listAccounts(id),
    fetchRecords: async (platform, uid) => {
      if (platform === 'TWITTER' && uid === 'tw-added') return [makeRecord('TWITTER', 2001), makeRecord('TWITTER', 2002)];
      if (platform === 'TWITTER' && uid === 'tw-added-2') {
        if (tw2RateLimited) throw Object.assign(new Error('http_429'), { status: 429, outcome: 'http_429' });
        return [];
      }
      return [];
    },
    authorization: () => ({ accountUid: 'auth-1' }),
    pairs: {
      cover: async () => ({ ok: true }),
      similarity: async (ref) => {
        if (ref.sourcePid === '2001') {
          simStores.pairs.savePairFact({
            artistId, roundId: null, workId: ref.workId, pageKey: null,
            peerWorkId: e1, peerPageKey: null, pairResult: 'no_match', pairState: 'completed', pairOrigin: 'admission',
          });
          return { ok: true };
        }
        return { ok: w2SimOk };
      },
    },
    clock: () => now,
  });

  const round = crawl.repository.createRound({ batchId: 'b-new-gate', kind: 'incremental', startedAt: now });
  const task = crawl.repository.createTask({ roundId: round.id, artistId, tier: 1, scope: 'incremental', now });
  now = 59000;
  await engine.executeTask(task);
  const after429 = crawl.db.prepare(
    "SELECT release_state, released_at FROM crawl_work WHERE artist_id = ? AND source = 'TWITTER'",
  ).all(artistId);
  assert.ok(after429.every((r) => r.release_state !== 'released' && r.released_at === null), '429 未抓完时严禁提前释放');
  assert.equal(events.length, 0);

  // 429 恢复后重跑任务：抓取完成，但 W2 相似度未通过 → 整站仍不得提前释放 W1
  tw2RateLimited = false;
  crawl.repository.updateTask(task.id, { status: 'queued', updatedAt: 59500 });
  now = 60000;
  await engine.executeTask(crawl.repository.getTask(task.id));

  const twWorksAfterPartial = crawl.db.prepare(
    "SELECT id, work_id, release_state, initial_site, released_at FROM crawl_work WHERE artist_id = ? AND source = 'TWITTER' ORDER BY id",
  ).all(artistId);
  assert.equal(twWorksAfterPartial.length, 2);
  assert.ok(
    twWorksAfterPartial.every((r) => r.initial_site === 1 && r.release_state === 'gate_pending' && r.released_at === null),
    'W2 未过相似度时，已过回执的 W1 也不得提前释放/计入新站图',
  );
  assert.equal(events.length, 0);
  const panelPartial = listArtistPanel(identity, { newSiteOf: createArtistNewSiteRead(crawl.db) });
  assert.equal(panelPartial.artists.find((a) => a.artistId === artistId).newSiteWorks, undefined);
  assert.equal(panelPartial.artists.find((a) => a.artistId === artistId).hasPendingNewSite, true);

  // Case 2 (#84): W2 回执变 similarityOk=true，但 W1/W2 仍缺少与画师已有图 E2 的 similarity_pair → 仍必须拦截
  const [w1Row, w2Row] = twWorksAfterPartial;
  crawl.repository.appendTaskEvent({
    taskId: task.id, ts: 61000, kind: 'pair',
    detail: { workId: w2Row.work_id, source: 'TWITTER', sourcePid: '2002', resolution: '1600x1200', pageKey: null, coverOk: true, similarityOk: true, pendingWorks: [] },
  });
  simStores.pairs.savePairFact({
    artistId, roundId: null, workId: w2Row.work_id, pageKey: null,
    peerWorkId: e1, peerPageKey: null, pairResult: 'no_match', pairState: 'completed', pairOrigin: 'admission',
  });
  now = 62000;
  const stillHeld = gates.applySimilarity(round.id);
  assert.deepEqual(stillHeld.released, [], '缺少与画师已有图片 E2 的相似度检索事实时，整站仍不得释放');
  assert.equal(events.length, 0);

  // Case 3 (#83/#85): 补齐全部 similarity_pair 后，若该新站账号仍未完首次全量(first_full_done=0)，仍不得提前释放
  simStores.pairs.savePairFacts([
    { artistId, roundId: null, workId: w1Row.work_id, pageKey: null, peerWorkId: e2, peerPageKey: null, pairResult: 'no_match', pairState: 'completed', pairOrigin: 'admission' },
    { artistId, roundId: null, workId: w2Row.work_id, pageKey: null, peerWorkId: e2, peerPageKey: null, pairResult: 'match', pairState: 'completed', pairOrigin: 'admission' },
  ]);
  crawl.repository.setAccountFirstFullDone(accTw, false);
  const heldIncompleteAccount = gates.applySimilarity(round.id);
  assert.deepEqual(heldIncompleteAccount.released, [], '新站点首次全量未完成(first_full_done=0)时不得提前释放');
  assert.equal(events.length, 0);

  // Case 4: 新站完全抓完(first_full_done=1) 且全部新站图与画师已有全部图(E1, E2)完成相似度检索 → 统一原子释放
  crawl.repository.setAccountFirstFullDone(accTw, true);
  now = 65000;
  const releasedAll = gates.applySimilarity(round.id);
  assert.deepEqual(releasedAll.released.sort((a, b) => a - b), [w1Row.id, w2Row.id]);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { artistIds: [artistId], releasedAt: 65000 });
  const twWorksFinal = crawl.db.prepare(
    "SELECT release_state, released_at FROM crawl_work WHERE artist_id = ? AND source = 'TWITTER' ORDER BY id",
  ).all(artistId);
  assert.ok(twWorksFinal.every((r) => r.release_state === 'released' && r.released_at === 65000));
  const panelFinal = listArtistPanel(identity, { newSiteOf: createArtistNewSiteRead(crawl.db) });
  assert.deepEqual(panelFinal.artists.find((a) => a.artistId === artistId).newSiteWorks, {
    count: 2,
    maxReleasedAt: 65000,
    sources: ['TWITTER'],
  });
});
