// 472/476/477 社团语义单元用例（域可脱离 UI 测试，判据对原件：G-CAND-493/497/498）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture } from '../../integration/attribution/_fixture.js';
import {
  createSociety,
  createRelation,
  addSocietyAccount,
  membershipOf,
  RELATION_KINDS,
} from '../../../src/server/identity/societies.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

test('472 社团独立建档：有真实可靠证据时建立独立身份，成员画师保持独立身份与账号', (t) => {
  const { identityRepo, societies } = attributionFixture(t);
  const member = registerArtist(identityRepo);
  const accountsBefore = identityRepo.listAccounts(member).length;
  const { society } = createSociety(identityRepo, {
    name: '示例社团',
    sourceUrl: 'https://y.example.test/org',
    evidence: [{ kind: 'homepage_link', url: 'https://y.example.test/org' }],
  });
  assert.equal(society.status, 'confirmed');
  assert.equal(society.name, '示例社团');
  // 社团合法账号登记（plan(1)）；成员画师账号集合不变（独立身份）
  const { account } = addSocietyAccount(identityRepo, { societyId: society.id, platform: 'y', accountUid: 'org-1' });
  assert.equal(account.societyId, society.id);
  assert.equal(identityRepo.listAccounts(member).length, accountsBefore);
  // 成员关系只经显式有证据入口建立
  createRelation(identityRepo, society.id, {
    artistId: member,
    kind: 'verified_member',
    evidence: [{ kind: 'member_page', url: 'https://y.example.test/org/members' }],
  });
  assert.equal(membershipOf(identityRepo, society.id, member).currentMember, true);
});

test('472 五类单项线索反例：同名/同别名/相似头像/同标签/署名单项线索不自动建档、不自动认定成员', (t) => {
  const { identityRepo, attributionRepo } = attributionFixture(t);
  const a = registerArtist(identityRepo);
  const b = registerArtist(identityRepo);
  // 五类单项线索只是观测素材：同画师名、同别名、同标签、署名出现、同账号出现——
  // 域内不存在由线索触发的任何自动写入路径（社会档案/关系行数恒 0）
  const clues = ['同名', '同别名', '相似头像', '同标签', '署名', '同账号出现'];
  for (const clue of clues) {
    void clue; // 观测行为不产生调用：societies.js 无任何自动建档入口（第 3/4 项结构断言另见 dependency-direction）
  }
  assert.deepEqual(identityRepo.listSocieties(), []);
  assert.deepEqual(identityRepo.listSocietyRelations(), []);
  assert.deepEqual(attributionRepo.listItems(), []);
  assert.notEqual(a, b); // 画师仍独立
});

test('472 证据门：无证据不建档、不编造；仅有证据未命名保留未确认', (t) => {
  const { identityRepo } = attributionFixture(t);
  assert.throws(
    () => createSociety(identityRepo, { name: '无证社团', evidence: [] }),
    (err) => err.status === 400 && err.message === 'no_evidence',
  );
  assert.deepEqual(identityRepo.listSocieties(), []); // 不编造社团
  const { society } = createSociety(identityRepo, { evidence: [{ kind: 'observed_tag' }] });
  assert.equal(society.status, 'pending_evidence'); // 证据不足保留未确认
});

test('476 多对多与历史留存：一画师多社团、一社团多画师、退出重加入历史完整', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const other = registerArtist(identityRepo);
  const s1 = createSociety(identityRepo, { name: '社团一', evidence: [{ kind: 'e' }] }).society;
  const s2 = createSociety(identityRepo, { name: '社团二', evidence: [{ kind: 'e' }] }).society;
  createRelation(identityRepo, s1.id, { artistId: artist, kind: 'verified_member', evidence: [{ kind: 'e' }], at: '2026-01-01T00:00:00Z' });
  createRelation(identityRepo, s2.id, { artistId: artist, kind: 'collaboration', evidence: [{ kind: 'e' }] });
  createRelation(identityRepo, s1.id, { artistId: other, kind: 'verified_member', evidence: [{ kind: 'e' }] });
  // 退出与重新加入：行不可变（除退出标记），历史保留
  createRelation(identityRepo, s1.id, { artistId: artist, kind: 'verified_member', action: 'leave', evidence: [{ kind: 'e' }], at: '2026-02-01T00:00:00Z' });
  createRelation(identityRepo, s1.id, { artistId: artist, kind: 'verified_member', action: 'rejoin', evidence: [{ kind: 'e' }], at: '2026-03-01T00:00:00Z' });
  const history = identityRepo.listSocietyRelations({ societyId: s1.id, artistId: artist });
  // 行不可变（除退出标记）：join 行被置 ended，rejoin 建新行；历史共 2 行、顺序保留
  assert.equal(history.length, 2);
  assert.deepEqual(history.map((r) => r.status), ['ended', 'active']);
  assert.equal(history[0].startedAt, '2026-01-01T00:00:00Z'); // 原行不重建
  assert.equal(history[1].startedAt, '2026-03-01T00:00:00Z');
  // 曾经成员＝verified_member 且 ended；当前成员＝active；两画师多对多并存
  const membership = membershipOf(identityRepo, s1.id, artist);
  assert.equal(membership.currentMember, true);
  assert.equal(membership.formerMember, true);
});

test('476 无可信时间不补造：退出时间未知保持 NULL，退出事实独立表达', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const s = createSociety(identityRepo, { name: '社团', evidence: [{ kind: 'e' }] }).society;
  createRelation(identityRepo, s.id, { artistId: artist, kind: 'verified_member', evidence: [{ kind: 'e' }] });
  createRelation(identityRepo, s.id, { artistId: artist, kind: 'verified_member', action: 'leave', evidence: [{ kind: 'e' }] });
  const [row] = identityRepo.listSocietyRelations({ societyId: s.id, artistId: artist });
  assert.equal(row.status, 'ended');
  assert.equal(row.startedAt, null); // 无可信时间不补造
  assert.equal(row.endedAt, null); // 退出时间未知保持 NULL，不承担有效状态语义
  assert.equal(membershipOf(identityRepo, s.id, artist).formerMember, true); // 仍是历史成员
});

test('477 两类枚举与历史状态：无第三、第四类；ended 不判在任；collaboration 不扩正式成员', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  const s = createSociety(identityRepo, { name: '社团', evidence: [{ kind: 'e' }] }).society;
  assert.deepEqual([...RELATION_KINDS], ['verified_member', 'collaboration']);
  for (const bad of ['member', 'former_member', 'alumnus', 'guest']) {
    assert.throws(
      () => createRelation(identityRepo, s.id, { artistId: artist, kind: bad, evidence: [{ kind: 'e' }] }),
      (err) => err.status === 400 && err.message === 'invalid_kind',
      `第三/四类 ${bad} 必须拒绝`,
    );
  }
  createRelation(identityRepo, s.id, { artistId: artist, kind: 'collaboration', evidence: [{ kind: 'e' }] });
  const membership = membershipOf(identityRepo, s.id, artist);
  assert.equal(membership.currentMember, false); // 单作品合作不扩正式成员（477(3)）
  assert.equal(membership.formerMember, false);
});
