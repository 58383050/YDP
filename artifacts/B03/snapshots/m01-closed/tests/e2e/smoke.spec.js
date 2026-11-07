import { test, expect } from '@playwright/test';

test('m0-smoke-empty-shell', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByTestId('panel-toggle')).toBeVisible();
  // 内容槽/面板宿主/模态宿主在 M0 为空容器，只验存在
  await expect(page.getByTestId('content-slot')).toBeAttached();
  await expect(page.getByTestId('panel-host')).toBeAttached();
  await expect(page.getByTestId('modal-host')).toBeAttached();
});
