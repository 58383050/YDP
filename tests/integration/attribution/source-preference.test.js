// 552（GM-131）集成用例＋542 归属面端到端（黑盒 HTTP + SQLite）。
// 注：552 的 sourceProjection/resolveMainSource 无独立 HTTP 端点，保留直接调用等价验证；
// 542 归属恢复通过真实服务进程 DELETE /api/accounts/:id + GET /api/attribution/works/:pid/ownership 黑盒验证。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createReviewServices } from '../../../src/server/attribution/review.js';
import { buildRepairPlan } from '../../../src/server/library/repair.js';
import { sourceProjection, resolveMainSource } from '../../../src/server/attribution/ownership.js';
import { startServer } from '../../helpers/server-contract.mjs';
import { call, registerArtist, writeBinding, getAttribution } from './_fixture.js';

function tempDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m4-db-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    try { db.close(); } catch { /* already closed */ }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, dir };
}

test('552 同平台重复相同原图较早来源胜出（持久读回协议）', async (t) => {
  const { db, dir } = tempDb(t);
  const dbPath = path.join(dir, 'test.db');
  const identityRepo = createIdentityRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const review = createReviewServices({ attributionRepo, identityRepo, publish() {}, buildRepairPlan, getLibraryRoot: () => dir });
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
  const second = openDatabase(dbPath);
  let facts;
  try {
    migrate(second);
    facts = sourceProjection(createAttributionRepository(second), createIdentityRepository(second), 91001);
  } finally {
    second.close();
  }
  const early = facts.find((f) => f.sourceWorkId === 'p-early-1');
  assert.equal(facts.length, 2);
  assert.deepEqual(facts.map((f) => f.sourceWorkId).sort(), ['p-early-1', 'p-late-1']);
  const verdict = resolveMainSource(facts);
  assert.equal(verdict.main, 'p-early-1');
  assert.deepEqual(verdict.associated, ['p-late-1']);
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
  const second = openDatabase(dbPath);
  let verdict;
  try {
    migrate(second);
    verdict = resolveMainSource(sourceProjection(createAttributionRepository(second), createIdentityRepository(second), 91002));
  } finally {
    second.close();
  }
  assert.equal(verdict.main, 'p-second');
  assert.deepEqual(verdict.associated, ['y-first']);
});

test('542 归属面端到端：错误绑定解除后归属按现行绑定恢复正确、原始图片文件不动', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-m4-542-' });
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { account } = writeBinding(db, { artistId: artist, platform: 'p', accountUid: 'uid-x', displayName: '画师甲', origin: 'manual' });
  const { body: rec } = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '92001', evidence: [{ type: 'source', sourceId: 'y:92001' }] },
  });
  const dec = await call(srv, `/api/review/items/${rec.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } },
  });
  assert.equal(dec.status, 200);
  assert.equal(getAttribution(db, 92001).mainArtistId, artist);

  const img = path.join(srv.libraryRoot, 'orig.jpg');
  fs.writeFileSync(img, Buffer.from([9, 9, 9]));
  const hashBefore = fs.readFileSync(img);

  const del = await call(srv, `/api/accounts/${account.id}`, { method: 'DELETE' });
  assert.equal(del.status, 200);

  const view = await call(srv, '/api/attribution/works/92001/ownership');
  assert.equal(view.status, 200);
  assert.equal(view.body.mainArtist.status, 'pending_identity');
  assert.equal(view.body.mainArtist.boundAccounts, 0);
  assert.equal(view.body.mainArtist.artistId, artist);
  assert.equal(fs.readFileSync(img).equals(hashBefore), true);
});
