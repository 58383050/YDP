import { test, expect } from './_priority-fixture.js';

test('514/516 three orders stack vertically, dragging and keyboard move only accepted new sources', async ({ page, priorities }) => {
  const groups = ['image', 'name', 'tag'].map((dimension) => page.getByTestId('priority-' + dimension));
  const [image, name, tag] = groups;
  const alert = page.getByTestId('settings-extension').getByRole('alert');
  for (const group of groups) await expect(group).toBeVisible();
  const positions = await Promise.all(groups.map((group) => group.boundingBox()));
  expect(positions.map(({ y }) => y)).toEqual(positions.map(({ y }) => y).sort((a, b) => a - b));
  await expect(image.locator('[data-source="Z"]')).toContainText('未启用');
  await expect(image.locator('[data-source="Z"] button, [data-source="P"] button')).toHaveCount(0);

  const movable = image.getByRole('button', { name: /^X/ });
  await movable.dragTo(name.locator('[data-source="Y"]'));
  await expect(alert).toContainText('当前排序组');
  await movable.dragTo(image.locator('[data-source="Y"]'));
  await expect(image.locator('li').first()).toHaveAttribute('data-source', 'X');
  await movable.press('ArrowUp');
  await expect(alert).toContainText('无法移到');
  await movable.press('ArrowDown');
  await expect(image.locator('li').nth(1)).toHaveAttribute('data-source', 'X');
  await expect(movable).toBeFocused();
  await expect(name.locator('li').first()).toHaveAttribute('data-source', 'Y');
  await expect(tag.locator('li').first()).toHaveAttribute('data-source', 'Y');
  expect(priorities.priority.orderFor('image')).toEqual(['P', 'Y', 'D', 'X', 'Z']);
  await page.screenshot({ path: 'artifacts/B10/m2/516-priorities.png' });
  await page.getByRole('button', { name: '取消更改' }).click();
  await expect(image.locator('li').nth(3)).toHaveAttribute('data-source', 'X');
});
