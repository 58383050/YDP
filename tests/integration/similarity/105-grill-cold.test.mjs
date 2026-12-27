// 105 D004：冷启动经真实 HTTP 读面发现早于已完成轮的全部活动轮，逐轮完成后才变绿。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';

const getApp = createSharedServer(before, after, { prefix: 'r275-105-cold-' });

test('105 D004 冷启动发现早于已完成轮的全部活动轮，逐轮完成后才绿', async () => {
  const app = getApp();
  const db = app.openDb();
  const now = Date.now();
  const start = (artistId, relatedRoundId) => Number(db.prepare(
    "INSERT INTO similarity_round (artist_id, related_round_id, status, created_at) VALUES (?, ?, 'running', ?)",
  ).run(artistId, relatedRoundId, now).lastInsertRowid);
  const a = start(7, 1);
  const b = start(7, 2);
  const c = start(7, 3);
  db.prepare("UPDATE similarity_round SET status = 'completed', completed_at = ?, completed_seq = 1, reordered = 0 WHERE id = ?").run(now, c);
  start(8, 4);
  db.close();

  const badges = [];
  const notifications = createSimilarityNotifications({
    readRound: async (artistId, roundId) => {
      const qs = roundId == null ? `artistId=${artistId}` : `artistId=${artistId}&roundId=${roundId}`;
      const res = await app.request('GET', `/api/waterfall/similarity/round?${qs}`);
      return res.status === 200 ? res.body : null;
    },
    readCompleted: async (id, afterCompletedSeq) => {
      const res = await app.request('GET', `/api/waterfall/similarity/rounds?artistId=${id}&afterCompletedSeq=${afterCompletedSeq ?? 0}`);
      return res.status === 200 ? res.body : { rounds: [], nextCompletedSeq: afterCompletedSeq ?? 0 };
    },
    onCard() {},
    onBadge: (badge) => badges.push(badge),
  });

  await notifications.refresh([7], null, { reset: true });
  assert.deepEqual(badges.at(-1), { count: 2, state: 'red' });
  assert.equal(badges.some((b2) => b2.state === 'green'), false);

  let seq = 2;
  for (const roundId of [a, b]) {
    const d = app.openDb();
    d.prepare("UPDATE similarity_round SET status = 'completed', completed_at = ?, completed_seq = ?, reordered = 0 WHERE id = ?").run(now + seq, seq, roundId);
    d.close();
    seq += 1;
    await notifications.onEvent({ artistId: 7, roundId });
    assert.deepEqual(badges.at(-1), roundId === a ? { count: 1, state: 'red' } : { count: 0, state: 'green' });
  }
  const latest = (await app.request('GET', '/api/waterfall/similarity/round?artistId=7')).body;
  assert.equal(latest.residual, false);
  await notifications.refresh([], null);
  assert.equal(badges.at(-1).state, 'empty');
});
