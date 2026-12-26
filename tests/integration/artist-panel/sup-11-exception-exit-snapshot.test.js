// SUP-11：真实结项写入与随后触发自动退出的读取分开取五类持久快照。
// 归零自动退出的 UI 行为由 e2e seq 192/196 承载；本文件在集成层断言：
// 触发归零的领域事实（最后一条 open 待办经真实决策端点结项，SSE review-changed 已发布）
// 之外，五类持久数据逐字段零变更，后续读取面轮询不产生写入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';
import { persistentSnapshot, seedCrawlDownloadAndPrefs } from './_persistent-snapshot.js';

test('SUP-11 归零自动退出触发前后五类持久快照零变更（仅排除主动结项）', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const sse = await srv.openSse('/api/artist-panel/stream');
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();

  // 种子：画师（初始勾选）+ 账号 + 可信 404 主待办（共享故障 ID）
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const sel = await srv.request('POST', `/api/artists/${artistId}/selection`, { selected: true });
  assert.equal(sel.status, 200);
  const acctRes = await srv.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'u-1', displayName: '甲',
  });
  assert.equal(acctRes.status, 200);
  const accountId = acctRes.body.account.id;
  const faultId = Number(
    db.prepare("INSERT INTO account_fault (account_id, kind, state) VALUES (?, 'homepage_404', 'open')").run(accountId).lastInsertRowid,
  );
  db.prepare(
    "INSERT INTO fault_event (account_fault_id, event_type, at, voided, detail) VALUES (?, '404', ?, 0, ?)",
  ).run(faultId, nowMs, `acct:${accountId}:homepage_404`);
  const issue = `acct:${accountId}:homepage_404`;

  // 异常集合成员资格前提：该画师账号 open 故障 issue 命中一条 open 待办
  const item = await srv.request('POST', '/api/review/items', {
    kind: 'source_conflict',
    subjectKey: issue,
    evidence: [{ type: 'fault_issue', issue, at: nowIso }],
  });
  assert.equal(item.status, 200);
  assert.equal(item.body.created, true);

  const panelBefore = await srv.request('GET', '/api/artist-panel');
  assert.equal(panelBefore.status, 200);
  const row = panelBefore.body.artists.find((r) => r.artistId === artistId);
  assert.ok(row.accounts.some((a) => a.health.faults.some((f) => f.issue === issue)), 'open 故障应在读取面可见');
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM review_item WHERE status = 'open' AND subject_key = ?").get(issue).n,
    1,
  );

  seedCrawlDownloadAndPrefs(db, srv.libraryRoot, artistId);
  const before = persistentSnapshot(db, srv.libraryRoot);
  const sseCountBeforeDecision = sse.events.length;

  // 触发 G200 归零：最后一条有效待办经真实决策端点成功处理并持久保存
  const itemId = item.body.item.id;
  const decision = await srv.request('POST', `/api/review/items/${itemId}/decision`, { verdict: 'confirm' });
  assert.equal(decision.status, 200);
  assert.equal(decision.body.item.status, 'resolved');

  // 归零成立：open 待办中不再有该 issue
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM review_item WHERE status = 'open' AND subject_key = ?").get(issue).n,
    0,
  );

  const afterDecision = persistentSnapshot(db, srv.libraryRoot);
  const { review, ...otherData } = afterDecision;
  assert.deepEqual({ ...otherData, review: before.review }, before);
  const savedDecision = db.prepare('SELECT verdict, status, item_id, supersedes FROM review_decision WHERE item_id = ?').get(itemId);
  assert.deepEqual(
    { verdict: savedDecision.verdict, status: savedDecision.status, reviewedId: savedDecision.item_id, supersedes: savedDecision.supersedes },
    { verdict: 'confirm', status: 'applied', reviewedId: itemId, supersedes: null },
  );
  assert.equal(review.decisions.length, before.review.decisions.length + 1);
  assert.deepEqual(review.decisions.slice(0, -1), before.review.decisions);
  assert.deepEqual(
    review.items,
    before.review.items.map((entry) => (entry.id === itemId ? { ...entry, status: 'resolved' } : entry)),
  );

  // 自动退出触发链的领域侧事实：真实决策端点成功后，review-changed（source=manual）事件经 SSE 发布
  const reviewEv = await sse.waitEvent(
    (e) => e.event === 'review-changed' && e.data?.kind === 'review' && e.data?.source === 'manual',
    5000,
  );
  assert.ok(reviewEv, '结项后应发布 review 域触发事件');

  // 读取面轮询（自动退出的数据来源）零写入：连续 GET 不产生新 review/panel 事件、快照稳定
  const eventsAfterDecision = sse.events.length;
  assert.equal((await srv.request('GET', '/api/review/items?status=open')).status, 200);
  assert.equal((await srv.request('GET', '/api/artist-panel')).status, 200);
  assert.equal((await srv.request('GET', '/api/artist-panel?q=甲')).status, 200);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(
    sse.events.slice(eventsAfterDecision).filter((e) => e.event === 'review-changed' || e.event === 'panel-changed').length,
    0,
    '读取面不得产生任何领域写入事件',
  );
  assert.ok(eventsAfterDecision > sseCountBeforeDecision);
  assert.deepEqual(persistentSnapshot(db, srv.libraryRoot), afterDecision);
});
