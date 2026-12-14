// 552（GM-131）集成用例＋542 归属面端到端（M1 移交接收）。夹具经真实 API #2 受理写入
// 结构化来源事实；「持久读回协议」：另开第二连接、全新 repository/ownership 对象，只从原库
// 文件与现行绑定读回投影再判定——不重放夹具、不再传 uploadedAt/platform、不借原进程内仓储对象
//（node:sqlite 在测试中途中断连接会在退出期崩溃，第二连接等价落实「关闭库重装」的判定隔离语义）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tempDb, call } from './_fixture.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createReviewServices } from '../../../src/server/attribution/review.js';
import { buildRepairPlan } from '../../../src/server/library/repair.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { effectiveOwnership, sourceProjection, resolveMainSource } from '../../../src/server/attribution/ownership.js';

async function seedSourceFact(base, pid, entry) {
  // 经既有 #2 受理写入 §2.1 结构化来源事实（review_item.evidence 唯一持久位置，S7）
  const res = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'source_link', subjectKey: String(pid), evidence: [{ type: 'source', ...entry }] },
  });
  if (res.status !== 200 && res.body.error !== 'invalid_subject') throw new Error(JSON.stringify(res.body));
}

test('552 同平台重复相同原图较早来源胜出（持久读回协议）', async (t) => {
  const { db, dir } = tempDb(t);
  const dbPath = path.join(dir, 'test.db');
  const identityRepo = createIdentityRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const review = createReviewServices({ attributionRepo, identityRepo, publish() {}, buildRepairPlan, getLibraryRoot: () => dir });
  // 先受理（经真实受理路径写入结构化事实）：先插较晚上传者、再插较早者
  review.receiveItem({
    kind: 'source_link',
    subjectKey: '91001',
    evidence: [{ type: 'source', sourceWorkId: 'p-late-1', platform: 'p', uploadedAt: '2026-05-01T00:00:00Z', uploaderPlatform: 'p', uploaderUid: 'uid-late' }],
  });
  review.receiveItem({
    kind: 'source_link',
    subjectKey: '91001',
    evidence: [{ type: 'source', sourceWorkId: 'p-early-1', platform: 'p', uploadedAt: '2026-01-01T00:00:00Z', uploaderPlatform: 'p', uploaderUid: 'uid-early' }],
  });
  // 持久读回协议：另开第二连接＋全新仓储，只从原库文件读回（原进程内仓储对象不参与判定）
  const second = openDatabase(dbPath);
  let facts;
  try {
    migrate(second);
    const identity2 = createIdentityRepository(second);
    const attribution2 = createAttributionRepository(second);
    facts = sourceProjection(attribution2, identity2, 91001);
  } finally {
    second.close(); // 断言前抛错也不泄漏句柄
  }
  const early = facts.find((f) => f.sourceWorkId === 'p-early-1');
  assert.equal(facts.length, 2);
  assert.deepEqual(facts.map((f) => f.sourceWorkId).sort(), ['p-early-1', 'p-late-1']);
  const verdict = resolveMainSource(facts);
  assert.equal(verdict.main, 'p-early-1'); // 主来源＝uploadedAt 较早者（不按写入顺序/本地创建时间）
  assert.deepEqual(verdict.associated, ['p-late-1']); // 较晚来源仍可按 sourceWorkId 查回、关联保留
  // 时间/平台证据可追溯
  assert.equal(early.platform, 'p');
  assert.equal(early.uploadedAt, '2026-01-01T00:00:00Z');
});

test('552 跨平台 P 优先于更早的 Y（持久读回协议；Y 关联与原始时间证据保留）', async (t) => {
  const { db, dir } = tempDb(t);
  const dbPath = path.join(dir, 'test.db');
  const identityRepo = createIdentityRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const review = createReviewServices({ attributionRepo, identityRepo, publish() {}, buildRepairPlan, getLibraryRoot: () => dir });
  review.receiveItem({
    kind: 'source_link',
    subjectKey: '91002',
    evidence: [{ type: 'source', sourceWorkId: 'y-first', platform: 'y', uploadedAt: '2020-01-01T00:00:00Z', uploaderPlatform: 'y', uploaderUid: 'u1' }],
  });
  review.receiveItem({
    kind: 'source_link',
    subjectKey: '91002',
    evidence: [{ type: 'source', sourceWorkId: 'p-second', platform: 'p', uploadedAt: '2026-06-01T00:00:00Z', uploaderPlatform: 'p', uploaderUid: 'u2' }],
  });
  void db; // 原连接保持打开（node:sqlite 中途 close 的退出期崩溃规避；判定只经 second 连接）
  // 持久读回协议：另开第二连接＋全新仓储，只从原库文件读回
  const second = openDatabase(dbPath);
  let verdict;
  try {
    migrate(second);
    const identity2 = createIdentityRepository(second);
    const attribution2 = createAttributionRepository(second);
    verdict = resolveMainSource(sourceProjection(attribution2, identity2, 91002));
  } finally {
    second.close();
  }
  assert.equal(verdict.main, 'p-second'); // P 优先，不因 Y 更早改优先级
  assert.deepEqual(verdict.associated, ['y-first']); // 其余关联保留
});

test('542 归属面端到端：错误绑定解除后归属按现行绑定恢复正确、原始图片文件不动', async (t) => {
  const { db, dir } = tempDb(t);
  const identityRepo = createIdentityRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const review = createReviewServices({ attributionRepo, identityRepo, publish() {}, buildRepairPlan, getLibraryRoot: () => dir });
  const artist = registerArtist(identityRepo);
  writeBinding(identityRepo, { artistId: artist, platform: 'p', accountUid: 'uid-x', displayName: '画师甲', origin: 'manual' });
  // 归属结论：作品归该画师（经结论应用唯一写入口）
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '92001', evidence: [{ type: 'source', sourceId: 'y:92001' }] });
  review.applyDecision(item.id, { verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } });
  assert.equal(attributionRepo.getAttribution(92001).mainArtistId, artist);
  // 原始图片文件不动：临时目录内文件哈希前后一致
  const img = path.join(dir, 'orig.jpg');
  fs.writeFileSync(img, Buffer.from([9, 9, 9]));
  const hashBefore = fs.readFileSync(img);
  // 错误绑定解除（identity 面 542 已落部分）
  const { unbindAccount } = await import('../../../src/server/identity/binding.js');
  unbindAccount(identityRepo, artist);
  // 归属恢复正确：生效视图按现行绑定读时派生（[选择] S4），归属行零回写
  const view = effectiveOwnership(attributionRepo, identityRepo, 92001);
  assert.equal(view.mainArtist.status, 'pending_identity'); // 身份恢复正确
  assert.equal(view.mainArtist.boundAccounts, 0);
  assert.equal(view.mainArtist.artistId, artist); // 归属事实保留（审计可回查）
  assert.equal(fs.readFileSync(img).equals(hashBefore), true); // 不破坏原始图片文件
});
