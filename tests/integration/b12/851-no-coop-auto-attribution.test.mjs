import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('851 不得复活合作作品特殊放行/跨画师自动归属，普通冲突仍在统一审核', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-b12-851-' });
  const db = srv.openDb();
  const first = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const second = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);

  const coopKind = await srv.request('POST', '/api/review/items', {
    kind: 'work_coop_auto_release', subjectKey: '700851',
  });
  assert.equal(coopKind.status, 400);
  assert.equal(coopKind.body.error, 'invalid_kind');

  const sourceConflict = await srv.request('POST', '/api/review/items', {
    kind: 'source_conflict',
    subjectKey: '700851',
    evidence: [{ sourceId: 'y:852', tag: 'A', authorUid: 'u-852', history: '人工记录' }],
  });
  assert.equal(sourceConflict.status, 200);

  const pending = await srv.request('POST', '/api/review/items', {
    kind: 'work_owner_pending', subjectKey: '700851',
  });
  assert.equal(pending.status, 200);
  const automatic = await srv.request('POST', `/api/review/items/${sourceConflict.body.item.id}/decision`, {
    verdict: 'confirm', payload: { mainArtistId: first, participants: [second] },
  });
  assert.equal(automatic.status, 200, 'source_conflict 的 confirm 是人工裁决，不执行跨画师归属写入');
  assert.equal(db.prepare('SELECT main_artist_id FROM work_attribution WHERE pid = ?').get(700851) ?? null, null);

  const unresolved = await srv.request('GET', '/api/review/items?kind=source_conflict&status=open');
  assert.equal(unresolved.status, 200);
  assert.equal(unresolved.body.items.some((item) => item.id === pending.body.item.id), false);
});
