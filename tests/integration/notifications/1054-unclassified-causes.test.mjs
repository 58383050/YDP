// Seq 1054 / 2026-12-19 ruling 13: 同画师未分类失败（type=null）仅在原因完全相同时合并；
// 不同原因分卡，目标各取最新。
import test from 'node:test';
import { waitForStartupRound } from '../../helpers/startup-round.mjs';
import assert from 'node:assert/strict';
import {
  startNotificationServer, insertArtist, insertCrawlFailure, getNotifications,
} from './_blackbox.js';

test('1054 同画师未分类失败：相同原因合并，不同原因分卡且目标各取最新', async (t) => {
  const srv = await startNotificationServer(t);
  await waitForStartupRound(t, srv);
  const db = srv.openDb();
  insertArtist(db, { id: 9, status: 'confirmed' });
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('unclassified', 'incremental', 'open', 1)").run().lastInsertRowid,
  );

  const firstReset = insertCrawlFailure(db, { roundId, artistId: 9, at: 100, reason: 'socket reset', type: null });
  const secondReset = insertCrawlFailure(db, { roundId, artistId: 9, at: 200, reason: 'socket reset', type: null });
  const diskBusy = insertCrawlFailure(db, { roundId, artistId: 9, at: 300, reason: 'disk busy', type: null });

  const cards = (await getNotifications(srv)).cards.filter((card) => card.code === 'B04');
  assert.equal(cards.length, 2, '不同未分类原因必须分卡，相同原因仍合并');
  assert.deepEqual(cards.map((card) => card.count).sort((left, right) => left - right), [1, 2]);

  const merged = cards.find((card) => card.count === 2);
  assert.deepEqual(merged.target, { kind: 'crawl-failure', taskId: secondReset });
  assert.equal(merged.lastAt, 200);
  const separate = cards.find((card) => card.count === 1);
  assert.deepEqual(separate.target, { kind: 'crawl-failure', taskId: diskBusy });
  assert.equal(separate.lastAt, 300);
  assert.notEqual(firstReset, secondReset);
});
