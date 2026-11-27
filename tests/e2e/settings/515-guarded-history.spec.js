import { test, expect } from './_priority-fixture.js';

test('504/515 guarding browser back keeps every history entry', async ({ page, priorities }) => {
  const modal = page.getByTestId('settings-extension');
  const at = (hash) => expect(page).toHaveURL(priorities.baseUrl + '/' + hash);
  const openPriority = () => page.getByRole('button', { name: '来源优先级' }).click();
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  for (const hash of ['/misc-search', '/review']) {
    await page.evaluate((next) => { location.hash = next; }, hash);
    await at('#' + hash);
  }
  await openPriority();
  await page.getByTestId('priority-image').getByRole('button', { name: /^X/ }).press('ArrowUp');

  await page.goBack();
  await expect(modal.getByRole('alert')).toContainText('有未保存的更改');
  await at('#/review');
  await page.getByRole('button', { name: '留在当前设置' }).click();
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  await page.getByRole('button', { name: '保留草稿并继续' }).click();
  await page.goBack();
  await at('#/misc-search');
  await page.goForward();
  await at('#/review');

  await openPriority();
  await page.goBack();
  await at('#/review');
  await page.getByRole('button', { name: '保留草稿并继续' }).click();
  await expect(modal).toBeHidden();
  await at('#/misc-search');
  await page.goForward();
  await at('#/review');
});
