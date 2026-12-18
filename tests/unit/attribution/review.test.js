// review.js 结论语义单元用例（无 HTTP）：受理校验、KINDS 枚举、495 闸门、485/492 结论级语义、
// 498 导入语义。判据对原件：G-CAND-513/515/516/519。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture } from '../../integration/attribution/_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { KINDS, VERDICTS } from '../../../src/server/attribution/review.js';

test('§8 S1 KINDS 恰八类且冻结：枚举即受理唯一权威', () => {
  assert.equal(Object.isFrozen(KINDS), true);
  assert.deepEqual([...KINDS], [
    'work_owner_pending', 'work_coop', 'source_link', 'artist_label',
    'account_ownership', 'source_conflict', 'society_tag_conflict', 'file_repair',
  ]);
  assert.deepEqual([...VERDICTS], ['confirm', 'reject', 'pause', 'other_note']);
});

test('受理校验：清单外 kind 400 invalid_kind、空 subject 400 invalid_subject', (t) => {
  const { review } = attributionFixture(t);
  assert.throws(() => review.receiveItem({ kind: 'cross_source_suspect', subjectKey: '1' }), (e) => e.status === 400 && e.message === 'invalid_kind');
  assert.throws(() => review.receiveItem({ kind: 'work_owner_pending', subjectKey: '' }), (e) => e.status === 400 && e.message === 'invalid_subject');
});

test('495 冲突闸门（单元面）：open source_conflict 存在即拒绝同 pid 新归属结论', (t) => {
  const { review, attributionRepo, identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const { item: conflict } = review.receiveItem({
    kind: 'source_conflict',
    subjectKey: '7001',
    evidence: [{ sourceId: 'y:1', tag: 'A', authorUid: 'u1', history: '结论出处' }],
  });
  assert.equal(conflict.status, 'open');
  const { item: pending } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '7001' });
  assert.throws(
    () => review.applyDecision(pending.id, { verdict: 'confirm', payload: { mainArtistId: artist } }),
    (e) => e.status === 409 && e.message === 'conflict_paused',
  );
  // 无冲突 pid 不受累（确认需携带真实确认对象：主作者，G494）
  const { item: other } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '7002', evidence: [{ type: 'source', sourceId: 'y:7002' }] });
  const result = review.applyDecision(other.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(result.item.status, 'resolved');
  void attributionRepo;
});

test('473/494 空确认拒绝（单元面）：无主作者的 confirm 不得虚假结项', (t) => {
  const { review, attributionRepo } = attributionFixture(t);
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '7003' });
  assert.throws(
    () => review.applyDecision(item.id, { verdict: 'confirm', payload: {} }),
    (e) => e.status === 400 && e.message === 'missing_main_artist',
  );
  assert.equal(attributionRepo.getItem(item.id).status, 'open');
  assert.equal(attributionRepo.getAttribution(7003), null);
});

test('485 其他备注：空白 400；有意义文本保存且不转屏蔽/批准、不标完成、计入待核', (t) => {
  const { review, attributionRepo } = attributionFixture(t);
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '8001' });
  for (const bad of ['', '   ']) {
    assert.throws(
      () => review.applyDecision(item.id, { verdict: 'other_note', note: bad }),
      (e) => e.status === 400 && e.message === 'invalid_note',
    );
  }
  const { decision, item: after } = review.applyDecision(item.id, { verdict: 'other_note', note: '疑似同名不同人，待核' });
  assert.equal(after.status, 'open'); // 不标完成，继续计入待核计数
  assert.equal(after.note, '疑似同名不同人，待核');
  // 不隐式转换成屏蔽或批准动作：无归属写入（无 attribution 行）、无绑定写入
  assert.equal(attributionRepo.getAttribution(8001), null);
  assert.equal(decision.verdict, 'other_note');
});

test('494 暂不处理：留待办并计数、无授权副作用', (t) => {
  const { review, attributionRepo } = attributionFixture(t);
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '9001' });
  review.applyDecision(item.id, { verdict: 'pause' });
  const after = attributionRepo.getItem(item.id);
  assert.equal(after.status, 'open'); // 不单设分组，留在普通待办
  assert.equal(attributionRepo.countItems().open, 1);
  assert.equal(attributionRepo.getAttribution(9001), null); // 无归属/绑定副作用
});

test('492 结论链：supersedes 只追加、撤销真实恢复、二次撤销 409 not_undoable', (t) => {
  const { review, attributionRepo, identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '10001', evidence: [{ type: 'source', sourceId: 'y:10001' }] });
  const first = review.applyDecision(item.id, { verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } });
  assert.equal(attributionRepo.getAttribution(10001).mainArtistId, artist);
  // 新结论覆盖：链上 supersedes 指向前一条
  const second = review.applyDecision(item.id, { verdict: 'pause' });
  assert.equal(second.decision.supersedes, first.decision.id);
  // 撤销 pause：item 恢复 resolved（pause 的 before.itemStatus）
  const undoPause = review.undoDecision(second.decision.id);
  assert.equal(undoPause.restored, true);
  assert.equal(attributionRepo.getItem(item.id).status, 'resolved');
  // 撤销 pause 本身（undo 行）→ 再撤销被后继覆盖的原行：真实反馈不可撤销
  assert.throws(
    () => review.undoDecision(second.decision.id),
    (e) => e.status === 409 && e.message === 'not_undoable',
  );
  // 撤销 confirm：归属真实恢复（行删除/原值写回）
  const undoConfirm = review.undoDecision(first.decision.id);
  assert.equal(undoConfirm.restored, true);
  assert.equal(attributionRepo.getItem(item.id).status, 'open'); // before.itemStatus 恢复
  assert.equal(attributionRepo.getAttribution(10001), null); // 快照还原：原无行则删行
});

test('498 导入语义：已存在 subject 保留现况、旧结论仅作证据引用并入；新记录一律 open', (t) => {
  const { review, attributionRepo } = attributionFixture(t);
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '11001' });
  review.applyDecision(item.id, { verdict: 'pause' });
  const result = review.importRecords({
    items: [
      { id: item.id, kind: 'work_owner_pending', subjectKey: '11001' },
      { kind: 'artist_label', subjectKey: '11002', evidence: [{ type: 'reception' }] },
    ],
    decisions: [{ itemId: item.id, verdict: 'confirm', at: '2025-01-01T00:00:00Z' }],
  });
  assert.deepEqual(result, { imported: 1, merged: 1 });
  const existing = attributionRepo.getItem(item.id);
  assert.equal(existing.status, 'open'); // 现况不被无声覆盖（pause 后 undo 前的 open；此处验证未变 resolved）
  const ref = existing.evidence.find((e) => e.type === 'import_reference');
  assert.equal(ref.importedDecisions.length, 1); // 旧结论仅作证据引用
  const created = attributionRepo.findItem('artist_label', '11002');
  assert.equal(created.status, 'open'); // 新记录重新核实（不标已人工核实）
  // 旧作用域决定不被反向撤销：引用行只追加，无删除
  assert.equal(attributionRepo.listDecisions(item.id).every((d) => d.verdict !== 'undo' || d.status === 'applied'), true);
});

test('492 重复导入不无声重复：同批记录再导入只追加引用，不复制事项', (t) => {
  const { review, attributionRepo } = attributionFixture(t);
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '12001' });
  const record = {
    items: [{ id: item.id, kind: 'work_owner_pending', subjectKey: '12001' }],
    decisions: [{ itemId: item.id, verdict: 'confirm' }],
  };
  review.importRecords(record);
  const before = attributionRepo.listItems().length;
  const second = review.importRecords(record);
  assert.deepEqual(second, { imported: 0, merged: 1 });
  assert.equal(attributionRepo.listItems().length, before); // 不产生第二条（SUP-06 结构防线同源）
});
