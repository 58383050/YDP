import { test, expect } from '@playwright/test';
import { startMainServer } from '../fixtures/main-server.js';

test('212 add, persist, and right-click delete a site port', async ({ page }, info) => {
  const server = await startMainServer(info.outputPath('site-ports'));
  try {
    await page.goto(`${server.baseUrl}/#/dashboard`);
    await page.getByTestId('dashboard-tab-TWITTER').click();
    const group = page.locator('[data-site=TWITTER]');
    await expect(group.locator('[data-port="7897"]')).toBeVisible();
    const main = await group.locator('[data-port="7897"]').boundingBox();
    const plus = await group.getByRole('button', { name: '添加端口' }).boundingBox();
    expect(Math.abs(main.width - plus.width)).toBeLessThan(1);
    expect(plus.height).toBeLessThan(main.height / 2);
    await group.getByTestId('port-card-head-7897').click();
    await page.getByTestId('dashboard-tab-BLUESKY').click();
    await expect(page.locator('[data-site=BLUESKY]').getByTestId('port-card-head-7897')).toHaveAttribute('aria-expanded', 'false');
    await page.getByTestId('dashboard-tab-TWITTER').click();
    await group.getByRole('button', { name: '添加端口' }).click();
    await group.getByRole('spinbutton').fill('18542');
    await group.getByRole('spinbutton').press('Enter');
    const card = group.locator('[data-port="18542"]');
    await expect(card).toBeVisible();
    await page.reload();
    await page.getByTestId('dashboard-tab-TWITTER').click();
    await expect(card).toBeVisible();
    await card.click({ button: 'right' });
    const remove = page.getByRole('menuitem', { name: '删除' });
    await expect(remove).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(remove).toHaveCount(0);
    await expect(card).toBeVisible();
    await card.click({ button: 'right' });
    await expect(remove).toBeVisible();
    await group.getByTestId('port-card-head-7897').click();
    await expect(remove).toHaveCount(0);
    await expect(card).toBeVisible();
    await card.click({ button: 'right' });
    await remove.click();
    await expect(card).toHaveCount(0);
    await page.reload();
    await page.getByTestId('dashboard-tab-TWITTER').click();
    await expect(group.locator('[data-port="7897"]')).toBeVisible();
    await expect(card).toHaveCount(0);
    await group.locator('[data-port="7897"]').click({ button: 'right' });
    await remove.click();
    await expect(group.getByTestId('port-card')).toHaveCount(0);
    await expect(group.getByRole('button', { name: '添加端口' })).toBeVisible();
    await page.getByTestId('dashboard-tab-BLUESKY').click();
    await expect(page.locator('[data-site=BLUESKY] [data-port="7897"]')).toBeVisible();
    for (const site of ['BILIBILI', 'WEIBO', 'LOFTER']) {
      await page.getByTestId(`dashboard-tab-${site}`).click();
      await expect(page.locator(`[data-site=${site}] [data-testid=port-card-title]`)).toContainText('直连');
    }
    await page.getByTestId('dashboard-tab-BILIBILI').click();
    const domestic = page.locator('[data-site=BILIBILI]');
    await domestic.getByTestId('port-card').click({ button: 'right' });
    await remove.click();
    await expect(domestic.getByTestId('port-card')).toHaveCount(0);
    await domestic.getByRole('button', { name: '添加端口' }).click();
    await domestic.getByRole('button', { name: '恢复直连' }).click();
    await expect(domestic.getByTestId('port-card-title')).toContainText('直连');
  } finally {
    await server.close();
  }
});
