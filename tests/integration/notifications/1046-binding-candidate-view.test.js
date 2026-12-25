// seq 1046 (G19) 与 1045 (G17) 的人工入口数据面（黑盒进程版）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { insertArtist, setCurrentName, insertCandidate, insertAccount } from './_blackbox.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-b08-1046v-' });

test('B08-1046 候选详情只读：返回待确认事实，不合并、不改身份', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  setCurrentName(db, artistId, '甲', 'manual');
  const candidateId = insertCandidate(db, {
    artistId, platform: 'Y', accountUid: 'u1', displayName: 'n1',
    evidence: [{ kind: 'catalog_tag', tag: 'n1' }],
  });
  const snapshot = () => JSON.stringify([
    db.prepare('SELECT * FROM account').all(),
    db.prepare('SELECT * FROM binding_candidate').all(),
    db.prepare('SELECT * FROM artist').all(),
  ]);
  const beforeSnap = snapshot();
  const res = await srv.request('GET', `/api/notifications/binding-candidates/${candidateId}`);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    artistId, artistName: '甲', platform: 'Y', accountUid: 'u1', displayName: 'n1',
    evidence: [{ kind: 'catalog_tag', tag: 'n1' }], status: 'pending',
  });
  assert.equal(snapshot(), beforeSnap);
  const missing = await srv.request('GET', `/api/notifications/binding-candidates/${candidateId + 1}`);
  assert.deepEqual(missing.body, { error: 'candidate_not_found' });
});

test('B08-1045 待归档清单带画师名供逐项核对', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = insertArtist(db);
  setCurrentName(db, artistId, '乙', 'manual');
  insertAccount(db, { artistId, platform: 'D', accountUid: 'u2', displayName: 'n2', status: 'pending_archive' });
  const res = await srv.request('GET', '/api/notifications/pending-archives');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((item) => [item.artistName, item.platform, item.accountUid]), [['乙', 'D', 'u2']]);
});
