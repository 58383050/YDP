import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';
// seq 697：单一列数控件；选项集＝冻结原件 :8751 allColList（保存→即时变列→刷新保持→自动回断点表）。
const COLUMN_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];

test('697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 }); // 断点表 → 3 列
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env);
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-card').first()).toBeVisible();
    const grid = page.getByTestId('waterfall-masonry');
    const tracks = () => grid.evaluate((el) => el.style.gridTemplateColumns);
    expect(await tracks()).toBe('repeat(3, 1fr)');

    await page.getByTestId('topbar-settings').click();
    await expect(page.getByTestId('settings-drawer')).toBeVisible();
    const columns = page.getByTestId('settings-columns');
    await columns.getByRole('button').click();
    await expect(page.getByRole('option')).toHaveText(
      COLUMN_VALUES.map((value) => value === 0 ? '自动（随窗口宽度）' : `${value} 列`),
    );
    await page.getByRole('option', { name: '12 列', exact: true }).click(); // >8 原有合法档
    await page.getByTestId('columns-save').click();
    await expect(page.getByTestId('columns-message')).toHaveText('列数已保存');
    await page.getByTestId('settings-close').click();
    await expect(grid).toBeVisible();
    expect(await tracks()).toBe('repeat(12, 1fr)'); // 即时变列（无值信号 → 重读同一偏好）

    await page.reload();
    await expect(grid).toBeVisible();
    expect(await tracks()).toBe('repeat(12, 1fr)'); // 刷新保持

    await page.getByTestId('topbar-settings').click();
    await expect(columns).toHaveText(/12 列/); // 打开回填 >8 当前值
    await columns.getByRole('button').click();
    await page.getByRole('option', { name: '自动（随窗口宽度）', exact: true }).click();
    await page.getByTestId('columns-save').click();
    await expect(page.getByTestId('columns-message')).toHaveText('列数已保存');
    await page.getByTestId('settings-close').click();
    expect(await tracks()).toBe('repeat(3, 1fr)'); // 自动档回断点表
  } finally {
    await page.close();
    await env.close();
  }
});
