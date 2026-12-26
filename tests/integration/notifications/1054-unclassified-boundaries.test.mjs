import test from 'node:test';
import { waitForStartupRound } from '../../helpers/startup-round.mjs';
import assert from 'node:assert/strict';
import {
  startNotificationServer, insertArtist, insertCrawlFailure, getNotifications,
} from './_blackbox.js';

test('1054 未分类同原因不跨画师合并，显式错误类型不吞并未分类原因', async (t) => {
  const srv = await startNotificationServer(t);
  await waitForStartupRound(t, srv);
  const db = srv.openDb();
  insertArtist(db, { id: 9, status: 'confirmed' });
  insertArtist(db, { id: 10, status: 'confirmed' });
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('unclassified-boundaries', 'incremental', 'open', 1)").run().lastInsertRowid,
  );

  const unclassifiedNine = insertCrawlFailure(db, { roundId, artistId: 9, at: 100, reason: 'socket reset', type: null });
  const unclassifiedTen = insertCrawlFailure(db, { roundId, artistId: 10, at: 200, reason: 'socket reset', type: null });
  const typedNine = insertCrawlFailure(db, { roundId, artistId: 9, at: 300, reason: 'socket reset', type: 'fetch' });

  const cards = (await getNotifications(srv)).cards
    .filter((card) => card.code === 'B04')
    .sort((left, right) => left.lastAt - right.lastAt);
  assert.equal(cards.length, 3, '不同画师和不同错误类型都不得被同原因吞并');
  assert.deepEqual(cards.map((card) => card.count), [1, 1, 1]);
  assert.deepEqual(cards.map((card) => card.target.taskId), [unclassifiedNine, unclassifiedTen, typedNine]);
});
