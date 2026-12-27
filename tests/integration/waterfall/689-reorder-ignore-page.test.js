// B05 M5 整改 r14-b04（GM-319/320，二审 r7 阻断 2）：重排事实＝整条画师瀑布流的轮级事实，
// 与任何浏览文档当前载入的页片无关。本用例用真进程真 SQLite 真 HTTP 复现 R7-02：
// 全序不变（41 卡，轮内无簇）→ 页面只载第 2 页、完成时回第 1 页（页片从 [41] 变成 [1…40]），
// 通知仍必须是 reordered=false，因为本轮全序没有变。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { startServer } from '../../helpers/server-contract.mjs';

test('689 页片回顶不算重排：真 HTTP 翻到第 2 页再回第 1 页，通知仍取本轮事实 false', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Reorder689', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('wf-689', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );

  // 41 张＝两页（PAGE_SIZE=40）：第 2 页只有 1 张，页片与第 1 页无交集。
  const workIds = [];
  for (let i = 1; i <= 41; i += 1) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', ?, 'available', NULL, ?)",
    ).run(workId, String(i), i * 10);
    db.prepare(
      "INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '800x600', NULL, ?)",
    ).run(workId, String(i), baseTs);
    db.prepare(
      "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)",
    ).run(roundId, workId, artistId, baseTs);
    workIds.push(workId);
  }

  // 轮级事实落库：本轮无簇、全序未变（reordered=0, completed_seq=1）。
  const simRoundId = Number(
    db.prepare(
      "INSERT INTO similarity_round (artist_id, status, related_round_id, created_at, completed_at, completed_seq, reordered) VALUES (?, 'completed', NULL, ?, ?, 1, 0)",
    ).run(artistId, baseTs, baseTs).lastInsertRowid,
  );
  db.close();

  const getJson = async (urlPath) => {
    const res = await srv.request('GET', urlPath);
    assert.equal(res.status, 200, `${urlPath} 必须 200`);
    return res.body;
  };

  const completed = await getJson(`/api/waterfall/similarity/round?artistId=${artistId}`);
  assert.equal(completed.roundId, simRoundId);
  assert.equal(completed.status, 'completed');
  assert.equal(completed.reordered, false, '无簇的一轮不改全序：轮级事实必须为 false');
  assert.equal(completed.clusters.length, 0);

  // 页面侧：第 1 页 → 第 2 页；完成回第 1 页。页片内容确实换了一套。
  const firstPage = await getJson('/api/waterfall');
  assert.equal(firstPage.page, 1);
  assert.equal(firstPage.items.length, 40);
  const secondPage = await getJson(
    `/api/waterfall/page?viewId=${encodeURIComponent(firstPage.viewId)}&version=${firstPage.version}&page=2`,
  );
  assert.equal(secondPage.page, 2);
  assert.deepEqual(secondPage.items.map((item) => item.workId), [workIds[40]]);
  const refreshedRes = await srv.request('POST', '/api/waterfall/refresh', { viewId: firstPage.viewId });
  assert.equal(refreshedRes.status, 200);
  const refreshed = refreshedRes.body;
  assert.equal(refreshed.page, 1);
  assert.equal(refreshed.items.length, 40);
  assert.notDeepEqual(
    refreshed.items.map((item) => item.workId),
    secondPage.items.map((item) => item.workId),
    '页片确实从第 2 页换成第 1 页（R7-02 的原始触发条件）',
  );

  // 会话消费真实完成事实：reordered 只取本轮事实，页片怎么换都不参与。
  const notified = [];
  const session = createSimilaritySession({
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [artistId],
    notify: (detail) => notified.push(detail),
    fetchRound: async (id, rId) => getJson(`/api/waterfall/similarity/round?artistId=${id}&roundId=${rId}`),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: completed.completedSeq }),
  });
  session.subscribeApplied(() => true);
  await session.handleWaterfallEvent({ kind: 'similarity-started', artistId, roundId: completed.roundId });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId: completed.roundId });

  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, false, '页片从第 2 页回第 1 页不是重排：必须取本轮事实 false');
  assert.equal(notified[0].roundId, completed.roundId);
});
