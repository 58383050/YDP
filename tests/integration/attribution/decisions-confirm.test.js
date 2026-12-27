// 结论应用黑盒集成用例（确认/绑定/身份继承/单页范围/备注，473、481、484、485、487、489、496）
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import {
  call, registerArtist, getItem, getAttribution, listParticipants,
  listAttributionsByMainArtist, listAccountsByPlatformUid,
} from './_fixture.js';
import { receive, decide } from './_decide-helpers.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-confirm-' });

test('473 待核确认后归入：主作者归入、其他参与者保留关联、不重复归入', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const main = registerArtist(db);
  const other = registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '51001', { evidence: [{ type: 'source', sourceId: 'y:51001' }] });
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: main, participants: [other] } });
  assert.equal(res.status, 200);
  assert.equal(res.body.item.status, 'resolved');
  assert.equal(getAttribution(db, 51001).mainArtistId, main);
  assert.deepEqual(listParticipants(db, 51001).map((p) => p.artist_id).sort(), [main, other].sort());
  assert.equal(listAttributionsByMainArtist(db, other).some((r) => r.pid === 51001), false);
});

test('481 整 PID 范围与一页依据留痕：范围限于同一 PID 与已核实身份', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const main = registerArtist(db);
  const { item } = await receive(srv, 'work_coop', '52001');
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: main, participants: [main], page: 3 } });
  assert.equal(res.status, 200);
  assert.equal(getAttribution(db, 52001).mainArtistId, main);
  assert.equal(res.body.decision.payload.page, 3);
  assert.equal(getAttribution(db, 52999), null);
});

test('484 确认即绑定与账号级继承；单件证据不自动升级', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { item } = await receive(srv, 'account_ownership', 'u-9001');
  assert.deepEqual(listAccountsByPlatformUid(db, 'p', 'u-9001'), []);
  const res = await decide(srv, item.id, {
    verdict: 'confirm',
    payload: { artistId: artist, platform: 'p', accountUid: 'u-9001', displayName: '真作者' },
  });
  assert.equal(res.status, 200);
  const accounts = listAccountsByPlatformUid(db, 'p', 'u-9001');
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].artist_id, artist);
  assert.equal(accounts[0].binding_origin, 'manual');
  assert.equal(getItem(db, item.id).status, 'resolved');
});

test('485 空白备注 400；备注不转屏蔽批准', async () => {
  const srv = getServer();
  const db = srv.openDb();
  registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '54001', { evidence: [{ type: 'source', sourceId: 'y:54001' }] });
  const blank = await decide(srv, item.id, { verdict: 'other_note', note: '   ' });
  assert.equal(blank.status, 400);
  assert.equal(blank.body.error, 'invalid_note');
  const ok = await decide(srv, item.id, { verdict: 'other_note', note: '疑似同名，需核对' });
  assert.equal(ok.status, 200);
  assert.equal(getItem(db, item.id).status, 'open');
  assert.equal(getAttribution(db, 54001), null);
});

test('487 单页确认扩展全 PID；范围反例不涉他 PID', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const main = registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '56001', { evidence: [{ type: 'source', sourceId: 'y:56001' }] });
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { mainArtistId: main, participants: [main], page: 0 } });
  assert.equal(res.status, 200);
  assert.equal(getAttribution(db, 56001).mainArtistId, main);
  const list = await call(srv, '/api/review/items?subject=56001');
  assert.equal(list.body.items.filter((x) => x.item.status === 'open').length, 0);
  assert.equal(getAttribution(db, 56002), null);
  assert.equal((await call(srv, '/api/review/items?subject=56001')).body.items[0].latestDecision.payload.page, 0);
});

test('489 确认即账号级绑定；对象反例不误绑', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  registerArtist(db);
  const { item } = await receive(srv, 'account_ownership', 'u-9501');
  const bad = await decide(srv, item.id, { verdict: 'confirm', payload: { artistId: 99999, platform: 'p', accountUid: 'u-9501' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'unknown_artist');
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { artistId: artist, platform: 'p', accountUid: 'u-9501' } });
  assert.equal(res.status, 200);
  assert.equal(listAccountsByPlatformUid(db, 'p', 'u-9501')[0].artist_id, artist);
  assert.equal(getItem(db, item.id).status, 'resolved');
});

test('473/496 空确认拒绝：缺少实际确认对象（主作者）不得虚假结项，未知保持待核', async () => {
  const srv = getServer();
  const db = srv.openDb();
  registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '64001', { evidence: [{ type: 'source', sourceId: 'y:64001' }] });
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: {} });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'missing_main_artist');
  assert.equal(getItem(db, item.id).status, 'open');
  assert.equal(getAttribution(db, 64001), null);
});

test('496/495 人工指定唯一社团＝合法裁决：不被闸门阻断且解除对应 source_conflict', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const society = await call(srv, '/api/societies', {
    method: 'POST',
    body: { name: '社团甲', evidence: [{ type: 'reception', detail: '真实来源' }] },
  });
  assert.equal(society.status, 200);
  const conflict = await call(srv, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63007',
      evidence: [{ sourceId: 'y:63007', originalTag: '社团甲/社团乙', authorUid: 'u-1', historyConclusion: '台账#1' }],
    },
  });
  const { item } = await receive(srv, 'society_tag_conflict', '63007');
  const res = await decide(srv, item.id, { verdict: 'confirm', payload: { societyId: society.body.society.id } });
  assert.equal(res.status, 200);
  assert.equal(getAttribution(db, 63007).archiveSocietyId, society.body.society.id);
  assert.equal(getItem(db, conflict.body.item.id).status, 'resolved');
  const undo = await call(srv, `/api/review/decisions/${res.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getAttribution(db, 63007)?.archiveSocietyId ?? null, null);
  assert.equal(getItem(db, conflict.body.item.id).status, 'open');
});
