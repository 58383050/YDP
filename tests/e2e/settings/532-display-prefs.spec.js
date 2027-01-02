import { test, expect } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

test('532 首次偏好读取失败仍显示两种卡片形式，重试恢复选择', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env);
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-masonry').locator('[data-work-id]').first()).toBeVisible();
    await page.route('**/api/ui-prefs/waterfall_masonry_layout', route => route.fulfill({ status: 500 }), { times: 1 });
    await page.getByTestId('topbar-settings').click();
    const drawer = page.getByTestId('settings-drawer');
    const layout = drawer.getByTestId('waterfall_masonry_layout');
    const retry = drawer.getByRole('button', { name: '重新读取显示偏好' });
    await expect(retry).toBeVisible();
    await expect(layout).toContainText('等宽不等高 / 等高不等宽');
    await retry.click();
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route('**/api/ui-prefs/waterfall_masonry_layout', async route => {
      if (route.request().method() === 'PUT') await held;
      await route.continue();
    });
    await expect(retry).toHaveCount(0);
    await layout.getByRole('button').click();
    await page.getByRole('option', { name: '等高不等宽', exact: true }).click();
    try {
      await expect(page.getByTestId('waterfall-masonry')).toHaveClass(/justified-container/);
    } finally {
      release();
    }
    await expect(drawer.locator('.settings__width-slider .v-slider__track-container')).toBeVisible();
    const width = drawer.getByRole('slider', { name: '横向排版基准宽度' });
    await width.press('ArrowRight');
    await expect(width).toHaveAttribute('aria-valuenow', '341');
    await expect(drawer.getByText('基准宽度 341 px')).toBeVisible();
  } finally {
    await page.close();
    await env.close();
  }
});

test('532 修改显示偏好时同一图库即时重排、显示尺寸并按数量预取', async ({ page }) => {
  const env = await startWaterfallEnv();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
  });
  try {
    const { artistId, roundId, workIds } = await seedWaterfall(env);
    const danbooruWork = env.seed.work({
      source: 'D', sourcePid: '901', postedAt: 1700000900000, resolution: '950x800',
    });
    env.seed.release({ roundId, artistId, source: 'D', workId: danbooruWork });
    await page.goto(env.baseUrl);
    const waterfall = page.getByTestId('waterfall-page');
    const grid = page.getByTestId('waterfall-masonry');
    const cards = grid.locator('[data-work-id]');
    await expect(waterfall).toHaveAttribute('data-wf-count', String(workIds.length + 1));
    await expect(cards.first()).toBeVisible();
    const order = await cards.evaluateAll((nodes) => nodes.map((node) => node.dataset.workId));
    const view = await waterfall.getAttribute('data-wf-view');
    const toggle = page.getByTestId('topbar-settings');
    const drawer = page.getByTestId('settings-drawer');
    await toggle.click();
    await expect(drawer.getByTestId('waterfall_justified_base_width')).toHaveCount(0);
    await expect(drawer.getByTestId('waterfall_preload_num')).toHaveCount(0);
    const layout = drawer.getByTestId('waterfall_masonry_layout');
    await expect(layout.locator('.v-select')).toBeVisible();
    await expect(layout).toContainText('等宽不等高 / 等高不等宽');
    await page.screenshot({ path: 'artifacts/closing-final/astra-1345-ui/columns.png' });
    await layout.getByRole('button').click();
    await expect(page.getByRole('option', { name: '等宽不等高', exact: true })).toBeVisible();
    await page.getByRole('option', { name: '等高不等宽', exact: true }).click();
    await expect(drawer.getByTestId('settings-columns')).toHaveCount(0);
    const width = drawer.getByRole('slider', { name: '横向排版基准宽度' });
    await expect(width).toHaveAttribute('aria-valuemin', '100');
    await expect(width).toHaveAttribute('aria-valuemax', '1200');
    await width.press('ArrowRight');
    await expect(width).toHaveAttribute('aria-valuenow', '341');
    const resolution = drawer.getByTestId('waterfall_show_reso');
    await expect(resolution.locator('.v-input--switch--inset')).toBeVisible();
    await resolution.getByText('显示图片尺寸').click();
    const sample = drawer.getByTestId('waterfall_thumb_sample');
    await expect(sample.locator('.v-input--switch--inset')).toBeVisible();
    await expect(sample.getByText('缩略图使用样本大图')).toBeVisible();
    const preload = drawer.getByTestId('waterfall_full_img_preload');
    await expect(preload.locator('.v-input--switch--inset')).toBeVisible();
    await preload.getByText('详情页预加载').click();
    const count = drawer.getByTestId('waterfall_preload_num');
    await expect(count).toHaveAttribute('min', '0');
    await expect(count).toHaveAttribute('max', '5');
    await count.fill('2');
    await expect(grid).toHaveClass(/justified-container/);
    await expect(grid).toHaveCSS('--jstf-w', '341');
    await expect(cards.first().getByTestId('card-resolution')).toHaveText('800x600');
    await expect(drawer.getByTestId('display-prefs-message')).toHaveText('显示偏好已保存');
    await page.screenshot({ path: 'artifacts/closing-final/astra-1345-ui/size.png' });
    await drawer.getByTestId('settings-close').click();
    await expect(grid).toHaveClass(/justified-container/);
    await expect(grid).toHaveCSS('--jstf-w', '341');
    await expect(cards.first().getByTestId('card-resolution')).toHaveText('800x600');
    const otherSource = grid.getByTestId(`waterfall-item-${danbooruWork}`);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(otherSource.getByTestId('card-resolution')).toHaveText('950x800');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(grid.getByTestId(`waterfall-item-${order[0]}`)).toBeVisible();
    await expect(waterfall).toHaveAttribute('data-wf-view', view);
    await expect(waterfall).toHaveAttribute('data-wf-count', String(workIds.length + 1));
    const afterOrder = await cards.evaluateAll((nodes) => nodes.map((node) => node.dataset.workId));
    const overlap = Math.min(order.length, afterOrder.length);
    expect(overlap).toBeGreaterThan(0);
    expect(afterOrder.slice(0, overlap)).toEqual(order.slice(0, overlap));
    await page.screenshot({ path: 'artifacts/closing-final/astra-1345-ui/justified.png' });

    const requested = [];
    page.on('request', (request) => {
      if (request.url().endsWith('/api/preview/prefetch')) requested.push(request.postDataJSON().workId);
    });
    await cards.first().getByTestId('card-cover').click();
    await expect(page.getByTestId('preview-dialog')).toBeVisible();
    await expect.poll(() => requested).toEqual(workIds.slice(1, 3));
    await page.screenshot({ path: 'artifacts/closing-final/astra-1345-ui/preview.png' });
    await page.keyboard.press('Escape');

    await page.reload();
    await expect(grid).toHaveCSS('--jstf-w', '341');
    await expect(cards.first().getByTestId('card-resolution')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await toggle.click();
    await expect(sample.locator('.v-input--switch--inset')).toBeVisible();
    await expect(count).toHaveValue('2');
    await expect(layout.locator('.v-select__selection')).toHaveText('等高不等宽');
    await page.screenshot({ path: 'artifacts/closing-final/astra-1345-ui/reloaded.png' });

    const message = drawer.getByTestId('display-prefs-message');
    const widthUrl = '**/api/ui-prefs/waterfall_justified_base_width';
    await page.route(widthUrl, (route) => route.request().method() === 'PUT'
      ? route.fulfill({ status: 400, json: { error: 'invalid_pref_value' } }) : route.continue());
    await width.press('Home');
    await expect(message).toContainText('保存失败');
    await expect(width).toHaveAttribute('aria-valuenow', '341');
    await count.fill('0');
    await expect(message).toHaveText('显示偏好已保存');
    await expect(grid).toHaveCSS('--jstf-w', '341');
    await page.unroute(widthUrl);
    await drawer.getByTestId('settings-close').click();
    requested.length = 0;
    let foreground = page.waitForResponse((response) => response.url().includes('/api/preview/hd/'));
    await cards.first().getByTestId('card-cover').click();
    await foreground;
    await expect(page.getByTestId('preview-dialog')).toBeVisible();
    expect(requested).toEqual([]);
    await page.keyboard.press('Escape');

    await page.evaluate(() => window.scrollTo(0, 0));
    await toggle.click();
    await expect(width).toHaveAttribute('aria-valuenow', '341');
    await count.fill('2');
    await preload.getByText('详情页预加载').click();
    await expect(count).toHaveCount(0);
    await resolution.getByText('显示图片尺寸').click();
    await layout.getByRole('button').click();
    await page.getByRole('option', { name: '等宽不等高', exact: true }).click();
    await expect(drawer.getByTestId('settings-columns').locator('.v-select')).toBeVisible();
    await expect(message).toHaveText('显示偏好已保存');
    await drawer.getByTestId('settings-close').click();
    await expect(grid).not.toHaveClass(/justified-container/);
    await expect(cards.first().getByTestId('card-resolution')).toHaveCount(0);
    foreground = page.waitForResponse((response) => response.url().includes('/api/preview/hd/'));
    await cards.first().getByTestId('card-cover').click();
    await foreground;
    await expect(page.getByTestId('preview-dialog')).toBeVisible();
    expect(requested).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await env.close();
  }
});
