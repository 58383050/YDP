// seq 1046 (G19) 与 1045 (G17) 的人工入口数据面：候选详情与待归档清单带画师名与账号事实，
// 读取不改任何身份数据。
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist, autoAssociate, writeBinding, requestArchive } from '../../../src/server/identity/binding.js';
import { notificationEnv } from './_fixture.js';

test('B08-1046 候选详情只读：返回待确认事实，不合并、不改身份', async (t) => {
  const { db, repo, get, events } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  repo.setCurrentName(artistId, '甲', 'manual');
  const { candidateId } = autoAssociate(repo, {
    artistId, platform: 'Y', accountUid: 'u1', displayName: 'n1',
    evidence: [{ kind: 'catalog_tag', tag: 'n1' }],
  });
  const snapshot = () => JSON.stringify([
    db.prepare('SELECT * FROM account').all(),
    db.prepare('SELECT * FROM binding_candidate').all(),
    db.prepare('SELECT * FROM artist').all(),
  ]);
  const before = snapshot();
  assert.deepEqual(await get(`/api/notifications/binding-candidates/${candidateId}`), {
    artistId, artistName: '甲', platform: 'Y', accountUid: 'u1', displayName: 'n1', evidence: [{ kind: 'catalog_tag', tag: 'n1' }], status: 'pending',
  });
  assert.equal(snapshot(), before);
  assert.deepEqual(events, []);
  assert.deepEqual(await get(`/api/notifications/binding-candidates/${candidateId + 1}`), { error: 'candidate_not_found' });
});

test('B08-1045 待归档清单带画师名供逐项核对', async (t) => {
  const { repo, get } = await notificationEnv(t).boot();
  const artistId = registerArtist(repo);
  repo.setCurrentName(artistId, '乙', 'manual');
  const { account } = writeBinding(repo, { artistId, platform: 'D', accountUid: 'u2', displayName: 'n2' });
  requestArchive(repo, account.id);
  const { items } = await get('/api/notifications/pending-archives');
  assert.deepEqual(items.map((item) => [item.artistName, item.platform, item.accountUid]), [['乙', 'D', 'u2']]);
});
