// 纠错集成用例（建链/取消错属/争议/解除，482、483、486、488）：
// 全部经真实 API #2/#4/#5 建立（方案 §7.1 夹具纪律）。断言与原件义务同向：要求「建立/恢复」
// 就断言建立/恢复，要求「不猜/不自动」就断言反例。（自 decisions.test.js 按规则簇拆分，
// 用例文本与断言逐字保留。）
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { receive, decide } from './_decide-helpers.js';

test('482 纠错建新链解除旧链；原 Y 审计保留；缺证不猜 PID', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'source_link', 'y:52002', {
    evidence: [{ type: 'source', sourceWorkId: 'y-1', platform: 'y', uploadedAt: '2026-01-01T00:00:00Z', uploaderPlatform: 'y', uploaderUid: 'u1' }],
  });
  // 建旧错链（旧 pid 51002 挂 y:52002）
  const wrong = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:52002', pid: 51002, correctPid: 51002 } });
  assert.equal(wrong.status, 200);
  assert.equal(attributionRepo.getAttribution(51002).yid, 'y:52002');
  // 确证关联错误 + 准确 PID 证据 → 关联到正确 PID 并解除旧错链
  const fix = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:52002', pid: 51002, correctPid: 51003 } });
  assert.equal(fix.status, 200);
  assert.equal(attributionRepo.getAttribution(51003).yid, 'y:52002'); // 新链
  assert.equal(attributionRepo.getAttribution(51002).yid, null);      // 旧错链解除
  // 原 Y 审计保留：证据条目与全部决策行仍在
  const after = await call(base, '/api/review/items?subject=y%3A52002');
  assert.equal(after.body.items[0].item.evidence.some((e) => e.type === 'source'), true);
  assert.equal(after.body.items[0].item.evidence.filter((e) => e.type === 'source').length, 1);
  // 缺证不猜 PID：无 correctPid → 400，不自动填
  const { item: item2 } = await receive(base, 'source_link', 'y:52004');
  const bad = await decide(base, item2.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:52004', pid: 51005 } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'missing_correct_pid');
});

test('483 正确关联取消错属；证据不足仅屏蔽待核', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const correct = registerArtist(identityRepo);
  const wrong = registerArtist(identityRepo);
  const { item } = await receive(base, 'artist_label', '53001');
  await decide(base, item.id, { verdict: 'confirm', payload: { action: 'confirm_artist', correctArtistId: wrong, participants: [wrong] } });
  // 证据充分：建立正确关联并取消对错误画师的归属
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'confirm_artist', correctArtistId: correct, wrongArtistId: wrong } });
  assert.equal(res.status, 200);
  assert.equal(attributionRepo.getAttribution(53001).mainArtistId, correct);
  assert.equal(attributionRepo.listParticipants(53001).some((p) => p.artist_id === wrong), false);
  // 原始证据不删除：决策行只追加
  assert.ok((await call(base, '/api/review/items?subject=53001')).body.items[0].latestDecision);
  // 证据不足：只屏蔽被确认错误的归属并保留待核（不认定另一画师账号）
  const { item: item2 } = await receive(base, 'artist_label', '53002');
  await decide(base, item2.id, { verdict: 'confirm', payload: { action: 'confirm_artist', correctArtistId: wrong, participants: [wrong] } });
  const block = await decide(base, item2.id, { verdict: 'confirm', payload: { action: 'block', wrongArtistId: wrong } });
  assert.equal(block.status, 200);
  assert.equal(attributionRepo.getAttribution(53002).mainArtistId, null); // 错误归属被屏蔽
  assert.equal(attributionRepo.getItem(item2.id).status, 'open'); // 保留待核
});

test('486 争议关联不作可信来源判定面；原作品与证据保留', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'source_link', 'y:55001', {
    evidence: [{ type: 'source', sourceWorkId: 'y-9', platform: 'y', uploadedAt: '2026-01-01T00:00:00Z', uploaderPlatform: 'y', uploaderUid: 'u' }],
  });
  await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:55001', pid: 55001, correctPid: 55001 } });
  const dispute = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'dispute', pid: 55001 } });
  assert.equal(dispute.status, 200);
  const view = attributionRepo.getAttribution(55001);
  assert.equal(view.pLinkState, 'disputed'); // 判定面：不展示为已确认来源（展示归 B05）
  assert.equal(view.yid, 'y:55001'); // 原 Y 作品保留
  assert.equal(attributionRepo.getItem(item.id).evidence.length >= 1, true); // 审核证据保留
  // 纠正后可用新可信关系恢复展示
  const restore = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'restore', pid: 55001 } });
  assert.equal(restore.status, 200);
  assert.equal(attributionRepo.getAttribution(55001).pLinkState, 'linked');
});

test('488 无正确 PID 仅解除；不自动推断新 PID', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'source_link', 'y:57001');
  await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:57001', pid: 57001, correctPid: 57001 } });
  assert.equal(attributionRepo.getAttribution(57001).yid, 'y:57001');
  // 确认绑定有错：不知正确 PID 也立即解除
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'unlink', pid: 57001 } });
  assert.equal(res.status, 200);
  assert.equal(attributionRepo.getAttribution(57001).yid, null);
  // 不从标签/相似画面/备注自动推断新 PID：无新链产生（pid 57001 之外无 yid 链）
  const list = await call(base, '/api/review/items?subject=y%3A57001');
  assert.equal(list.body.items.length, 1);
  // 旧 Y 作品与原始证据保留：决策链只追加（relink + unlink 两行 + before 快照）
  const chain = attributionRepo.listDecisions(item.id);
  assert.deepEqual(chain.map((d) => d.verdict), ['confirm', 'confirm']);
  assert.deepEqual(chain[0].before.ownership[0].attribution?.yid ?? null, null); // 首次确认前原状
  assert.deepEqual(chain[1].before.ownership[0].attribution?.yid ?? null, 'y:57001'); // 解除前旧链在档
});
