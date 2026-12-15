import { test, expect } from '@playwright/test';
import { startMainServer } from '../fixtures/main-server.js';

test('212 add, persist, and right-click delete a site port', async ({ page }, info) => {
  const server = await startMainServer(info.outputPath('site-ports'));
  try {
    await page.goto(`${server.baseUrl}/#/dashboard`);
    const group = page.locator('[data-site=TWITTER]');
    await expect(group.locator('[data-port="7897"]')).toBeVisible();
    const main = await group.locator('[data-port="7897"]').boundingBox();
    const plus = await group.getByRole('button', { name: '添加端口' }).boundingBox();
    expect(Math.abs(main.width - plus.width)).toBeLessThan(1);
    expect(plus.height).toBeLessThan(main.height / 2);
    await group.getByTestId('port-card-head-7897').click();
    await expect(page.locator('[data-site=BLUESKY]').getByTestId('port-card-head-7897')).toHaveAttribute('aria-expanded', 'false');
    await group.getByRole('button', { name: '添加端口' }).click();
    await group.getByRole('spinbutton').fill('18542');
    await group.getByRole('spinbutton').press('Enter');
    const card = group.locator('[data-port="18542"]');
    await expect(card).toBeVisible();
    await page.reload();
    await expect(card).toBeVisible();
    await card.click({ button: 'right' });
    await expect(card).toHaveCount(0);
    await page.reload();
    await expect(group.locator('[data-port="7897"]')).toBeVisible();
    await expect(card).toHaveCount(0);
    await group.locator('[data-port="7897"]').click({ button: 'right' });
    await expect(group.getByTestId('port-card')).toHaveCount(0);
    await expect(group.getByRole('button', { name: '添加端口' })).toBeVisible();
    await expect(page.locator('[data-site=BLUESKY] [data-port="7897"]')).toBeVisible();
  } finally {
    await server.close();
  }
});
