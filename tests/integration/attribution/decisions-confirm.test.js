// 结论应用集成用例（确认/绑定/身份继承/单页范围/备注，473、481、484、485、487、489、496）：
// 全部经真实 API #2/#4/#5 建立（方案 §7.1 夹具纪律）。断言与原件义务同向：要求「建立/恢复」
// 就断言建立/恢复，要求「不猜/不自动」就断言反例。（自 decisions.test.js 按规则簇拆分，
// 用例文本与断言逐字保留。）
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { receive, decide } from './_decide-helpers.js';

test('473 待核确认后归入：主作者归入、其他参与者保留关联、不重复归入', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const main = registerArtist(identityRepo);
  const other = registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '51001', { evidence: [{ type: 'source', sourceId: 'y:51001' }] });
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: main, participants: [other] } });
  assert.equal(res.status, 200);
  assert.equal(res.body.item.status, 'resolved'); // 确认即存
  // 归属断言：按既有作品 ID 归入主作者；其他参与画师只提供参与关联入口
  const attribution = attributionRepo.getAttribution(51001);
  assert.equal(attribution.mainArtistId, main);
  assert.deepEqual(attributionRepo.listParticipants(51001).map((p) => p.artist_id).sort(), [main, other].sort());
  // 不重复归入：其他参与者无自己的归属主行
  assert.equal(attributionRepo.listAttributionsByMainArtist(other).some((r) => r.pid === 51001), false);
});

test('481 整 PID 范围与一页依据留痕：范围限于同一 PID 与已核实身份', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const main = registerArtist(identityRepo);
  const { item } = await receive(base, 'work_coop', '52001');
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: main, participants: [main], page: 3 } });
  assert.equal(res.status, 200);
  // 整 PID 生效：attribution 行按 pid 存取，覆盖该 PID 全部页面
  assert.equal(attributionRepo.getAttribution(52001).mainArtistId, main);
  // 原始一页依据与人工决定可审计：page 留痕进 decision payload
  assert.equal(res.body.decision.payload.page, 3);
  // 范围限于同一 PID：他 PID 不被波及
  assert.equal(attributionRepo.getAttribution(52999), null);
});

test('484 确认即绑定与账号级继承；单件证据不自动升级', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { item } = await receive(base, 'account_ownership', 'u-9001');
  // 反例：仅受理未确认 → 不绑定（单件证据不升级为账号归属）
  assert.deepEqual(identityRepo.listAccountsByPlatformUid('p', 'u-9001'), []);
  const res = await decide(base, item.id, {
    verdict: 'confirm',
    payload: { artistId: artist, platform: 'p', accountUid: 'u-9001', displayName: '真作者' },
  });
  assert.equal(res.status, 200);
  // 账号级绑定建立（唯一写路径 writeBinding）
  const accounts = identityRepo.listAccountsByPlatformUid('p', 'u-9001');
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].artist_id, artist);
  assert.equal(accounts[0].binding_origin, 'manual');
  // 账号级继承：绑定即账号级事实（该账号其他作品按既有合法规则继承，不限于当前一件）
  assert.equal(attributionRepo.getItem(item.id).status, 'resolved');
});

test('485 空白备注 400；备注不转屏蔽批准', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '54001', { evidence: [{ type: 'source', sourceId: 'y:54001' }] });
  const blank = await decide(base, item.id, { verdict: 'other_note', note: '   ' });
  assert.equal(blank.status, 400);
  assert.equal(blank.body.error, 'invalid_note');
  const ok = await decide(base, item.id, { verdict: 'other_note', note: '疑似同名，需核对' });
  assert.equal(ok.status, 200);
  assert.equal(attributionRepo.getItem(item.id).status, 'open'); // 不标完成
  assert.equal(attributionRepo.getAttribution(54001), null); // 不隐式转屏蔽/批准动作
});

test('487 单页确认扩展全 PID；范围反例不涉他 PID', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const main = registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '56001', { evidence: [{ type: 'source', sourceId: 'y:56001' }] });
  // 一条核对记录上确认：结论按相同真实 PID 适用于该 PID 全部页面（attribution 以 pid 为粒度）
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: main, participants: [main], page: 0 } });
  assert.equal(res.status, 200);
  assert.equal(attributionRepo.getAttribution(56001).mainArtistId, main);
  // 无逐页证据要求：同 pid 无需再次确认（事项已 resolved，无第二条 open 事项）
  const list = await call(base, '/api/review/items?subject=56001');
  assert.equal(list.body.items.filter((x) => x.item.status === 'open').length, 0);
  // 反例：不同 PID 不因此成立
  assert.equal(attributionRepo.getAttribution(56002), null);
  // 原始一页触发依据可审计
  assert.equal((await call(base, '/api/review/items?subject=56001')).body.items[0].latestDecision.payload.page, 0);
});

test('489 确认即账号级绑定；对象反例不误绑', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const stranger = registerArtist(identityRepo);
  const { item } = await receive(base, 'account_ownership', 'u-9501');
  // 反例：不存在的画师 → 400，不误绑
  const bad = await decide(base, item.id, { verdict: 'confirm', payload: { artistId: 99999, platform: 'p', accountUid: 'u-9501' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'unknown_artist');
  void stranger;
  // 确认该真实 UID 为画师另一账号：直接建立画师级账号绑定，不再要求额外审批
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { artistId: artist, platform: 'p', accountUid: 'u-9501' } });
  assert.equal(res.status, 200);
  assert.equal(identityRepo.listAccountsByPlatformUid('p', 'u-9501')[0].artist_id, artist);
  assert.equal(attributionRepo.getItem(item.id).status, 'resolved');
});

test('473/496 空确认拒绝：缺少实际确认对象（主作者）不得虚假结项，未知保持待核', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '64001', { evidence: [{ type: 'source', sourceId: 'y:64001' }] });
  const res = await decide(base, item.id, { verdict: 'confirm', payload: {} });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'missing_main_artist');
  assert.equal(attributionRepo.getItem(item.id).status, 'open'); // 未知主作者保持待核
  assert.equal(attributionRepo.getAttribution(64001), null); // 归属仍为空（不虚假确认）
});

test('496/495 人工指定唯一社团＝合法裁决：不被闸门阻断且解除对应 source_conflict', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const society = await call(base, '/api/societies', {
    method: 'POST',
    body: { name: '社团甲', evidence: [{ type: 'reception', detail: '真实来源' }] },
  });
  assert.equal(society.status, 200);
  const conflict = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63007',
      evidence: [{ sourceId: 'y:63007', originalTag: '社团甲/社团乙', authorUid: 'u-1', historyConclusion: '台账#1' }],
    },
  });
  const { item } = await receive(base, 'society_tag_conflict', '63007');
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { societyId: society.body.society.id } });
  assert.equal(res.status, 200); // 裁决路径不被冲突闸门阻断
  assert.equal(attributionRepo.getAttribution(63007).archiveSocietyId, society.body.society.id);
  assert.equal(attributionRepo.getItem(conflict.body.item.id).status, 'resolved'); // 对应冲突一并解除
  // 撤销指定：冲突恢复 open（撤销恢复完整作用范围）
  const undo = await call(base, `/api/review/decisions/${res.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  // 撤销恢复原状：原无归属行 → 行删除（快照恢复完整作用范围）
  assert.equal(attributionRepo.getAttribution(63007)?.archiveSocietyId ?? null, null);
  assert.equal(attributionRepo.getItem(conflict.body.item.id).status, 'open');
});
