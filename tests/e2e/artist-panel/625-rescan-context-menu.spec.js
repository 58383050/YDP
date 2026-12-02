import { test, expect, openPanel, rowKey, seedArtist, useDesktop } from '../fixtures/m5-env.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

let env;
test.beforeAll(async () => { env = await startWaterfallEnv(); });
test.afterAll(async () => env.close());

test('625 画师行全量重扫经确认提交，取消不写入，行内状态来自真实队列', async ({ page }) => {
  const { artistId, accounts } = await seedArtist(env, {
    name: '全量重扫验收', accounts: [{ platform: 'y', accountUid: 'rescan-625' }],
  });
  const rescans = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/crawl/rescan') {
      rescans.push({ method: request.method(), body: request.postDataJSON() });
    }
  });
  await useDesktop(page);
  await openPanel(page, env);
  const row = page.getByTestId(`artist-row-${rowKey(artistId)}`);
  const target = page.getByTestId(`artist-name-${rowKey(artistId)}`);
  const action = page.getByTestId('artist-rescan-action');
  const dialog = page.getByRole('dialog').filter({ has: page.getByTestId('artist-rescan-confirm') });

  await row.getByTestId(`account-button-${accounts[0].id}`).click({ button: 'right' });
  await expect(page.getByTestId('account-menu')).toBeVisible();
  await expect(action).toBeHidden();

  await target.click({ button: 'right' });
  await expect(action).toBeVisible();
  await action.click();
  await expect(dialog).toContainText('全量重扫验收');
  expect(rescans).toEqual([]);
  await dialog.getByRole('button', { name: '取消' }).click();
  await expect(dialog).toBeHidden();
  expect(rescans).toEqual([]);
  expect(env.crawlRepo.listRescanByStatus(['queued'])).toEqual([]);

  await target.click({ button: 'right' });
  await action.click();
  const submitted = page.waitForResponse((response) => response.url().endsWith('/api/crawl/rescan'));
  await dialog.getByRole('button', { name: '确认重扫' }).click();
  expect(await (await submitted).json()).toMatchObject({ queued: true, merged: false });
  expect(rescans).toEqual([{ method: 'POST', body: { artistId } }]);
  await expect(row.getByTestId('row-status')).toHaveText('全量重扫排队中');
  await expect(page.getByTestId('operation-notice')).toHaveText('全量重扫已提交');
});
