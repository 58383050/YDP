// seq 1053 (G29) 与 A04（seq 1046 服务端半区，黑盒进程版）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { subjectOf } from '../../../src/web/shell/notification-text.js';
import {
  startNotificationServer, insertArtist, setCurrentName, insertCandidate,
  finishCandidateReview, insertDpyTarget, getNotifications,
} from './_blackbox.js';

const codesOf = async (srv, code) => (await getNotifications(srv)).cards.filter((card) => card.code === code);

test('B08-1053 DPY 部分失败出 A15 重要卡，跨重启保留；同序重试成功后消失', async (t) => {
  const srv = await startNotificationServer(t);
  const db1 = srv.openDb();
  const artistId = insertArtist(db1);
  assert.deepEqual(await codesOf(srv, 'A15'), []);
  const failed = insertDpyTarget(db1, { artistId, platform: 'P', status: 'partial' });
  db1.close();

  await srv.restart();
  const db2 = srv.openDb();
  const [card] = await codesOf(srv, 'A15');
  assert.deepEqual([card.zone, card.key, card.state], ['important', `A15:${artistId}|P`, 'partial']);
  insertDpyTarget(db2, { artistId, platform: 'P', status: 'completed', retryOf: failed });
  assert.deepEqual(await codesOf(srv, 'A15'), []);
});

test('B08-1053 更新决定取代旧失败；画师移除后不再提示；使用当前画师名', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  setCurrentName(db, artistId, '画师乙', 'manual');
  insertDpyTarget(db, { artistId, platform: 'P', status: 'failed' });
  insertDpyTarget(db, { artistId, platform: 'P', status: 'completed' });
  assert.deepEqual(await codesOf(srv, 'A15'), []);
  insertDpyTarget(db, { artistId, platform: 'P', status: 'failed' });
  const cards = await codesOf(srv, 'A15');
  assert.equal(cards.length, 1);
  assert.equal(subjectOf(cards[0]), '画师乙 · P');
  db.prepare('DELETE FROM artist WHERE id = ?').run(artistId);
  assert.deepEqual(await codesOf(srv, 'A15'), []);
});

test('B08-1046 弱证据候选在完整建表核查完成前不出 A04 卡', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const candidateId = insertCandidate(db, { artistId, platform: 'P', accountUid: 'u1' });
  assert.ok(candidateId > 0);
  assert.deepEqual(await codesOf(srv, 'A04'), [], '建表核查完成前不得提前出待确认通知');
});

test('B08-1046 明确多候选全部出 A04 卡，逐一确认后消失', async (t) => {
  const srv = await startNotificationServer(t);
  const db = srv.openDb();
  const artistId = insertArtist(db);
  const firstId = insertCandidate(db, { artistId, platform: 'P', accountUid: 'u1' });
  const secondId = insertCandidate(db, { artistId, platform: 'P', accountUid: 'u2' });
  finishCandidateReview(db, artistId, 'P');
  const cards = await codesOf(srv, 'A04');
  assert.deepEqual(cards.map((card) => card.target.id), [firstId, secondId]);
  assert.deepEqual(cards[0].target.preview, {
    artistId, artistName: null, platform: 'P', accountUid: 'u1', displayName: '',
  });
  assert.equal(cards[0].zone, 'normal');

  assert.equal((await srv.request('POST', `/api/binding-candidates/${firstId}/confirm`, {})).status, 200);
  assert.deepEqual((await codesOf(srv, 'A04')).map((card) => card.target.id), [secondId]);
  assert.equal((await srv.request('POST', `/api/binding-candidates/${secondId}/confirm`, {})).status, 200);
  assert.deepEqual(await codesOf(srv, 'A04'), []);
});
