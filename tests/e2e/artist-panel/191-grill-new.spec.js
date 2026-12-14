import { test, expect, startM3Env, seedArtist, openPanel, useDesktop, call } from '../fixtures/m5-env.js';

test('143/191/195 侧栏重挂保留基线，独立身份待办按批去重，处理后名单实时缩减', async ({ page }) => {
  const env = await startM3Env();
  try {
    await useDesktop(page);
    const pending = await seedArtist(env, { name: '原待办', accounts: [{ platform: 'p', accountUid: '88' }] });
    await call(env.baseUrl, '/api/accounts/' + pending.accounts[0].id,
      { method: 'PATCH', body: { status: 'pending_archive' } });
    for (const uid of ['91', '92']) {
      await seedArtist(env, { name: '新增' + uid, accounts: [{ platform: 'p', accountUid: uid }] });
    }
    let runId = 'one';
    await page.route('**/api/notifications', route => route.fulfill({ json: { runId, cards: [] } }));
    await openPanel(page, env);
    await page.getByTestId('exception-entry').click();
    await expect(page.getByTestId('exception-count')).toContainText('1 位');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('artist-panel')).toHaveCount(0);
    const receive = async subjectKey => {
      const response = await call(env.baseUrl, '/api/review/items',
        { method: 'POST', body: { kind: 'account_ownership', subjectKey } });
      expect(response.status).toBe(200);
      return response.body.item.id;
    };
    const first = await receive('p:91');
    await receive('p:92');
    await receive('u-p-92');
    await openPanel(page, env);
    await expect(page.getByTestId('exception-count')).toContainText('3 位');
    await page.getByTestId('notification-handle').dispatchEvent('mouseenter');
    const card = page.locator('[data-code="G199"]');
    await expect(card).toContainText('2 位');
    await card.getByTestId('notification-main').dispatchEvent('click');
    const options = page.getByTestId('notification-new-pick-item');
    await expect(options).toHaveCount(2);
    const decided = await call(env.baseUrl, '/api/review/items/' + first + '/decision',
      { method: 'POST', body: { verdict: 'reject' } });
    expect(decided.status).toBe(200);
    await expect(options).toHaveText(['新增92']);
    await options.first().dispatchEvent('click');
    await expect(page.getByTestId('notification-new-pick')).toHaveCount(0);
    await expect(page.getByTestId('exception-count')).toContainText('2 位');
    runId = 'two';
    await receive('p:92');
    await expect(card).toHaveCount(0);
    await expect(page.getByTestId('exception-count')).toContainText('2 位');
    expect((await call(env.baseUrl, '/api/review/items?status=open')).body.items).toHaveLength(2);
  } finally {
    await page.goto('about:blank');
    await env.close();
  }
});
