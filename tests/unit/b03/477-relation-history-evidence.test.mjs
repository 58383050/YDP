// 477（G-CAND-498）：关系只分已核实成员/合作关联两类，历史成员属成员关系状态。
// 缺口与 476 同源（退出证据无持久化路径）：本条核「历史按 G497 保留」的退出半边，
// 并核退出不产生第三类、重加入后历史行与证据都完整。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture } from '../../integration/attribution/_fixture.js';
import { createSociety, createRelation, membershipOf, RELATION_KINDS } from '../../../src/server/identity/societies.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

const kindsOf = (rows) => [...new Set(rows.map((r) => r.kind))];

test('477 退出是成员关系的历史状态而非第三类：退出证据留存、重加入后历史与证据完整', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const { society } = createSociety(identityRepo, { name: '社团', evidence: [{ kind: 'homepage' }] });
  createRelation(identityRepo, society.id, {
    artistId: artist, kind: 'verified_member', evidence: [{ kind: 'member_page' }], at: '2026-01-01T00:00:00Z',
  });
  createRelation(identityRepo, society.id, {
    artistId: artist,
    kind: 'verified_member',
    action: 'leave',
    evidence: [{ kind: 'exit_notice', url: 'https://y.example.test/exit' }],
    at: '2026-02-01T00:00:00Z',
  });
  createRelation(identityRepo, society.id, {
    artistId: artist, kind: 'verified_member', action: 'rejoin', evidence: [{ kind: 'member_page', round: 2 }],
    at: '2026-03-01T00:00:00Z',
  });

  const history = identityRepo.listSocietyRelations({ societyId: society.id, artistId: artist });
  // 两类枚举不变：退出/重加入不引入第三类顶层关系
  assert.deepEqual(kindsOf(history), ['verified_member']);
  assert.ok(RELATION_KINDS.includes('verified_member'));
  assert.deepEqual(history.map((r) => r.status), ['ended', 'active']);
  // 已退出那行：加入证据与退出证据都在（G497 有证据的历史变化）
  assert.ok(history[0].evidence.some((e) => e.kind === 'member_page'), '加入证据保留');
  assert.ok(history[0].evidence.some((e) => JSON.stringify(e).includes('exit_notice')), '退出证据留存');
  // 历史状态判定：当前成员为真、曾经成员为真（过去成员不当现在成员）
  const membership = membershipOf(identityRepo, society.id, artist);
  assert.equal(membership.currentMember, true);
  assert.equal(membership.formerMember, true);
});

test('477 退出时间未知不补造，但退出证据仍按证据留存', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const { society } = createSociety(identityRepo, { name: '社团', evidence: [{ kind: 'homepage' }] });
  createRelation(identityRepo, society.id, {
    artistId: artist, kind: 'collaboration', evidence: [{ kind: 'project', projectId: 'p-1' }],
  });
  createRelation(identityRepo, society.id, {
    artistId: artist, kind: 'collaboration', action: 'leave', evidence: [{ kind: 'exit_notice', note: '合作结束' }],
  });
  const [row] = identityRepo.listSocietyRelations({ societyId: society.id, artistId: artist });
  assert.equal(row.status, 'ended');
  assert.equal(row.startedAt, null); // 无可信时间不补造
  assert.equal(row.endedAt, null); // 退出时间未知保持 NULL
  assert.ok(row.evidence.some((e) => e.kind === 'project'), '加入证据保留');
  assert.ok(row.evidence.some((e) => JSON.stringify(e).includes('exit_notice')), '退出证据留存');
  // 合作关联退出不改变成员身份（477(1)(3)）
  const membership = membershipOf(identityRepo, society.id, artist);
  assert.equal(membership.currentMember, false);
  assert.equal(membership.formerMember, false);
});
