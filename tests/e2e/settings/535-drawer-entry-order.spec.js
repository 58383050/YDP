import { test, expect } from './_extension-fixture.js';

test('535 exactly three entries form the bottom settings group', async ({ settings }) => {
  const entries = settings.getByRole('group', { name: '扩展设置' });
  await expect(entries.getByRole('button')).toHaveText(['平台账号管理', '来源优先级', '数据管理']);
  expect(await entries.evaluate((element) => element.parentElement.lastElementChild === element)).toBe(true);
});
