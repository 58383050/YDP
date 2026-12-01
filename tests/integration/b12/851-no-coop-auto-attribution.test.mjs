import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { attributionServerFixture, call, startServer } from '../attribution/_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

test('851 不得复活合作作品特殊放行/跨画师自动归属，普通冲突仍在统一审核', async (t) => {
  const f = attributionServerFixture(t);
  const base = await startServer(t, f.routes);
  const first = registerArtist(f.identityRepo);
  const second = registerArtist(f.identityRepo);

  const coopKind = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_coop_auto_release', subjectKey: '700851' },
  });
  assert.equal(coopKind.status, 400);
  assert.equal(coopKind.body.error, 'invalid_kind');

  const sourceConflict = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '700851',
      evidence: [{ sourceId: 'y:852', tag: 'A', authorUid: 'u-852', history: '人工记录' }],
    },
  });
  assert.equal(sourceConflict.status, 200);

  const pending = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '700851' },
  });
  assert.equal(pending.status, 200);
  const automatic = await call(base, `/api/review/items/${sourceConflict.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { mainArtistId: first, participants: [second] } },
  });
  assert.equal(automatic.status, 200, 'source_conflict 的 confirm 是人工裁决，不执行跨画师归属写入');
  assert.equal(f.attributionRepo.getAttribution(700851), null);

  const unresolved = await call(base, '/api/review/items?kind=source_conflict&status=open');
  assert.equal(unresolved.status, 200);
  assert.equal(unresolved.body.items.some((item) => item.id === pending.body.item.id), false);
});
