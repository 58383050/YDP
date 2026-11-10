// SUP-13（D003 第 4 句）集成用例：重启（关闭后重开同一库文件）后五类持久数据快照不变——
// 本批只验已建成两类：画师勾选集（artist_selection）与人工待办与审核历史
// （review_item/review_decision）；其余三类按方案 §9.4 跨批登记（1092→B04、738→B06、
// 282/128→B04/B05），本文件不代验。
// 「搜索框为空、无草稿、不自动应用上次关键词」的 UI 行为由 e2e seq 185/189 承载；本文件在
// 集成层断言其结构前提：库内不存在任何草稿/会话/关键词持久表（草稿是会话级 shell/store.js 状态，
// 重启即消失的机制＝它从未入库）。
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

// 与 SUP-11 同一份快照口径（五类清单只在 SUP-11 定义一次，SUP-13 直接引用）。
function selectionSnapshot(repo) {
  return repo.listSelection().join(',');
}
function reviewSnapshot(attributionRepo) {
  return attributionRepo.listItems().map((item) => ({
    id: item.id,
    kind: item.kind,
    subjectKey: item.subjectKey,
    status: item.status,
    note: item.note,
    evidence: JSON.stringify(item.evidence),
    decisions: attributionRepo.listDecisions(item.id).map((d) => ({
      id: d.id, verdict: d.verdict, payload: JSON.stringify(d.payload), status: d.status,
    })),
  }));
}
function accountSnapshot(repo) {
  return repo
    .listAllAccounts()
    .map((a) => `${a.id}:${a.artist_id}:${a.platform}:${a.account_uid}:${a.binding_origin}:${a.status}`)
    .sort();
}

test('SUP-13 重启（关库重开同一文件）后勾选集与人工待办/审核历史快照不变；草稿不入库', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-sup13-'));
  const dbPath = path.join(dir, 'test.db');
  let db2 = null;
  t.after(() => {
    // 先关库再删目录（Windows 上打开句柄会令 rmSync EPERM）
    try { if (db2) db2.close(); } catch { /* already closed */ }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  // ---- 第一次运行：种子一律经真实域路径建立 ----
  const db1 = openDatabase(dbPath);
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

  const before = {
    selection: selectionSnapshot(identityRepo1),
    review: reviewSnapshot(attributionRepo1),
    accounts: accountSnapshot(identityRepo1),
  };
  db1.close();

  // ---- 重启：重开同一库文件（migrate 幂等）----
  db2 = openDatabase(dbPath);
  migrate(db2);
  const identityRepo2 = createIdentityRepository(db2);
  const attributionRepo2 = createAttributionRepository(db2);

  assert.equal(selectionSnapshot(identityRepo2), before.selection, '画师勾选集重启后不变');
  assert.deepEqual(reviewSnapshot(attributionRepo2), before.review, '人工待办与审核历史重启后不变');
  assert.deepEqual(accountSnapshot(identityRepo2), before.accounts, '账号绑定行重启后不变');

  // 草稿不入库：库内无任何草稿/会话/关键词持久表（结构前提，UI 行为由 e2e seq 185/189 承载）
  const tables = db2
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((r) => r.name);
  assert.deepEqual(
    tables.filter((n) => /draft|session|keyword|search_state/i.test(n)),
    [],
    '不得存在草稿/会话持久表',
  );
});
