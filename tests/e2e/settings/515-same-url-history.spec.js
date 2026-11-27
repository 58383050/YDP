import { test, expect } from './_priority-fixture.js';

test('504/515 the guard returns to the real entry among adjacent same-address entries', async ({ page, priorities }) => {
  const modal = page.getByTestId('settings-extension');
  const close = page.getByRole('button', { name: '关闭扩展设置' });
  const at = async (hash, position) => {
    await expect.poll(() => page.evaluate(() => [location.hash, history.state?.position]))
      .toEqual([hash, position]);
  };
  const go = (delta) => page.evaluate((step) => history.go(step), delta);
  const navigate = (hash) => page.evaluate((next) => { location.hash = next; }, hash);

  await close.click();
  await navigate('/misc-search');
  await at('#/misc-search', 1);
  await navigate('/review');
  await at('#/review', 2);
  // 地址栏直达：新条目改回内容地址，与前一条同址。
  await navigate('/settings/account');
  await expect(page.getByRole('tab', { name: '平台账号管理' })).toHaveAttribute('aria-selected', 'true');
  await at('#/review', 3);
  await close.click();
  await go(-1);
  await at('#/review', 2);

  await page.getByRole('button', { name: '来源优先级' }).click();
  await page.getByTestId('priority-image').getByRole('button', { name: /^X/ }).press('ArrowUp');
  await go(-1);
  await expect(modal.getByRole('alert')).toContainText('有未保存的更改');
  await at('#/review', 2);
  await page.getByRole('button', { name: '留在当前设置' }).click();

  await close.click();
  await page.getByRole('button', { name: '保留草稿并继续' }).click();
  await expect(modal).toBeHidden();
  await go(-1);
  await at('#/misc-search', 1);
  await go(1);
  await at('#/review', 2);
  await go(1);
  await at('#/review', 3);
});
