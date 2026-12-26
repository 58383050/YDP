// 撤销与事务黑盒集成用例（492 撤销恢复/审计、493 结论统一事务回滚）
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import {
  call, registerArtist, getItem, getAttribution, getDecision, listDecisions,
  getAccount, listAccountsByPlatformUid,
} from './_fixture.js';
import { receive, decide } from './_decide-helpers.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-undo-' });

test('492 选择即存／撤销真实恢复／不可撤销真实反馈／审计字段与只追加', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '58001', { evidence: [{ type: 'source', sourceId: 'y:58001' }] });
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } });
  assert.equal(res.status, 200);
  const decisionId = res.body.decision.id;
  const decision = getDecision(db, decisionId);
  assert.equal(decision.verdict, 'confirm');
  assert.equal(decision.payload.operator, 'local');
  assert.equal(decision.payload.mainArtistId, artist);
  assert.ok(decision.at);
  assert.deepEqual(decision.before.ownership[0].participants, []);

  const undo = await call(srv, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(getAttribution(db, 58001), null);
  assert.equal(getItem(db, item.id).status, 'open');
  const chain = listDecisions(db, item.id);
  assert.equal(chain.length, 2);
  assert.equal(chain[1].verdict, 'undo');
  assert.equal(chain[1].payload.undoOf, decisionId);
  assert.equal(getDecision(db, decisionId).status, 'undone');

  const again = await call(srv, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'not_undoable');
});

test('492 撤销账号绑定：真实解绑恢复（不只改前端显示）', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { item } = await receive(srv, 'account_ownership', 'u-58002');
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { artistId: artist, platform: 'p', accountUid: 'u-58002' } });
  const accountId = res.body.decision.payload.accountId;
  assert.equal(getAccount(db, accountId).artist_id, artist);
  const undo = await call(srv, `/api/review/decisions/${res.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.deepEqual(listAccountsByPlatformUid(db, 'p', 'u-58002'), []);
});

test('482/492 撤销恢复完整作用范围：relink 目标 PID 的快照一并恢复', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const { item } = await receive(srv, 'source_link', 'y:61002');
  const wrong = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:61002', pid: 61002, correctPid: 61002 } });
  assert.equal(wrong.status, 200);
  const fix = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:61002', pid: 61002, correctPid: 61003 } });
  assert.equal(fix.status, 200);
  assert.equal(getAttribution(db, 61003).yid, 'y:61002');
  const undo = await call(srv, `/api/review/decisions/${fix.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getAttribution(db, 61002).yid, 'y:61002');
  assert.equal(getAttribution(db, 61003), null);
});

test('492/493 结论统一事务：审计写失败 → 归属与状态一并回滚，无部分提交', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '62001', { evidence: [{ type: 'source', sourceId: 'y:62001' }] });
  db.exec("CREATE TRIGGER audit_fail BEFORE INSERT ON review_decision BEGIN SELECT RAISE(ABORT, 'audit_failure'); END;");
  let failed;
  try {
    failed = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  } finally {
    db.exec('DROP TRIGGER IF EXISTS audit_fail;');
  }
  assert.equal(failed.status, 500);
  assert.equal(failed.body.error, 'audit_failure');
  assert.equal(getAttribution(db, 62001), null);
  assert.equal(getItem(db, item.id).status, 'open');
  assert.equal(listDecisions(db, item.id).length, 0);
  const ok = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(ok.status, 200);
  assert.equal(getAttribution(db, 62001).mainArtistId, artist);
});
