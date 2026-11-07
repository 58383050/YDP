import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { identityFixture } from './_fixture.js';
import {
  autoAssociate,
  confirmArtist,
  confirmCandidate,
  denyCandidate,
  registerArtist,
  unbindAccount,
  writeBinding,
} from '../../../src/server/identity/binding.js';
import * as binding from '../../../src/server/identity/binding.js';

const STRONG = [{ kind: 'homepage_link', url: 'https://example.test/1' }];
const WEAK = [{ kind: 'name_similarity', score: 0.8 }];

test('537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃', (t) => {
  const { repo } = identityFixture(t);
  const manualArtist = repo.createArtist();
  const autoArtist = repo.createArtist();
  const manual = writeBinding(repo, {
    artistId: manualArtist,
    platform: 'p',
    accountUid: 'p-1',
    displayName: '人工名',
  });
  assert.equal(manual.account.binding_origin, 'manual');

  const auto = autoAssociate(repo, {
    artistId: autoArtist,
    platform: 'p',
    accountUid: 'p-1',
    evidence: STRONG,
  });
  assert.equal(auto.skipped, true);
  assert.equal(repo.countAccounts(autoArtist), 0);

  // R09：537 改为对真实写入路径取值，不再消费不存在的人工优先解析入口。
  const rows = repo.listAccountsByPlatformUid('p', 'p-1');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].binding_origin, 'manual');
  assert.equal(rows[0].artist_id, manualArtist);
  assert.ok(repo.listEvents('auto_skipped_manual').length >= 1);
});

test('538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' });
  const before = JSON.stringify(repo.getAccount(bound.account.id));

  autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-1', evidence: STRONG });
  autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-1', evidence: STRONG });

  assert.equal(JSON.stringify(repo.getAccount(bound.account.id)), before);
  assert.equal(repo.listAccountsByPlatformUid('p', 'p-1').length, 1);
  assert.equal(repo.getAccount(bound.account.id).binding_origin, 'manual');
});

test('539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const strong = autoAssociate(repo, { artistId, platform: 'y', accountUid: 'y-1', evidence: STRONG });
  assert.equal(strong.created, true);
  assert.equal(repo.getAccount(strong.account.id).binding_origin, 'auto');
  assert.equal(repo.listEvents('binding_auto').length, 1);

  const again = autoAssociate(repo, { artistId, platform: 'y', accountUid: 'y-1', evidence: STRONG });
  assert.equal(again.skipped, true);
  assert.equal(repo.countAccounts(artistId), 1);

  const weak = autoAssociate(repo, { artistId, platform: 'd', accountUid: 'd-1', evidence: WEAK });
  assert.equal(weak.queued, true);
  assert.equal(repo.countAccounts(artistId), 1);
  assert.equal(repo.listAccountsByPlatformUid('d', 'd-1').length, 0);
});

test('539 强证据自动落库后可按账号读回当时的证据', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const strong = autoAssociate(repo, { artistId, platform: 'y', accountUid: 'y-2', evidence: STRONG });
  assert.deepEqual(repo.getAccount(strong.account.id).bindingEvidence, STRONG);

  // 无证据写入（人工入口②的常见形态）留空数组，不编造证据。
  const manual = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' });
  assert.deepEqual(repo.getAccount(manual.account.id).bindingEvidence, []);
});

test('540 强弱两路分流互斥，同一账号对不重复处理', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const strong = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-1', evidence: STRONG });
  assert.equal(strong.created, true);
  assert.equal(repo.countAccounts(artistId), 1);

  const weak = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-2', evidence: WEAK });
  const weakAgain = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-2', evidence: WEAK });
  assert.equal(weak.queued, true);
  assert.equal(weakAgain.candidateId, weak.candidateId);
  assert.equal(repo.countAccounts(artistId), 1);

  const strongAgain = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-1', evidence: STRONG });
  assert.equal(strongAgain.skipped, true);
  assert.equal(repo.countAccounts(artistId), 1);
});

test('542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4）', (t) => {
  const { repo } = identityFixture(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m1-files-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const file = path.join(dir, 'image.jpg');
  fs.writeFileSync(file, 'original-bytes');
  const hash = () => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const hashBefore = hash();

  const artistId = registerArtist(repo);
  const first = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  const second = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-2' });

  const removedFirst = unbindAccount(repo, first.account.id);
  assert.equal(removedFirst.remaining, 1);
  assert.equal(repo.getArtist(artistId).status, 'confirmed');

  const removedLast = unbindAccount(repo, second.account.id);
  assert.equal(removedLast.remaining, 0);
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');

  const repeat = unbindAccount(repo, first.account.id);
  assert.equal(repeat.removed, false);
  assert.equal(repo.listEvents('binding_removed').length, 2);
  assert.equal(hash(), hashBefore);
  assert.deepEqual(fs.readdirSync(dir), ['image.jpg']);
});

test('543 已有人工绑定的账号改判给另一画师后，目标画师确认并纳管抓取', (t) => {
  const { repo } = identityFixture(t);
  // 原画师经人工绑定取得账号；目标画师为默认待识别、绑定前无抓取范围。
  const fromArtist = repo.createArtist();
  const toArtist = repo.createArtist();
  writeBinding(repo, { artistId: fromArtist, platform: 'p', accountUid: 'p-move', displayName: '甲' });
  assert.equal(repo.getArtist(toArtist).status, 'pending_identity');
  assert.equal(repo.getFetchScope(toArtist), null);

  const moved = writeBinding(repo, { artistId: toArtist, platform: 'p', accountUid: 'p-move', displayName: '甲' });
  assert.equal(moved.account.artist_id, toArtist);
  assert.equal(moved.account.binding_origin, 'manual');
  assert.equal(repo.countAccounts(fromArtist), 0);
  assert.equal(repo.countAccounts(toArtist), 1);
  assert.equal(repo.getArtist(toArtist).status, 'confirmed');
  assert.notEqual(repo.getFetchScope(toArtist), null);
  // R11c：改判留痕事件名与冲突状态无关。
  assert.equal(repo.listEvents('binding_reassigned').length, 1);
});

test('548 弱证据只入候选不写绑定，人工确认后写绑定并留痕', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const weak = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-9', evidence: WEAK });
  assert.equal(repo.countAccounts(artistId), 0);
  assert.equal(repo.getCandidate(weak.candidateId).status, 'pending');

  const confirmed = confirmCandidate(repo, weak.candidateId);
  assert.equal(confirmed.created, true);
  assert.equal(repo.getAccount(confirmed.account.id).binding_origin, 'manual');
  assert.equal(repo.getCandidate(weak.candidateId).status, 'confirmed');
  assert.equal(repo.listEvents('candidate_confirmed').length, 1);
  assert.equal(repo.getArtist(artistId).status, 'confirmed');
  assert.notEqual(repo.getFetchScope(artistId), null);
});

test('549 否认只清候选不自动建档，独立建档由用户选择触发', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const before = repo.listArtists().length;

  const weak = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-7', evidence: WEAK });
  const denied = denyCandidate(repo, weak.candidateId);
  assert.equal(denied.artistId, null);
  assert.equal(repo.listArtists().length, before);
  assert.equal(repo.getCandidate(weak.candidateId).status, 'denied');
  assert.equal(repo.listAccountsByPlatformUid('p', 'p-7').length, 0);

  const weakTwo = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-8', evidence: WEAK });
  const independent = denyCandidate(repo, weakTwo.candidateId, { createIndependentArtist: true });
  assert.equal(repo.listArtists().length, before + 1);
  assert.equal(repo.countAccounts(independent.artistId), 1);
});

test('554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5）', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  // 来源恢复不改变识别状态：识别流程由 M5 的 identify.js 承担，本批只有「确认前不放开抓取」的写路径约束。
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  assert.equal(repo.getFetchScope(artistId), null);

  const confirmed = confirmArtist(repo, artistId);
  assert.equal(confirmed.status, 'confirmed');
  assert.notEqual(repo.getFetchScope(artistId), null);
});

// R07：自动绑定后置只由 afterBind 一处决定，不再有第五份重复组合。
test('自动绑定到已确认画师仍纳入抓取范围', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist({ status: 'confirmed' });
  assert.equal(repo.getFetchScope(artistId), null);
  autoAssociate(repo, { artistId, platform: 'y', accountUid: 'y-auto', evidence: STRONG });
  assert.equal(repo.getArtist(artistId).status, 'confirmed');
  assert.notEqual(repo.getFetchScope(artistId), null);
});

test('自动绑定到待识别画师不置确认也不纳入抓取范围', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  autoAssociate(repo, { artistId, platform: 'y', accountUid: 'y-auto', evidence: STRONG });
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  assert.equal(repo.getFetchScope(artistId), null);
});

// R10：证据强弱策略模块私有、冻结，不导出；未知证据仍判弱、只入候选。
test('证据强弱策略不导出且未知证据判弱', (t) => {
  assert.equal('STRONG_EVIDENCE_KINDS' in binding, false);
  assert.equal('classifyEvidence' in binding, false);
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const result = autoAssociate(repo, {
    artistId,
    platform: 'p',
    accountUid: 'probe-1',
    evidence: [{ kind: 'probe_new' }],
  });
  assert.equal(result.strength, 'weak');
  assert.equal(result.queued, true);
  assert.equal(repo.countAccounts(artistId), 0);
});
