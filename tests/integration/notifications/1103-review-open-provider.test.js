// seq 1103 服务端半区（计数归 M2）：未决审核事项逐项出卡并指向原事项，决定后不再出卡。
import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationEnv } from './_fixture.js';

test('B08-1103 open 审核事项出卡，resolved 后消失', async (t) => {
  const { review, get } = await notificationEnv(t).boot();
  const { item } = review.receiveItem({ kind: 'source_conflict', subjectKey: '77', evidence: [{ type: 'note' }] });
  const [card] = (await get('/api/notifications')).cards;
  assert.deepEqual([card.code, card.zone, card.key], ['S10-2', 'normal', `S10-2:${item.id}`]);
  assert.deepEqual(card.target, { kind: 'review', id: item.id });

  review.applyDecision(item.id, { verdict: 'confirm' });
  assert.deepEqual((await get('/api/notifications')).cards, []);
});
