// 492（G-CAND-513）：审核结论选择即保存，但必须可可靠撤销及追溯。
// 缺口＝备注保存链 PATCH → editNote → setItemNote 直接 UPDATE：无前值留存、无审计、无撤销入口。
// 本用例经真实 API #3（备注保存）与新撤销端点建立，断言保存→撤销→恢复原值且审计两条。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from '../attribution/_fixture.js';
import { receive } from '../attribution/_decide-helpers.js';

test('492 备注编辑可追溯可撤销：保存前值留存、撤销恢复原值、重复撤销真实反馈', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'work_owner_pending', '58005');

  const saved = await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: '第一版备注' } });
  assert.equal(saved.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, '第一版备注');
  // 保存审计：前值＋新值＋操作者入 append-only evidence（同一事务）
  const edits = attributionRepo.getItem(item.id).evidence.filter((e) => e.type === 'note_edit');
  assert.equal(edits.length, 1);
  assert.equal(edits[0].before, '');
  assert.equal(edits[0].after, '第一版备注');
  assert.equal(edits[0].operator, 'local');
  assert.ok(edits[0].at);

  // 撤销：恢复最近一次保存前值，并追加撤销审计（两条审计）
  const undo = await call(base, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(attributionRepo.getItem(item.id).note, '');
  const evidence = attributionRepo.getItem(item.id).evidence;
  assert.equal(evidence.filter((e) => e.type === 'note_edit').length, 1);
  const undoEntry = evidence.filter((e) => e.type === 'note_edit_undo');
  assert.equal(undoEntry.length, 1);
  assert.equal(undoEntry[0].restoredTo, '');

  // 重复撤销＝已变更的不可撤销情形，真实 409 反馈（不静默成功）
  const again = await call(base, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'not_undoable');
});

test('492 第二次保存的撤销恢复到第一次的值（只撤销最近一次，不回退更早历史）', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'work_owner_pending', '58007');
  await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'A' } });
  await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'B' } });
  const undo = await call(base, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, 'A');
  const edits = attributionRepo.getItem(item.id).evidence.filter((e) => e.type === 'note_edit');
  assert.deepEqual(edits.map((e) => [e.before, e.after]), [['', 'A'], ['A', 'B']]);
});

test('492 备注撤销对不存在的记录如实 404，不伪造恢复', async (t) => {
  const { routes } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const res = await call(base, '/api/review/items/999999/note-undo', { method: 'POST' });
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'item_not_found');
});

test('492/F-06 审核备注结论写入后，早先的受控编辑不可撤销（不覆盖已持久保存的审核内容）', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'work_owner_pending', '58031');
  // PATCH A → PATCH B，再以「其他，见备注」把 C 写入同一 note（真实结论应用路径）。
  assert.equal((await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'A' } })).status, 200);
  assert.equal((await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'B' } })).status, 200);
  const decided = await call(base, `/api/review/items/${item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'C' },
  });
  assert.equal(decided.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, 'C');

  // 撤销只能作用于当前版本的写入；已被审核结论覆盖时如实 409，且不把备注回滚成 A。
  const undo = await call(base, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_changed');
  assert.equal(attributionRepo.getItem(item.id).note, 'C', '已持久保存的审核内容不被旧撤销覆盖');
  // 任务原文仍是 C（结论链与备注同一事实）
  assert.equal(attributionRepo.getProposal(decided.body.decision.payload.taskId).taskText, 'C');
});

test('492/F-06 审核备注结论撤销不得覆盖之后已持久保存的备注（反向版本保护）', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'work_owner_pending', '58033');
  // 结论 A 写入备注；随后 PATCH B 成为更新的真实写入。
  const decided = await call(base, `/api/review/items/${item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'A' },
  });
  assert.equal(decided.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, 'A');
  assert.equal((await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'B' } })).status, 200);

  // 撤销旧结论 A：备注已被更新的 PATCH B 覆盖 → 真实 409，不回滚成空字符串。
  const undo = await call(base, `/api/review/decisions/${decided.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_changed');
  assert.equal(attributionRepo.getItem(item.id).note, 'B', '更新的备注不被旧撤销覆盖');
  assert.equal(attributionRepo.getDecision(decided.body.decision.id).status, 'applied', '撤销未生效');
});

test('492/F-06 与当前值相同的重复 PATCH 不产生可撤销写入，撤销恢复的是真实前值', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'work_owner_pending', '58032');
  assert.equal((await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'C' } })).status, 200);
  const first = await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'D' } });
  assert.equal(first.status, 200);
  assert.equal(first.body.changed, true);
  const repeat = await call(base, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'D' } });
  assert.equal(repeat.status, 200);
  assert.equal(repeat.body.changed, false, '重复提交如实返回未变更');
  assert.equal(
    attributionRepo.getItem(item.id).evidence.filter((e) => e.type === 'note_edit').length,
    2,
    '重复提交不新增编辑记录',
  );
  const undo = await call(base, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, 'C', '撤销恢复到真实前值，而不是留在 D');
});
