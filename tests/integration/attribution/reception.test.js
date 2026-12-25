// 受理面黑盒集成用例（475/478 集合边界、472 证据门、474 混排读面、476/477 关系生命周期）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, createSharedServer } from '../../helpers/server-contract.mjs';
import { call, registerArtist, writeBinding, getAttribution } from './_fixture.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-rec-' });

test('472 证据门与未确认保留：无证据 400 不编造；仅有证据保留未确认', async () => {
  const srv = getServer();
  let res = await call(srv, '/api/societies', { method: 'POST', body: { name: '无证社团', evidence: [] } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'no_evidence');
  res = await call(srv, '/api/societies', { method: 'POST', body: { evidence: [{ kind: 'observed' }] } });
  assert.equal(res.status, 200);
  assert.equal(res.body.society.status, 'pending_evidence');
  const list = await call(srv, '/api/artist-panel');
  assert.deepEqual(list.body.societies, []);
});

test('475 待核入口与主作者待核实呈现；反例不猜测归属', async () => {
  const srv = getServer();
  const res = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '31001', evidence: [{ type: 'coop', authorUid: 'u-1' }] },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.created, true);
  const list = await call(srv, '/api/review/items?kind=work_owner_pending');
  const item = list.body.items[0].item;
  assert.equal(item.status, 'open');
  assert.ok(item.evidence.some((e) => e.type === 'coop' && e.authorUid === 'u-1'));
  const panel = await call(srv, '/api/artist-panel');
  assert.deepEqual(panel.body.artists.flatMap((r) => r.accounts), []);
});

test('478 可信社团作品不入待核集合；不虚构确认状态', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const society = await call(srv, '/api/societies', {
    method: 'POST',
    body: { name: '可信社团', evidence: [{ kind: 'homepage_link', url: 'https://y.example.test/org' }] },
  });
  await call(srv, `/api/societies/${society.body.society.id}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'join', evidence: [{ kind: 'member_page' }] },
  });
  const tag = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'society_tag_conflict', subjectKey: '40001' } });
  await call(srv, `/api/review/items/${tag.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { societyId: society.body.society.id } },
  });
  assert.equal(getAttribution(db, 40001).archiveSocietyId, society.body.society.id);
  const res = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '40001' },
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'trusted_society_attribution');
  const list = await call(srv, '/api/review/items?kind=work_owner_pending&subject=40001');
  assert.equal(list.body.items.length, 0);
});

test('474 混排与类型标识读面＋不合并成员账号', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  writeBinding(db, { artistId: artist, platform: 'p', accountUid: 'uid-x', displayName: '成员甲', origin: 'manual' });
  const local = registerArtist(db);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, '混排社团', 'current', 'manual', 0)").run(local);
  await call(srv, '/api/societies', {
    method: 'POST',
    body: { name: '混排社团', evidence: [{ kind: 'homepage_link' }] },
  });
  const panel = await call(srv, '/api/artist-panel');
  const society = panel.body.societies.find((s) => s.name === '混排社团');
  assert.ok(society, 'confirmed 社团与个人画师同列表返回');
  assert.equal(society.artistId, local);
  assert.equal(society.type, 'society');
  assert.equal(society.accounts, undefined);
  const row = panel.body.artists.find((r) => r.artistId === artist);
  assert.equal(row.accounts.length, 1);
  assert.equal(row.accounts[0].accountUid, 'uid-x');
});

test('476 退出重加入历史（经真实 API）＋退出日期未知仍为历史成员（重启进程后复断言）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-m4-476-' });
  const db1 = srv.openDb();
  const artist = registerArtist(db1);
  const society = await call(srv, '/api/societies', { method: 'POST', body: { name: '历史社团', evidence: [{ kind: 'e' }] } });
  const societyId = society.body.society.id;
  await call(srv, `/api/societies/${societyId}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'join', evidence: [{ kind: 'e' }] },
  });
  const leave = await call(srv, `/api/societies/${societyId}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'leave', evidence: [{ kind: 'e' }] },
  });
  assert.equal(leave.body.relation.status, 'ended');
  assert.equal(leave.body.relation.endedAt, null);
  assert.equal(leave.body.history.length, 1);
  const rejoin = await call(srv, `/api/societies/${societyId}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'rejoin', evidence: [{ kind: 'e' }] },
  });
  assert.equal(rejoin.body.history.length, 2);
  db1.close();

  await srv.restart();
  const db2 = srv.openDb({ readOnly: true });
  const rows = db2.prepare(
    'SELECT status, ended_at FROM society_relation WHERE society_id = ? AND artist_id = ? ORDER BY id',
  ).all(societyId, artist);
  assert.deepEqual(rows.map((r) => r.status), ['ended', 'active']);
  assert.deepEqual(rows.map((r) => r.ended_at), [null, null]);
  assert.equal(rows.some((r) => r.status === 'ended'), true);
  assert.equal(rows.some((r) => r.status === 'active'), true);
});
