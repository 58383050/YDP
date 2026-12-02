// SUP-13：用同一库文件与图库核对重启前后的五类持久数据。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';
import { recordTrusted404 } from '../../../src/server/account-health/faults.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createReviewServices } from '../../../src/server/attribution/review.js';
import { persistentSnapshot, seedCrawlDownloadAndPrefs } from './_persistent-snapshot.js';

test('SUP-13 重开同一数据库与图库后五类持久快照完全相同', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-sup13-'));
  const dbPath = path.join(dir, 'test.db');
  const root = path.join(dir, 'library');
  let db = openDatabase(dbPath);
  t.after(() => {
    db?.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  // ---- 第一次运行：种子一律经真实域路径建立 ----
  const db1 = db;
  migrate(db1);
  const identityRepo1 = createIdentityRepository(db1);
  const attributionRepo1 = createAttributionRepository(db1);
  const health1 = createAccountHealthRepository(db1);
  const review1 = createReviewServices({
    attributionRepo: attributionRepo1,
    identityRepo: identityRepo1,
    publish: () => {},
    buildRepairPlan: () => ({}),
    getLibraryRoot: () => dir,
  });

  const artistId = registerArtist(identityRepo1);
  identityRepo1.setSelection(artistId, true);
  const { account } = writeBinding(identityRepo1, {
    artistId, platform: 'p', accountUid: 'u-1', displayName: '甲', origin: 'manual',
  });
  const prev = health1.getFaultState();
  const recorded = recordTrusted404(prev, { accountId: account.id, kind: 'homepage_404', at: new Date().toISOString(), trusted: true });
  health1.putFaultState(prev, recorded.state);
  const issue = `acct:${account.id}:homepage_404`;
  const received = review1.receiveItem({
    kind: 'source_conflict',
    subjectKey: issue,
    evidence: [{ type: 'fault_issue', issue, at: new Date().toISOString() }],
  });
  review1.applyDecision(received.item.id, { verdict: 'confirm' });

  review1.receiveItem({
    kind: 'source_conflict',
    subjectKey: 'another-open-issue',
    evidence: [{ type: 'fault_issue', issue: 'another-open-issue', at: new Date().toISOString() }],
  });
  seedCrawlDownloadAndPrefs(db1, root, artistId);
  const before = persistentSnapshot(db1, root);
  const accounts = identityRepo1.listAllAccounts();
  db1.close();
  db = null;

  // ---- 重启：重开同一库文件（migrate 幂等）----
  db = openDatabase(dbPath);
  migrate(db);
  assert.deepEqual(persistentSnapshot(db, root), before);
  assert.deepEqual(createIdentityRepository(db).listAllAccounts(), accounts);

  // 草稿不入库：库内无任何草稿/会话/关键词持久表（结构前提，UI 行为由 e2e seq 185/189 承载）
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((r) => r.name);
  assert.deepEqual(
    tables.filter((n) => /draft|session|keyword|search_state/i.test(n)),
    [],
    '不得存在草稿/会话持久表',
  );
});
