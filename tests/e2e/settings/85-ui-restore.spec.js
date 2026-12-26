import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('85 聚焦录入组合键、方向键和 Escape，Tab 离开，保存后重开', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    await page.goto(env.baseUrl);
    const toggle = page.getByTestId('topbar-settings');
    await toggle.click();
    const drawer = page.getByTestId('settings-drawer');
    const field = drawer.getByTestId('binding-preview.next');
    await expect(field).toHaveAttribute('readonly', 'readonly');
    await field.click();
    await expect(drawer.getByTestId('settings-close')).toBeInViewport();
    await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
    await expect(field).toHaveValue('ArrowRight');
    await field.press('Shift');
    await expect(field).toHaveValue('ArrowRight');
    await field.press('Escape');
    await expect(field).toHaveValue('Escape');
    await field.press('Control+Shift+ArrowDown');
    await expect(field).toHaveValue('Ctrl+Shift+ArrowDown');
    await field.press('Tab');
    await expect(field).not.toBeFocused();
    await drawer.getByTestId('settings-save').click();
    await expect(drawer.getByTestId('settings-message')).toHaveText('键位已保存');
    await drawer.getByTestId('settings-close').click();
    await toggle.click();
    await expect(field).toHaveValue('Ctrl+Shift+ArrowDown');
  } finally {
    await env.close();
  }
});

test('646/697/708 紧凑首行有三级阴影、焦点框，右键下载五分可达', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env);
    const saved = await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_columns`, { data: { value: 10 } });
    expect(saved.ok()).toBe(true);
    await page.goto(env.baseUrl);
    const card = page.getByTestId('waterfall-card').first();
    await expect(card).toHaveCSS('border-radius', '4px');
    await expect(card).toHaveCSS('background-color', 'rgb(220, 220, 220)');
    await expect(card).toHaveClass(/elevation-3/);
    await expect(card).not.toHaveCSS('box-shadow', 'none');
    await card.focus();
    await expect(card).toHaveCSS('outline-style', 'solid');
    await expect(card.getByRole('checkbox')).toHaveCount(0);
    await card.hover();
    await card.getByTestId('card-download').click({ button: 'right' });
    const five = card.getByTestId('card-download-5');
    await expect(five).toBeInViewport({ ratio: 1 });
    await page.route('**/api/download/request', (route) => route.fulfill({ json: { created: true } }));
    const request = page.waitForRequest('**/api/download/request');
    await five.click();
    expect((await request).postDataJSON().tier).toBe(5);
  } finally {
    await env.close();
  }
});
