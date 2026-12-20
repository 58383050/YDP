import { test, expect } from './_priority-fixture.js';
test('515 draft survives guarded exit, a real failure rolls back all groups, and retry saves once', async ({ page, priorities }) => {
  const modal = page.getByTestId('settings-extension');
  const alert = modal.getByRole('alert');
  const movable = (dimension) => page.getByTestId('priority-' + dimension).getByRole('button', { name: /^X/ });
  const order = (dimension) => priorities.priority.orderFor(dimension);
  const before = ['image', 'name', 'tag'].map(order);
  const writes = [];
  page.on('request', (request) => {
    if (request.method() === 'PUT' && request.url().endsWith('/source-priorities')) writes.push(request.postDataJSON());
  });
  for (const dimension of ['image', 'name']) await movable(dimension).press('ArrowUp');
  await page.getByRole('tab', { name: '平台账号管理' }).click();
  await expect(alert).toContainText('有未保存的更改');
  await page.getByRole('button', { name: '留在当前设置' }).click();
  await expect(page.getByRole('tab', { name: '来源优先级' })).toHaveAttribute('aria-selected', 'true');
  await page.evaluate(() => { location.hash = '/misc-search'; });
  await expect(alert).toContainText('有未保存的更改');
  await expect(page).toHaveURL(priorities.baseUrl + '/');
  await expect(page.getByTestId('waterfall-page')).toBeAttached();
  await page.getByRole('button', { name: '留在当前设置' }).click();
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  await expect(alert).toContainText('有未保存的更改');
  await page.screenshot({ path: 'artifacts/B10/m2/515-draft-warning.png' });
  await page.getByRole('button', { name: '保留草稿并继续' }).click();
  await expect(modal).toBeHidden();
  await page.getByRole('button', { name: '来源优先级' }).click();
  await expect(movable('name')).toHaveAccessibleName(/第 3 位/);
  expect(writes).toHaveLength(0);
  priorities.db.exec(`CREATE TRIGGER fail_priority_write BEFORE UPDATE ON source_priority
    WHEN NEW.dimension = 'image' BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
  const save = page.getByRole('button', { name: '保存更改' });
  await save.click();
  await expect(alert).toContainText('保存失败');
  expect(['image', 'name', 'tag'].map(order)).toEqual(before);
  priorities.db.exec('DROP TRIGGER fail_priority_write');
  await save.click();
  await expect(modal.getByRole('status').filter({ hasText: '来源优先级已保存' })).toBeVisible();
  expect(writes).toHaveLength(2);
  expect(writes[1]).toEqual({
    image: ['Y', 'P', 'X', 'D', 'Z'],
    name: ['Y', 'D', 'X', 'P', 'Z'],

  });
  expect(order('image')).toEqual(writes[1].image);
  expect(order('name')).toEqual(writes[1].name);
});
