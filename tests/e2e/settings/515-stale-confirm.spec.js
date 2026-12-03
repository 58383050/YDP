import { test, expect } from './_priority-fixture.js';

test('515/533 cancelling or saving the draft drops the pending leave confirmation', async ({ page, priorities }) => {
  const modal = page.getByTestId('settings-extension');
  const movable = page.getByTestId('priority-image').getByRole('button', { name: /^X/ });
  const proceed = modal.getByRole('button', { name: '保留草稿并继续' });
  const account = page.getByRole('tab', { name: '平台账号管理' });
  const priority = page.getByRole('tab', { name: '来源优先级' });

  for (const [action, done] of [['取消更改', '已恢复上次保存'], ['保存更改', '来源优先级已保存']]) {
    await movable.press('ArrowUp');
    await account.click();
    await expect(proceed).toBeVisible();
    await page.getByRole('button', { name: action }).click();
    await expect(modal.getByRole('status').filter({ hasText: done })).toBeVisible();
    await expect(proceed).toHaveCount(0);
    await expect(priority).toHaveAttribute('aria-selected', 'true');
    await account.click();
    await expect(account).toHaveAttribute('aria-selected', 'true');
    await priority.click();
  }
});
