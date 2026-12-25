// 552/479/486/542 归属判定单元用例（判定唯一定义点 ownership.js，判据对原件：
// GM-131 / G-CAND-500 / G-CAND-507 / GM-009）。夹具经 repository 真实持久投影。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture } from '../../integration/attribution/_fixture.js';
import { registerArtist, writeBinding, unbindAccount } from '../../../src/server/identity/binding.js';
import { renameArtist } from '../../../src/server/identity/names.js';
import {
  applyOwnerDecision,
  effectiveOwnership,
  resolveArchiveTarget,
  societyWorksForArtist,
  resolveMainSource,
} from '../../../src/server/attribution/ownership.js';

test('552 同平台重复相同原图较早来源胜出：先插较晚上传者、再插较早者，主来源不按写入顺序', () => {
  // 先写较晚上传者、后写较早者（写入顺序与时间倒序）
  const facts = [
    { sourceWorkId: 'late', platform: 'p', uploadedAt: '2026-05-01T00:00:00Z' },
    { sourceWorkId: 'early', platform: 'p', uploadedAt: '2026-01-01T00:00:00Z' },
  ];
  const result = resolveMainSource(facts);
  assert.equal(result.main, 'early'); // 主记录取上传较早来源（GM-131 判定①）
  assert.deepEqual(result.associated, ['late']); // 其余关联保留（选择非删除）
});

test('552 跨平台 P 优先于更早的 Y：不因 Y 更早改优先级，Y 关联与时间证据保留', () => {
  const facts = [
    { sourceWorkId: 'y-early', platform: 'y', uploadedAt: '2020-01-01T00:00:00Z' },
    { sourceWorkId: 'p-late', platform: 'p', uploadedAt: '2026-01-01T00:00:00Z' },
  ];
  const result = resolveMainSource(facts);
  assert.equal(result.main, 'p-late'); // P>Y>D（判定②独立排序）
  assert.equal(result.mainPlatform, 'p');
  assert.deepEqual(result.associated, ['y-early']);
});

test('552 跨平台新增站点按通用顺序排序，且支持传入自定义优先序', () => {
  const facts = [
    { sourceWorkId: 'g-1', platform: 'g', uploadedAt: '2020-01-01T00:00:00Z' },
    { sourceWorkId: 'tw-1', platform: 'twitter', uploadedAt: '2026-01-01T00:00:00Z' },
  ];
  const defaultRes = resolveMainSource(facts);
  assert.equal(defaultRes.main, 'tw-1'); // 默认 artistSites 序：一手站 TWITTER 优先于图站 G
  assert.equal(defaultRes.mainPlatform, 'twitter');

  const customRes = resolveMainSource(facts, ['Y', 'G', 'P', 'D', 'TWITTER']);
  assert.equal(customRes.main, 'g-1'); // 传入通用顺序时按通用顺序 G > TWITTER
  assert.equal(customRes.mainPlatform, 'g');
});

test('479 归档目标：可信社团归属→唯一社团文件夹名（naming 派生），主作者未知不排除', (t) => {
  const { attributionRepo, identityRepo } = attributionFixture(t);
  const s = identityRepo.createSociety({ name: '示例/社团', sourceUrl: null, evidence: [], status: 'confirmed' });
  applyOwnerDecision(attributionRepo, { pid: 1001, setArchiveSociety: s.id });
  const target = resolveArchiveTarget(attributionRepo, identityRepo, 1001);
  assert.equal(target.societyId, s.id);
  assert.equal(target.target, '示例_社团'); // 文件夹命名沿用 toFolderName 非法字符映射（592 约束）
  assert.notEqual(target.target, 'undecided');
});

test('479 反例不猜测归档：无归属/社团未命名/无行 → undecided，不猜测', (t) => {
  const { attributionRepo, identityRepo } = attributionFixture(t);
  assert.equal(resolveArchiveTarget(attributionRepo, identityRepo, 2001).target, 'undecided');
  const s = identityRepo.createSociety({ name: null, sourceUrl: null, evidence: [], status: 'pending_evidence' });
  applyOwnerDecision(attributionRepo, { pid: 2002, setArchiveSociety: s.id });
  assert.equal(resolveArchiveTarget(attributionRepo, identityRepo, 2002).target, 'undecided'); // 标签未知不猜测
});

// §6.2 四条断言（每条：输入→期望→可检出的错实现）
test('479 参与画师视图包含（§6.2 断言 1—4）', (t) => {
  const { attributionRepo, identityRepo } = attributionFixture(t);
  const a = registerArtist(identityRepo);
  const b = registerArtist(identityRepo);
  // 作品 W：A/B 可信参与行 + 可信社团归属（经结论应用写入），主作者未知
  applyOwnerDecision(attributionRepo, {
    pid: 3001,
    addParticipants: [a, b],
    setArchiveSociety: identityRepo.createSociety({ name: '社团', sourceUrl: null, evidence: [], status: 'confirmed' }).id,
  });
  // 断言 1（包含）：两画师视图均包含 W；主作者未知不排除（只按 main_artist_id 过滤→FAIL）
  const viewA = societyWorksForArtist(attributionRepo, a);
  const viewB = societyWorksForArtist(attributionRepo, b);
  assert.deepEqual(viewA, [{ pid: 3001, societyId: attributionRepo.getAttribution(3001).archiveSocietyId }]);
  assert.deepEqual(viewB, viewA);
  // 断言 2（同一身份）：两视图与社团视图引用同一 pid；每视图恰 1 份；不产生第二条作品记录
  assert.equal(viewA.length, 1);
  assert.equal(attributionRepo.listAttributionsByMainArtist(a).filter((r) => r.pid === 3001).length, 0);
  assert.ok(attributionRepo.getAttribution(3001)); // 唯一归属行（无复制记录）
  // 断言 3（不重复落盘）：归档目标唯一＝社团文件夹；条目只携带身份引用（pid＋societyId），不携带第二落盘目标
  const target = resolveArchiveTarget(attributionRepo, identityRepo, 3001);
  assert.equal(typeof target.target, 'string');
  assert.notEqual(target.target, identityRepo.currentName(a)); // 目标不含画师文件夹
  assert.deepEqual(Object.keys(viewA[0]).sort(), ['pid', 'societyId']);
  // 断言 4（反例）：普通多人合作作品 V（无可信社团归属）不进入参与画师视图
  applyOwnerDecision(attributionRepo, { pid: 3002, addParticipants: [a, b] });
  const viewV = societyWorksForArtist(attributionRepo, a).filter((e) => e.pid === 3002);
  assert.deepEqual(viewV, []); // 仍按 473，覆盖过宽即 FAIL
});

test('479/495 归档目标与社团作品视图共用唯一可信社团归属谓词：open 冲突时同输入同输出', (t) => {
  const { attributionRepo, identityRepo, review } = attributionFixture(t);
  const a = registerArtist(identityRepo);
  const s = identityRepo.createSociety({ name: '社团', sourceUrl: null, evidence: [], status: 'confirmed' });
  applyOwnerDecision(attributionRepo, { pid: 3101, addParticipants: [a], setArchiveSociety: s.id });
  // 无冲突：两处正向一致（归档目标成立、画师视图包含）
  assert.equal(resolveArchiveTarget(attributionRepo, identityRepo, 3101).target, '社团');
  assert.deepEqual(societyWorksForArtist(attributionRepo, a), [{ pid: 3101, societyId: s.id }]);
  // 同作品出现 open source_conflict：两处必须一致判定为「不可信」，不得一处给目标、一处排除
  review.receiveItem({
    kind: 'source_conflict',
    subjectKey: '3101',
    evidence: [{ sourceId: 'y:3101', originalTag: '社团', authorUid: 'u-1', historyConclusion: '台账#1' }],
  });
  assert.equal(attributionRepo.hasOpenConflict(3101), true);
  assert.equal(resolveArchiveTarget(attributionRepo, identityRepo, 3101).target, 'undecided');
  assert.deepEqual(societyWorksForArtist(attributionRepo, a), []);
  // 受理边界同一谓词：冲突存在时不判「可信社团归属」而拒绝
  assert.doesNotThrow(() => review.receiveItem({ kind: 'work_owner_pending', subjectKey: '3101' }));
  // 人工裁决关闭冲突 → 两处同时恢复可信
  const conflict = attributionRepo.findItem('source_conflict', '3101');
  review.applyDecision(conflict.id, { verdict: 'confirm' });
  assert.equal(resolveArchiveTarget(attributionRepo, identityRepo, 3101).target, '社团');
  assert.deepEqual(societyWorksForArtist(attributionRepo, a), [{ pid: 3101, societyId: s.id }]);
  // 对照组：无冲突的可信社团归属仍按受理边界拒绝（谓词未被放宽）
  applyOwnerDecision(attributionRepo, { pid: 3102, addParticipants: [a], setArchiveSociety: s.id });
  assert.throws(
    () => review.receiveItem({ kind: 'work_owner_pending', subjectKey: '3102' }),
    (e) => e.status === 400 && e.message === 'trusted_society_attribution',
  );
});

test('486 争议关联不作可信来源判定面：p_link_state 生效值 disputed，原作品与证据保留', (t) => {
  const { attributionRepo, identityRepo } = attributionFixture(t);
  applyOwnerDecision(attributionRepo, { pid: 4001, setYid: 'y:9001' });
  applyOwnerDecision(attributionRepo, { pid: 4001, setPLinkState: 'disputed' });
  const view = effectiveOwnership(attributionRepo, identityRepo, 4001);
  assert.equal(view.pLinkState, 'disputed'); // 判定面：前台不展示为已确认来源（展示归 B05）
  assert.equal(view.yid, 'y:9001'); // 原 Y 作品保留
});

test('542/484 生效归属读时派生：解除绑定无需回写即恢复正确，归属行零回写', (t) => {
  const { attributionRepo, identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  renameArtist(identityRepo, artist, '画师甲');
  // 唯一绑定写路径建立绑定 + 归属结论应用
  writeBinding(identityRepo, { artistId: artist, platform: 'p', accountUid: 'u-1', displayName: '画师甲', origin: 'manual' });
  applyOwnerDecision(attributionRepo, { pid: 5001, setMainArtist: artist, addParticipants: [artist] });
  const rowBefore = JSON.stringify(attributionRepo.getAttribution(5001));
  // 生效视图：确认态＋绑定账号
  const bound = effectiveOwnership(attributionRepo, identityRepo, 5001);
  assert.equal(bound.mainArtist.status, 'confirmed');
  assert.equal(bound.mainArtist.boundAccounts, 1);
  // 解除绑定（identity 面）：归属行零回写，生效视图按现行绑定恢复正确（[选择] S4）
  unbindAccount(identityRepo, artist);
  assert.equal(JSON.stringify(attributionRepo.getAttribution(5001)), rowBefore, '归属行未被回写');
  const after = effectiveOwnership(attributionRepo, identityRepo, 5001);
  assert.equal(after.mainArtist.status, 'pending_identity'); // 身份恢复正确
  assert.equal(after.mainArtist.boundAccounts, 0);
  assert.equal(after.mainArtist.artistId, artist); // 归属事实仍在（审计可回查），生效值读时派生
});

test('473 主作者归入与参与关联／四类反例不指定主作者（applyOwnerDecision 单元面）', (t) => {
  const { attributionRepo, identityRepo } = attributionFixture(t);
  const a = registerArtist(identityRepo);
  const b = registerArtist(identityRepo);
  // 归入：主作者＋参与关联一次写入
  applyOwnerDecision(attributionRepo, { pid: 6001, setMainArtist: a, addParticipants: [a, b] });
  assert.equal(attributionRepo.getAttribution(6001).mainArtistId, a);
  assert.deepEqual(attributionRepo.listParticipants(6001).map((p) => p.artist_id), [a, b]);
  // 反例：无可信主作者时只落参与行，main_artist_id 保持 null（不按名字顺序/上传账号/平台优先级/默认第一个指定）
  applyOwnerDecision(attributionRepo, { pid: 6002, addParticipants: [a, b] });
  assert.equal(attributionRepo.getAttribution(6002)?.mainArtistId ?? null, null);
  assert.deepEqual(attributionRepo.listParticipants(6002).map((p) => p.artist_id), [a, b]);
  // 来源冲突反例：open source_conflict → 结论层闸门（495）在 review.js，归属层无绕过入口
  //（此处断言 ownership 层无任何冲突判定以外的自动指定路径：唯一写入口只按显式参数落库）
  assert.equal(attributionRepo.listAttributionsByMainArtist(a).some((r) => r.pid === 6002), false);
});
