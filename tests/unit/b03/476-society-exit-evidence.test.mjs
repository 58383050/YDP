// 476（G-CAND-497）：同一画师多个社团关联，成员加入/退出历史按证据留存。
// 缺口＝societies.js leave 分支只置 ended，evidence 参数在退出时无持久化路径。
// 本用例只经真实入口（createSociety/createRelation）建立事实，不直写 SQL。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture } from '../../integration/attribution/_fixture.js';
import { createSociety, createRelation, membershipOf } from '../../../src/server/identity/societies.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

const hasExitNotice = (evidence) => evidence.some((e) => JSON.stringify(e).includes('exit_notice'));

test('476 退出证据与加入证据同存于同一关系行（append-only，不删加入证据）', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const { society } = createSociety(identityRepo, {
    name: '示例社团',
    evidence: [{ kind: 'homepage_link', url: 'https://y.example.test/org' }],
  });
  createRelation(identityRepo, society.id, {
    artistId: artist,
    kind: 'verified_member',
    evidence: [{ kind: 'member_page', url: 'https://y.example.test/org/members' }],
    at: '2026-01-01T00:00:00Z',
  });
  createRelation(identityRepo, society.id, {
    artistId: artist,
    kind: 'verified_member',
    action: 'leave',
    evidence: [{ kind: 'exit_notice', url: 'https://y.example.test/org/exit' }],
    at: '2026-02-01T00:00:00Z',
  });

  const [row] = identityRepo.listSocietyRelations({ societyId: society.id, artistId: artist });
  assert.equal(row.status, 'ended');
  // 加入证据仍在（append-only：退出不覆盖、不清空）
  assert.ok(row.evidence.some((e) => e.kind === 'member_page'), '加入证据必须保留');
  // 退出证据已持久化（退出时不再丢弃调用方给出的证据）
  assert.ok(hasExitNotice(row.evidence), '退出证据必须留存');
  // 曾经成员＝成员关系的历史状态（477 同一表示），当前成员为否
  const membership = membershipOf(identityRepo, society.id, artist);
  assert.equal(membership.currentMember, false);
  assert.equal(membership.formerMember, true);
});

test('476 无证据退出被证据门拒绝：不产生无证据的历史变化', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const { society } = createSociety(identityRepo, { name: '社团', evidence: [{ kind: 'e' }] });
  createRelation(identityRepo, society.id, {
    artistId: artist, kind: 'verified_member', evidence: [{ kind: 'member_page' }],
  });
  assert.throws(
    () => createRelation(identityRepo, society.id, { artistId: artist, kind: 'verified_member', action: 'leave', evidence: [] }),
    (err) => err.status === 400 && err.message === 'no_evidence',
  );
  const [row] = identityRepo.listSocietyRelations({ societyId: society.id, artistId: artist });
  assert.equal(row.status, 'active'); // 无证据退出未生效
});
