import { test, expect } from '../fixtures/proof.js';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

function seedReadyCandidate(db, { artistId, platform, accountUid, displayName, evidence }) {
  const candidateId = Number(
    db.prepare(
      `INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
    ).run(artistId, platform, accountUid, displayName, JSON.stringify(evidence)).lastInsertRowid,
  );
  db.prepare(
    `INSERT INTO identity_event (kind, subject, detail) VALUES ('binding_review_ready', ?, ?)`,
  ).run(`binding_candidate:${candidateId}`, String(artistId));
  return { candidateId };
}

test('654 真实身份事件同步其他画师，独占查看只加载一次目标瀑布流', async ({ page }) => {
  const env = await startWaterfallEnv({ identityEvents: true });
  try {
    const { artistId } = await seedWaterfall(env, { count: 45 });
    const other = env.seed.artist();
    const repo = env.identityRepo;
    repo.setCurrentName(artistId, 'A00', 'manual');
    repo.setCurrentName(other, 'B01', 'manual');
    repo.setSelection(artistId, false);
    const connected = page.waitForResponse(r => new URL(r.url()).pathname === '/api/artist-panel/stream');
    await page.goto(env.baseUrl);
    await connected;
    await page.getByTestId('panel-toggle').click();
    const sibling = page.getByTestId('artist-name-a' + other);
    await expect(sibling).toHaveText('B01');
    await expect(page.getByTestId('artist-select-a' + other)).toBeChecked();
    // 在用户写入前改变另一行，只能由 SSE 触发的面板重读取得新值。
    repo.setCurrentName(other, 'B02', 'manual');
    const loads = [];
    const writes = [];
    page.on('request', req => {
      const url = new URL(req.url());
      if (url.pathname.endsWith('/selection')) writes.push(url.pathname);
      if (['/api/waterfall', '/api/waterfall/refresh'].includes(url.pathname)) {
        loads.push([url.pathname, url.searchParams.get('artistId')]);
      }
    });
    await page.getByTestId('artist-name-a' + artistId).click();
    await expect(sibling).toHaveText('B02');
    await expect(page.getByTestId('artist-select-a' + other)).not.toBeChecked();
    await expect(page.getByTestId('artist-select-a' + artistId)).toBeChecked();
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    expect(writes).toEqual(['/api/artists/' + artistId + '/selection']);
    expect(loads).toEqual([['/api/waterfall', String(artistId)]]);
    expect(repo.listSelection()).toEqual([artistId]);
  } finally {
    await env.close();
  }
});

test('1046 A04 点击只读，确认失败不泄漏内部码，原候选可重试一次', async ({ page }) => {
  const env = await startWaterfallEnv({ identityEvents: true });
  try {
    const { artistId } = await seedWaterfall(env, { count: 1 });
    const repo = env.identityRepo;
    repo.setCurrentName(artistId, '目标甲', 'manual');
    const { candidateId } = seedReadyCandidate(env.db, {
      artistId, platform: 'P', accountUid: '9012', displayName: '甲',
      evidence: [{ kind: 'catalog_tag', tag: '甲' }],
    });
    const endpoint = '/api/binding-candidates/' + candidateId + '/confirm';
    const decisions = [];
    page.on('request', req => {
      const path = new URL(req.url()).pathname;
      if (path.startsWith('/api/binding-candidates/') || path.endsWith('/selection')) decisions.push(path);
    });
    await page.goto(env.baseUrl);
    await page.getByTestId('notification-handle').press('Enter');
    await page.locator('[data-code="A04"]').getByTestId('notification-main').click();
    const accept = page.getByTestId('binding-candidate-accept');
    await expect(accept).toBeEnabled();
    await expect(page.getByTestId('binding-candidate-target').locator('a')).toHaveAttribute('href', '#/artist/' + artistId);
    await expect(page.getByTestId('notification-dialog')).toContainText('站点标签匹配');
    expect(decisions).toEqual([]);
    expect(repo.listAccounts(artistId)).toEqual([]);
    await page.route('**' + endpoint, route => route.fulfill({
      status: 500, json: { error: 'database_locked' },
    }), { times: 1 });
    await accept.click();
    const error = page.getByTestId('notification-dialog-error');
    await expect(error).toBeVisible();
    expect.soft(await error.innerText()).not.toContain('database_locked');
    await expect(error).toHaveText(/[\u4e00-\u9fff]/);
    await expect(accept).toBeEnabled();
    expect(decisions).toEqual([endpoint]);
    expect(repo.getCandidate(candidateId).status).toBe('pending');
    expect(repo.listAccounts(artistId)).toEqual([]);
    await accept.click();
    await expect(page.getByTestId('notification-dialog')).toHaveCount(0);
    expect(decisions).toEqual([endpoint, endpoint]);
    expect(repo.getCandidate(candidateId).status).toBe('confirmed');
    expect(repo.listAccounts(artistId)).toMatchObject([{ account_uid: '9012', binding_origin: 'manual' }]);
  } finally {
    await env.close();
  }
});
