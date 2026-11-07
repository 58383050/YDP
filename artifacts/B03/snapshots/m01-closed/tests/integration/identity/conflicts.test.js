import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFLICT_EVIDENCE,
  bindingSnapshot,
  identityFixture,
  sameNameDifferentUidFixture,
  seedBinding,
  syntheticDoubleKeyFixture,
  syntheticSameUidFixture,
} from './_fixture.js';
import { detectConflicts } from '../../../src/server/identity/conflicts.js';
import { archiveAccount, requestArchive, unbindAccount, writeBinding } from '../../../src/server/identity/binding.js';

test('58 同平台同账号 ID 挂在多个画师时产生只读冲突提醒', (t) => {
  const { repo, first, second } = syntheticSameUidFixture(t);
  const conflicts = detectConflicts(repo);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].platform, 'p');
  assert.equal(conflicts[0].accountUid, 'u-1');
  assert.deepEqual(
    conflicts[0].artists.map((a) => a.artistId).sort((x, y) => x - y),
    [first, second].sort((x, y) => x - y),
  );
  assert.equal(conflicts[0].evidence.length, 2);
  for (const item of conflicts[0].evidence) {
    assert.equal(typeof item.accountId, 'number');
    assert.equal(item.displayName, '同名账号');
  }
  const strong = conflicts[0].evidence.flatMap((item) => item.evidenceItems).filter((e) => e.kind === 'homepage_link');
  assert.deepEqual(strong, CONFLICT_EVIDENCE);
  assert.equal(conflicts[0].evidence.filter((item) => item.evidenceItems.length === 0).length, 1);
});

test('58 不同平台同名与同画师同平台多账号不产生提醒', (t) => {
  const { repo, first } = syntheticSameUidFixture(t);
  // 不同平台同名
  seedBinding(repo, { artistId: first, platform: 'y', accountUid: 'u-1', displayName: '同名账号' });
  assert.equal(detectConflicts(repo).length, 1);
  // 同画师同平台合法多账号
  seedBinding(repo, { artistId: first, platform: 'p', accountUid: 'u-2', displayName: '同名账号' });
  assert.equal(detectConflicts(repo).length, 1);
});

test('58 冲突提醒只读：检测前后绑定快照与事件数不变', (t) => {
  const { repo } = syntheticSameUidFixture(t);
  const before = bindingSnapshot(repo);
  const events = repo.listEvents().length;
  detectConflicts(repo);
  detectConflicts(repo);
  assert.deepEqual(bindingSnapshot(repo), before);
  assert.equal(repo.listEvents().length, events);
});

test('58 已撤销的跨画师错误关联不复活', (t) => {
  const { repo, secondAccount } = syntheticSameUidFixture(t);
  assert.equal(detectConflicts(repo).length, 1);
  unbindAccount(repo, secondAccount);
  assert.equal(detectConflicts(repo).length, 0);
  detectConflicts(repo);
  assert.equal(detectConflicts(repo).length, 0);
});

test('58 重复绑定同一账号不改变既有绑定快照', (t) => {
  const { repo, first } = syntheticSameUidFixture(t);
  const before = bindingSnapshot(repo);
  writeBinding(repo, { artistId: first, platform: 'p', accountUid: 'u-1', origin: 'manual' });
  assert.deepEqual(bindingSnapshot(repo), before);
});

// R19：真实样本是同平台同名、不同 UID，按判定键不构成冲突。
test('58 真实样本同平台同名不同 UID 不产生冲突', (t) => {
  const { repo } = sameNameDifferentUidFixture(t);
  assert.equal(repo.listAccountsByPlatformUid('p', 'uid-a').length, 1);
  assert.equal(repo.listAccountsByPlatformUid('p', 'uid-b').length, 1);
  assert.equal(detectConflicts(repo).length, 0);
});

// R11a / B1：两个冲突键同时存在返回两组、各带各自 members，不互相吞并。
test('58 两个冲突键同时存在时返回两条且各带 members', (t) => {
  const { repo } = syntheticDoubleKeyFixture(t);
  const groups = repo.listConflictRows();
  assert.equal(groups.length, 2);
  for (const group of groups) {
    assert.ok(group.platform === 'p');
    assert.ok(['k-1', 'k-2'].includes(group.accountUid));
    assert.equal(group.members.length, 2);
  }
  const conflicts = detectConflicts(repo);
  assert.equal(conflicts.length, 2);
  for (const c of conflicts) {
    assert.equal(c.artists.length, 2);
    assert.equal(c.evidence.length, 2);
  }
});

// R11b / R19：改判到已占有该键的画师撞 UNIQUE，整事务回滚、原行与事件不动。
test('58 改判到已占有该键的画师撞 UNIQUE 回滚且原行不动', (t) => {
  const { repo, first, second, firstAccount } = syntheticSameUidFixture(t);
  const eventsBefore = repo.listEvents().length;
  assert.throws(() => writeBinding(repo, { artistId: second, platform: 'p', accountUid: 'u-1' }));
  assert.equal(repo.getAccount(firstAccount).artist_id, first);
  assert.equal(repo.listEvents().length, eventsBefore);
  assert.equal(detectConflicts(repo).length, 1);
});

// R11b / R19：改判到尚未占有该键的第三画师，该键仍挂两画师、冲突数仍 1。
test('58 改判到第三画师该键仍两画师且冲突数仍 1', (t) => {
  const { repo } = syntheticSameUidFixture(t);
  const third = repo.createArtist();
  const result = writeBinding(repo, { artistId: third, platform: 'p', accountUid: 'u-1' });
  assert.equal(result.conflicts.length, 1);
  assert.equal(detectConflicts(repo).length, 1);
});

// R11b：人工解绑使该键 0 条且不复活，响应携带本次键判定结果。
test('58 人工解绑后该键零条且不复活，响应携判定结果', (t) => {
  const { repo, secondAccount } = syntheticSameUidFixture(t);
  const result = unbindAccount(repo, secondAccount);
  assert.equal(result.removed, true);
  assert.equal(result.conflicts.length, 0);
  assert.equal(detectConflicts(repo).length, 0);
  detectConflicts(repo);
  assert.equal(detectConflicts(repo).length, 0);
});

// R11b：四个写入动作的响应形状与本次键判定结果。
test('58 绑定与归档响应携带本次键判定结果', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const bound = seedBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  assert.ok(Array.isArray(bound.conflicts));
  assert.equal(bound.conflicts.length, 0);

  const pending = requestArchive(repo, bound.account.id);
  assert.equal(pending.account.status, 'pending_archive');
  assert.equal(pending.conflicts, undefined);

  const archived = archiveAccount(repo, bound.account.id, { confirmed: true });
  assert.equal(archived.account.status, 'archived');
  assert.ok(Array.isArray(archived.conflicts));
});

// R11a / S5：归档账号退出有效集后该键冲突解除。
test('58 归档退出有效集后该键冲突解除', (t) => {
  const { repo, secondAccount } = syntheticSameUidFixture(t);
  assert.equal(detectConflicts(repo).length, 1);
  const archived = archiveAccount(repo, secondAccount, { confirmed: true });
  assert.equal(archived.account.status, 'archived');
  assert.equal(archived.conflicts.length, 0);
  assert.equal(detectConflicts(repo).length, 0);
});
