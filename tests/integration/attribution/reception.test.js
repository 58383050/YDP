// 受理面集成用例（475/478 集合边界、472 证据门、474 混排读面、476/477 关系生命周期）。
// 夹具一律经真实 API（#2/#10/#11）与域内真实函数建立，不直写库（方案 §7.1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { membershipOf } from '../../../src/server/identity/societies.js';

test('472 证据门与未确认保留：无证据 400 不编造；仅有证据保留未确认', async (t) => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  let res = await call(base, '/api/societies', { method: 'POST', body: { name: '无证社团', evidence: [] } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'no_evidence');
  res = await call(base, '/api/societies', { method: 'POST', body: { evidence: [{ kind: 'observed' }] } });
  assert.equal(res.status, 200);
  assert.equal(res.body.society.status, 'pending_evidence'); // 证据不足保留未确认
  const list = await call(base, '/api/artist-panel');
  assert.deepEqual(list.body.societies, []); // 未确认不入混排读面（confirmed 才出现）
});

test('475 待核入口与主作者待核实呈现；反例不猜测归属', async (t) => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const res = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '31001', evidence: [{ type: 'coop', authorUid: 'u-1' }] },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.created, true);
  // 入口：GET /review/items?kind=work_owner_pending 独立可访问，明确呈现主作者待核实
  const list = await call(base, '/api/review/items?kind=work_owner_pending');
  const item = list.body.items[0].item;
  assert.equal(item.status, 'open');
  assert.ok(item.evidence.some((e) => e.type === 'coop' && e.authorUid === 'u-1')); // 证据可回查
  // 反例不猜测：无任何归属行产生（不按上传账号/名字排序/参与者数量猜主作者）
  const panel = await call(base, '/api/artist-panel');
  assert.deepEqual(panel.body.artists.flatMap((r) => r.accounts), []); // 无绑定被虚构
});

test('478 可信社团作品不入待核集合；不虚构确认状态', async (t) => {
  const { routes, identityRepo, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo); // 参与画师经真实身份域建档
  const society = await call(base, '/api/societies', {
    method: 'POST',
    body: { name: '可信社团', evidence: [{ kind: 'homepage_link', url: 'https://y.example.test/org' }] },
  });
  await call(base, `/api/societies/${society.body.society.id}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'join', evidence: [{ kind: 'member_page' }] },
  });
  // 给 pid 40001 指定唯一社团归属（经 #2 受理 + #4 结论应用）
  const tag = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'society_tag_conflict', subjectKey: '40001' } });
  await call(base, `/api/review/items/${tag.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { societyId: society.body.society.id } },
  });
  assert.equal(attributionRepo.getAttribution(40001).archiveSocietyId, society.body.society.id);
  // 478：该作品不再进入归属待核集合（个人主作者未知也不强行进入）
  const res = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '40001' },
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'trusted_society_attribution');
  // 不虚构确认状态：集合内不存在任何被标 resolved 的事项
  const list = await call(base, '/api/review/items?kind=work_owner_pending');
  assert.equal(list.body.items.length, 0);
});

test('474 混排与类型标识读面＋不合并成员账号', async (t) => {
  const { routes, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  writeBinding(identityRepo, { artistId: artist, platform: 'p', accountUid: 'uid-x', displayName: '成员甲', origin: 'manual' });
  const local = registerArtist(identityRepo);
  identityRepo.setCurrentName(local, '混排社团', 'manual');
  await call(base, '/api/societies', {
    method: 'POST',
    body: { name: '混排社团', evidence: [{ kind: 'homepage_link' }] },
  });
  const panel = await call(base, '/api/artist-panel');
  // 同一 payload 混排：artists 与 societies 并列；社团条目带类型标识（行内渲染留 M5）
  const society = panel.body.societies.find((s) => s.name === '混排社团');
  assert.ok(society, 'confirmed 社团与个人画师同列表返回');
  assert.equal(society.artistId, local);
  assert.equal(society.type, 'society');
  // 不合并成员账号：社团条目无 accounts 字段；成员账号仍在画师行下
  assert.equal(society.accounts, undefined);
  const row = panel.body.artists.find((r) => r.artistId === artist);
  assert.equal(row.accounts.length, 1);
  assert.equal(row.accounts[0].accountUid, 'uid-x');
});

test('476 退出重加入历史（经真实 API）＋退出日期未知仍为历史成员（重启后复断言）', async (t) => {
  const fixture = attributionServerFixture(t);
  const base = await startServer(t, fixture.routes);
  const artist = registerArtist(fixture.identityRepo);
  const society = await call(base, '/api/societies', { method: 'POST', body: { name: '历史社团', evidence: [{ kind: 'e' }] } });
  const societyId = society.body.society.id;
  await call(base, `/api/societies/${societyId}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'join', evidence: [{ kind: 'e' }] },
  });
  // 退出：无 at（退出时间未知，不补造）
  const leave = await call(base, `/api/societies/${societyId}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'leave', evidence: [{ kind: 'e' }] },
  });
  assert.equal(leave.body.relation.status, 'ended');
  assert.equal(leave.body.relation.endedAt, null);
  assert.equal(leave.body.history.length, 1);
  // 重新加入：新行
  const rejoin = await call(base, `/api/societies/${societyId}/relations`, {
    method: 'POST',
    body: { artistId: artist, kind: 'verified_member', action: 'rejoin', evidence: [{ kind: 'e' }] },
  });
  assert.equal(rejoin.body.history.length, 2);
  // 重启协议：另开第二连接＋全新仓储，只从原库读回复断言
  //（node:sqlite 测试中途中断连接会在退出期崩溃；第二连接等价落实「关闭库重装」的判定隔离）
  const dbPath = path.join(fixture.dir, 'test.db');
  const reopened = openDatabase(dbPath);
  let membership;
  try {
    migrate(reopened);
    const identityRepo2 = createIdentityRepository(reopened);
    membership = membershipOf(identityRepo2, societyId, artist);
  } finally {
    reopened.close(); // 断言失败也不泄漏第二连接句柄（否则整套 --test 挂住不退出）
  }
  assert.equal(membership.formerMember, true); // 退出日期未知仍为历史成员
  assert.equal(membership.currentMember, true); // rejoin 行 active
  assert.deepEqual(membership.history.map((r) => r.status), ['ended', 'active']);
  assert.deepEqual(membership.history.map((r) => r.endedAt), [null, null]);
});
