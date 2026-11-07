import { test, expect } from './fixtures/proof.js';

// P2 截图：afterEach 与 slug 实现在 fixtures/proof.js（单一实现，G2 收口补单收拢）。

test('m0-smoke-empty-shell', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByTestId('panel-toggle')).toBeVisible();
  // 内容槽/面板宿主/模态宿主在 M0 为空容器，只验存在
  await expect(page.getByTestId('content-slot')).toBeAttached();
  await expect(page.getByTestId('panel-host')).toBeAttached();
  await expect(page.getByTestId('modal-host')).toBeAttached();
});
