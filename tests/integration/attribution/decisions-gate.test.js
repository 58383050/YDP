// 闸门黑盒集成用例（494 暂不处理、495 冲突暂停/人工解除/人工裁决关闭）
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { call, registerArtist, getItem, getAttribution, listDecisions } from './_fixture.js';
import { receive, decide } from './_decide-helpers.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-gate-' });

test('495/482 闸门覆盖实际受影响目标：relink 目标 PID 存在 open 冲突即拒绝', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const conflict = await call(srv, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63003',
      evidence: [{ sourceId: 'y:63003', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '2025 人工确认，出处：台账#1' }],
    },
  });
  assert.equal(conflict.status, 200);
  const { item } = await receive(srv, 'source_link', 'y:63002');
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:63002', pid: 63002, correctPid: 63003 } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'conflict_paused');
  assert.equal(getAttribution(db, 63003), null);
});

test('488/495 人工解除不被闸门阻断：open 冲突下 unlink 直接执行（G509）', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const { item } = await receive(srv, 'source_link', 'y:63001');
  const relink = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:63001', pid: 63001, correctPid: 63001 } });
  assert.equal(relink.status, 200);
  const conflict = await call(srv, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63001',
      evidence: [{ sourceId: 'y:63001', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '台账#1' }],
    },
  });
  assert.equal(conflict.status, 200);
  const unlink = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'unlink', pid: 63001 } });
  assert.equal(unlink.status, 200);
  assert.equal(getAttribution(db, 63001).yid, null);
});

test('495 人工裁决关闭：source_conflict confirm 解除冲突、闸门恢复', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const conflict = await call(srv, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63005',
      evidence: [{ sourceId: 'y:63005', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '台账#1' }],
    },
  });
  const { item } = await receive(srv, 'work_owner_pending', '63005', { evidence: [{ type: 'source', sourceId: 'y:63005' }] });
  const blocked = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(blocked.status, 409);
  const adjudicate = await decide(srv, conflict.body.item.id, { verdict: 'confirm' });
  assert.equal(adjudicate.status, 200);
  assert.equal(getItem(db, conflict.body.item.id).status, 'resolved');
  const ok = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(ok.status, 200);
  const undo = await call(srv, `/api/review/decisions/${adjudicate.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getItem(db, conflict.body.item.id).status, 'open');
});

test('494 暂不处理留待办并计数；无授权副作用反例', async () => {
  const srv = getServer();
  const db = srv.openDb();
  registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '59001', { evidence: [{ type: 'source', sourceId: 'y:59001' }] });
  const res = await decide(srv, item.id, { verdict: 'pause' });
  assert.equal(res.status, 200);
  assert.equal(getItem(db, item.id).status, 'open');
  const list = await call(srv, '/api/review/items?status=open');
  assert.ok(list.body.counts.open >= 1);
  assert.equal(list.body.items.some((e) => e.item.id === item.id), true);
  const again = await decide(srv, item.id, { verdict: 'other_note', note: '稍后处理' });
  assert.equal(again.status, 200);
  assert.equal(getAttribution(db, 59001), null);
  assert.equal(listDecisions(db, item.id).some((d) => d.verdict === 'pause'), true);
});

test('495 冲突暂停新归属／原始证据可回查／无冲突不受累', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const conflict = await call(srv, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '60001',
      evidence: [{ sourceId: 'y:60001', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '2025 人工确认，出处：台账#1' }],
    },
  });
  assert.equal(conflict.status, 200);
  const noEvidence = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'source_conflict', subjectKey: '60002' } });
  assert.equal(noEvidence.status, 400);
  const { item } = await receive(srv, 'work_owner_pending', '60001', { evidence: [{ type: 'source', sourceId: 'y:60001' }] });
  const blocked = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.body.error, 'conflict_paused');
  const view = await call(srv, '/api/review/items?subject=60001&kind=source_conflict');
  const ev = view.body.items[0].item.evidence[0];
  assert.equal(ev.sourceId, 'y:60001');
  assert.equal(ev.originalTag, '画师甲');
  assert.equal(ev.authorUid, 'u-1');
  assert.ok(ev.historyConclusion);
  const { item: other } = await receive(srv, 'work_owner_pending', '60003', { evidence: [{ type: 'source', sourceId: 'y:60003' }] });
  const ok = await decide(srv, other.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(ok.status, 200);
  await decide(srv, view.body.items[0].item.id, { verdict: 'pause' });
});
