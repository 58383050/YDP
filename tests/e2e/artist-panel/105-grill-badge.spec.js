import { test, expect, startM3Env, seedArtist } from '../fixtures/m5-env.js';

function roundPayload(row) {
  if (!row) return null;
  return {
    roundId: row.id,
    artistId: row.artist_id,
    status: row.status,
    completedAt: row.completed_at,
    completedSeq: row.completed_seq,
    reordered: row.reordered === 1,
    residual: row.status === 'running',
    clusters: [],
  };
}

function readLatestRound(db, artistId) {
  const row = db.prepare(
    `SELECT id, artist_id, status, completed_at, completed_seq, reordered
       FROM similarity_round WHERE artist_id = ? ORDER BY id DESC LIMIT 1`,
  ).get(artistId);
  if (!row) return null;
  const latest = roundPayload(row);
  const earlierActive = db.prepare(
    `SELECT id, artist_id, status, completed_at, completed_seq, reordered
       FROM similarity_round WHERE artist_id = ? AND status = 'running' AND id != ?
      ORDER BY id ASC`,
  ).all(artistId, latest.roundId).map(roundPayload);
  return { ...latest, earlierActive };
}

function readCompletedRoundsAfter(db, artistId) {
  return {
    rounds: db.prepare(
      `SELECT id, artist_id, status, completed_at, completed_seq, reordered
         FROM similarity_round WHERE artist_id = ? AND status = 'completed'
        ORDER BY completed_seq ASC, id ASC`,
    ).all(artistId).map(roundPayload),
  };
}

test('105 D004 冷启动提醒框按当前画师全部活动轮显示红色，完成后重读为绿色', async ({ page }) => {
  const env = await startM3Env();
  try {
    const { artistId } = await seedArtist(env, { name: 'scope' });
    env.identityRepo.setSelection(artistId, true);
    const now = Date.now();
    const startRound = (relatedRoundId) => Number(
      env.db.prepare(
        `INSERT INTO similarity_round (artist_id, status, related_round_id, created_at)
         VALUES (?, 'running', ?, ?)`,
      ).run(artistId, relatedRoundId, now).lastInsertRowid,
    );
    const markCompleted = (roundId, seq) => {
      env.db.prepare(
        `UPDATE similarity_round SET status = 'completed', completed_at = ?, completed_seq = ?, reordered = 0
          WHERE id = ?`,
      ).run(now, seq, roundId);
    };
    const earlier = startRound(1);
    markCompleted(startRound(2), 1);
    await page.route('**/api/notifications', route => route.fulfill({ json: { runId: 'current', cards: [] } }));
    await page.route('**/api/waterfall/similarity/round?*', route =>
      route.fulfill({ json: readLatestRound(env.db, artistId) }));
    await page.route('**/api/waterfall/similarity/rounds?*', route =>
      route.fulfill({ json: readCompletedRoundsAfter(env.db, artistId) }));
    const badge = page.getByTestId('notification-similarity-count');
    async function check(count, color) {
      await page.goto(env.baseUrl);
      await page.getByTestId('notification-handle').evaluate(button => button.click());
      await expect(badge).toBeVisible();
      await expect(badge).toHaveText(count);
      await expect(badge).toHaveCSS('background-color', color);
    }
    await check('1', 'rgb(255, 170, 174)');
    markCompleted(earlier, 2);
    await check('0', 'rgb(196, 255, 199)');
  } finally {
    await page.goto('about:blank');
    await env.close();
  }
});
