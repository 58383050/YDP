// 纠错黑盒集成用例（建链/取消错属/争议/解除，482、483、486、488）
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import {
  call, registerArtist, getItem, getAttribution, listParticipants, listDecisions,
} from './_fixture.js';
import { receive, decide } from './_decide-helpers.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-correct-' });

test('482 纠错建新链解除旧链；原 Y 审计保留；缺证不猜 PID', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const { item } = await receive(srv, 'source_link', 'y:52002', {
    evidence: [{ type: 'source', sourceWorkId: 'y-1', platform: 'y', uploadedAt: '2026-01-01T00:00:00Z', uploaderPlatform: 'y', uploaderUid: 'u1' }],
  });
  const wrong = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:52002', pid: 51002, correctPid: 51002 } });
  assert.equal(wrong.status, 200);
  assert.equal(getAttribution(db, 51002).yid, 'y:52002');
  const fix = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:52002', pid: 51002, correctPid: 51003 } });
  assert.equal(fix.status, 200);
  assert.equal(getAttribution(db, 51003).yid, 'y:52002');
  assert.equal(getAttribution(db, 51002).yid, null);
  const afterRes = await call(srv, '/api/review/items?subject=y%3A52002');
  assert.equal(afterRes.body.items[0].item.evidence.filter((e) => e.type === 'source').length, 1);
  const { item: item2 } = await receive(srv, 'source_link', 'y:52004');
  const bad = await decide(srv, item2.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:52004', pid: 51005 } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'missing_correct_pid');
});

test('483 正确关联取消错属；证据不足仅屏蔽待核', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const correct = registerArtist(db);
  const wrong = registerArtist(db);
  const { item } = await receive(srv, 'artist_label', '53001');
  await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'confirm_artist', correctArtistId: wrong, participants: [wrong] } });
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'confirm_artist', correctArtistId: correct, wrongArtistId: wrong } });
  assert.equal(res.status, 200);
  assert.equal(getAttribution(db, 53001).mainArtistId, correct);
  assert.equal(listParticipants(db, 53001).some((p) => p.artist_id === wrong), false);
  assert.ok((await call(srv, '/api/review/items?subject=53001')).body.items[0].latestDecision);
  const { item: item2 } = await receive(srv, 'artist_label', '53002');
  await decide(srv, item2.id, { verdict: 'confirm', payload: { action: 'confirm_artist', correctArtistId: wrong, participants: [wrong] } });
  const block = await decide(srv, item2.id, { verdict: 'confirm', payload: { action: 'block', wrongArtistId: wrong } });
  assert.equal(block.status, 200);
  assert.equal(getAttribution(db, 53002).mainArtistId, null);
  assert.equal(getItem(db, item2.id).status, 'open');
});

test('486 争议关联不作可信来源判定面；原作品与证据保留', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const { item } = await receive(srv, 'source_link', 'y:55001', {
    evidence: [{ type: 'source', sourceWorkId: 'y-9', platform: 'y', uploadedAt: '2026-01-01T00:00:00Z', uploaderPlatform: 'y', uploaderUid: 'u' }],
  });
  await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:55001', pid: 55001, correctPid: 55001 } });
  const dispute = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'dispute', pid: 55001 } });
  assert.equal(dispute.status, 200);
  const view = getAttribution(db, 55001);
  assert.equal(view.pLinkState, 'disputed');
  assert.equal(view.yid, 'y:55001');
  assert.equal(getItem(db, item.id).evidence.length >= 1, true);
  const restore = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'restore', pid: 55001 } });
  assert.equal(restore.status, 200);
  assert.equal(getAttribution(db, 55001).pLinkState, 'linked');
});

test('488 无正确 PID 仅解除；不自动推断新 PID', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const { item } = await receive(srv, 'source_link', 'y:57001');
  await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:57001', pid: 57001, correctPid: 57001 } });
  assert.equal(getAttribution(db, 57001).yid, 'y:57001');
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { action: 'unlink', pid: 57001 } });
  assert.equal(res.status, 200);
  assert.equal(getAttribution(db, 57001).yid, null);
  const list = await call(srv, '/api/review/items?subject=y%3A57001');
  assert.equal(list.body.items.length, 1);
  const chain = listDecisions(db, item.id);
  assert.deepEqual(chain.map((d) => d.verdict), ['confirm', 'confirm']);
  assert.deepEqual(chain[0].before.ownership[0].attribution?.yid ?? null, null);
  assert.deepEqual(chain[1].before.ownership[0].attribution?.yid ?? null, 'y:57001');
});
