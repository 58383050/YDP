// SUP-13：用同一库文件与图库经真实服务进程重启核对重启前后的五类持久数据。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { persistentSnapshot, seedCrawlDownloadAndPrefs } from './_persistent-snapshot.js';

test('SUP-13 重启真实服务进程后五类持久快照完全相同', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-sup13-' });
  const db1 = srv.openDb();
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();

  const artistId = Number(db1.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  assert.equal((await srv.request('POST', `/api/artists/${artistId}/selection`, { selected: true })).status, 200);
  const acctRes = await srv.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'u-1', displayName: '甲',
  });
  assert.equal(acctRes.status, 200);
  const accountId = acctRes.body.account.id;
  const faultId = Number(
    db1.prepare("INSERT INTO account_fault (account_id, kind, state) VALUES (?, 'homepage_404', 'open')").run(accountId).lastInsertRowid,
  );
  db1.prepare(
    "INSERT INTO fault_event (account_fault_id, event_type, at, voided, detail) VALUES (?, '404', ?, 0, ?)",
  ).run(faultId, nowMs, `acct:${accountId}:homepage_404`);
  const issue = `acct:${accountId}:homepage_404`;

  const received = await srv.request('POST', '/api/review/items', {
    kind: 'source_conflict',
    subjectKey: issue,
    evidence: [{ type: 'fault_issue', issue, at: nowIso }],
  });
  assert.equal(received.status, 200);
  assert.equal(
    (await srv.request('POST', `/api/review/items/${received.body.item.id}/decision`, { verdict: 'confirm' })).status,
    200,
  );

  assert.equal(
    (await srv.request('POST', '/api/review/items', {
      kind: 'source_conflict',
      subjectKey: 'another-open-issue',
      evidence: [{ type: 'fault_issue', issue: 'another-open-issue', at: nowIso }],
    })).status,
    200,
  );

  seedCrawlDownloadAndPrefs(db1, srv.libraryRoot, artistId);
  const before = persistentSnapshot(db1, srv.libraryRoot);
  const accountsBefore = db1.prepare('SELECT * FROM account ORDER BY id').all().map((r) => ({ ...r }));
  db1.close();

  // ---- 重启真实服务进程，复用同一数据目录与图库 ----
  await srv.restart();
  const db2 = srv.openDb({ readOnly: true });
  const after = persistentSnapshot(db2, srv.libraryRoot);
  // selection/review/download/prefs 以及 crawl 事件/作品/重扫/参与表必须逐字节一致。
  assert.deepEqual(
    {
      selection: after.selection,
      review: after.review,
      download: after.download,
      prefs: after.prefs,
      events: after.crawl.events,
      works: after.crawl.works,
      rescans: after.crawl.rescans,
      participation: after.crawl.participation,
    },
    {
      selection: before.selection,
      review: before.review,
      download: before.download,
      prefs: before.prefs,
      events: before.crawl.events,
      works: before.crawl.works,
      rescans: before.crawl.rescans,
      participation: before.crawl.participation,
    },
  );
  // 已有的 crawl rounds/tasks/stats 必须原样保留（真实进程重启可能为已勾选画师新增一条后台启动轮）。
  assert.deepEqual(after.crawl.rounds.slice(0, before.crawl.rounds.length), before.crawl.rounds);
  assert.deepEqual(after.crawl.tasks.slice(0, before.crawl.tasks.length), before.crawl.tasks);
  assert.deepEqual(after.crawl.stats.slice(0, before.crawl.stats.length), before.crawl.stats);
  for (const extraRound of after.crawl.rounds.slice(before.crawl.rounds.length)) {
    assert.equal(extraRound.kind, 'incremental');
  }
  for (const extraTask of after.crawl.tasks.slice(before.crawl.tasks.length)) {
    assert.equal(extraTask.artist_id, artistId);
  }
  const accountsAfter = db2.prepare('SELECT * FROM account ORDER BY id').all().map((r) => ({ ...r }));
  assert.deepEqual(accountsAfter, accountsBefore);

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
