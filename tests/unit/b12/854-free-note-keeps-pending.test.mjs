import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, call, startServer } from '../../integration/attribution/_fixture.js';

test('854 “其他，见备注”只存文字并保持待核，不直接批准', async (t) => {
  const f = attributionServerFixture(t);
  const base = await startServer(t, f.routes);
  const received = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '800854' },
  });
  assert.equal(received.status, 200);
  const itemId = received.body.item.id;

  const decided = await call(base, `/api/review/items/${itemId}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: '其他，见备注：标签来源待核' },
  });
  assert.equal(decided.status, 200);
  assert.equal(decided.body.item.status, 'open');
  assert.equal(decided.body.item.note, '其他，见备注：标签来源待核');
  assert.equal(decided.body.decision.verdict, 'other_note');
  assert.equal(f.attributionRepo.getAttribution(800854), null, '自由说明不写归属');
  assert.equal(f.attributionRepo.countItems().open >= 1, true, '仍计入待核');
});
