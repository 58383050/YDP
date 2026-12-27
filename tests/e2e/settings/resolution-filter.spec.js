import { test, expect } from './_preference-fixture.js';
import { shot } from '../fixtures/proof.js';

const KEY = 'waterfall_resolution_filter';
const button = (editor, name) => editor.getByRole('button', { name, exact: true });
const cards = page => page.getByTestId('waterfall-masonry').locator('[data-work-id]');
const cmp = (axis, op, value) => ({ kind: 'cmp', axis, op, value });

async function apply(prefs, root) {
  await prefs.choose(prefs.pack({ [KEY]: { enabled: true, root } }));
  await expect(prefs.preview).toContainText('宽高筛选');
  for (const box of await prefs.preview.getByRole('checkbox').all()) await box.check();
  await button(prefs.preview, '应用所选').click();
  await expect(prefs.panel.getByRole('status')).toContainText('已应用');
}

test('04-01 嵌套与或非、回填、开关和删除', async ({ page, prefs }, info) => {
  await prefs.open();
  const editor = prefs.drawer.getByTestId(KEY);
  const enabled = editor.getByLabel('启用筛选');
  const pixel = editor.getByLabel('像素值');
  const save = button(editor, '保存筛选');
  await expect(enabled).not.toBeChecked();
  await enabled.check();
  await button(editor, '＋ 添加条件').click();
  await pixel.first().fill('800');
  await button(editor, '＋ 添加组').click();
  await editor.getByLabel('组内关系').nth(1).selectOption('or');
  await button(editor, '＋ 添加条件').first().click();
  await editor.getByLabel('尺寸方向').nth(1).selectOption('height');
  await editor.getByLabel('比较符').nth(1).selectOption('eq');
  await pixel.nth(1).fill('600');
  await button(editor, '＋ 添加条件').first().click();
  await editor.getByLabel('比较符').nth(2).selectOption('lte');
  await pixel.nth(2).fill('600');
  await button(editor, '取非').nth(2).click();
  expect(prefs.writes).toEqual([]);
  await save.click();
  await expect(editor.getByRole('status')).toHaveText('筛选已保存');
  // 宽 ≥ 800 且非（高 = 600 或宽 ≤ 600），只留下 900×500。
  await expect(cards(page)).toHaveCount(4);
  const tree = {
    enabled: true, root: { kind: 'group', enabled: true, op: 'and', children: [
      cmp('width', 'gte', 800),
      { kind: 'not', child: { kind: 'group', enabled: true, op: 'or', children: [
        cmp('height', 'eq', 600), cmp('width', 'lte', 600),
      ] } },
    ] },
  };
  expect(JSON.parse(prefs.stored(KEY))).toEqual(tree);
  await prefs.drawer.getByTestId('settings-close').click();
  await page.getByTestId('topbar-settings').click();
  await expect(pixel.nth(2)).toHaveValue('600');
  await expect(editor.getByLabel('组内关系').nth(1)).toHaveValue('or');
  await expect(button(editor, '取消取非')).toBeVisible();
  await page.setViewportSize({ width: 380, height: 800 });
  await editor.evaluate(el => el.scrollIntoView({ block: 'center' }));
  expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await shot(info, page, 'nested', { fullPage: false });
  await enabled.uncheck();
  await save.click();
  await expect(cards(page)).toHaveCount(12);
  expect(JSON.parse(prefs.stored(KEY))).toEqual({ ...tree, enabled: false });
  await enabled.check();
  await editor.getByLabel('启用组').nth(1).uncheck();
  await save.click();
  await expect(cards(page)).toHaveCount(8);
  expect(JSON.parse(prefs.stored(KEY)).root.children[1].enabled).toBe(false);
  await button(editor, '取消取非').click();
  await expect(editor.getByLabel('启用组').nth(1)).not.toBeChecked();
  await button(editor, '删除').last().click();
  await expect(pixel).toHaveCount(2);
  await button(editor, '删除').nth(1).click();
  await button(editor, '删除').click();
  await save.click();
  await expect(cards(page)).toHaveCount(12);
  expect(JSON.parse(prefs.stored(KEY)).root.children).toEqual([]);
});

test('04-01 偏好包刷新视图和单条件根，保留未保存的草稿', async ({ page, prefs }) => {
  await prefs.open();
  const editor = prefs.drawer.getByTestId(KEY);
  await apply(prefs, cmp('height', 'gte', 600));
  await expect(cards(page)).toHaveCount(8);
  await expect(editor.getByLabel('尺寸方向')).toHaveValue('height');
  await editor.getByLabel('像素值').fill('777');
  await apply(prefs, cmp('width', 'eq', 800));
  await expect(cards(page)).toHaveCount(4);
  await expect(editor.getByRole('status')).toContainText('保留');
  await expect(editor.getByLabel('像素值')).toHaveValue('777');
  await button(editor, '撤销更改').click();
  await expect(editor.getByLabel('像素值')).toHaveValue('800');
  await button(editor, '＋ 添加条件').click();
  await expect(editor.getByLabel('像素值')).toHaveCount(2);
  await expect(editor.getByLabel('比较符').first()).toHaveValue('eq');
  await button(editor, '撤销更改').click();
  await button(editor, '删除').click();
  await expect(editor.getByLabel('像素值')).toHaveCount(0);
  expect(prefs.writes.filter(write => write.includes(KEY))).toEqual([]);
});

test('04-01 抽屉关闭后收到保存回执仍刷新，重开可读', async ({ page, prefs }) => {
  await prefs.open();
  const editor = prefs.drawer.getByTestId(KEY);
  await editor.getByLabel('启用筛选').check();
  await button(editor, '＋ 添加条件').click();
  await editor.getByLabel('像素值').fill('800');
  await button(editor, '取非').last().click();
  const gate = Promise.withResolvers();
  await page.route('**/api/ui-prefs/' + KEY, async route => {
    await gate.promise;
    await route.continue();
  }, { times: 1 });
  await button(editor, '保存筛选').click();
  try {
    await expect(editor.getByRole('status')).toContainText('正在保存');
    await prefs.drawer.getByTestId('settings-close').click();
    await expect(editor).toHaveCount(0);
  } finally {
    gate.resolve();
  }
  await expect(cards(page)).toHaveCount(4);
  await page.getByTestId('topbar-settings').click();
  await expect(button(editor, '取消取非')).toBeVisible();
  await expect(editor.getByLabel('像素值')).toHaveValue('800');
});

test('04-01 读取失败可重试，非法像素不提交，保存失败不刷新', async ({ page, prefs }) => {
  const url = '**/api/ui-prefs/' + KEY;
  const reject = route => route.fulfill({ status: 503, json: {} });
  await page.route(url, reject, { times: 1 });
  await prefs.open();
  const editor = prefs.drawer.getByTestId(KEY);
  await button(editor, '重新读取').click();
  await editor.getByLabel('启用筛选').check();
  await button(editor, '＋ 添加条件').click();
  const pixel = editor.getByLabel('像素值');
  const save = button(editor, '保存筛选');
  for (const value of ['', '-1', '1.5']) {
    await pixel.fill(value);
    await save.click();
    await expect(pixel).toBeFocused();
  }
  expect(prefs.writes).toEqual([]);
  const refreshes = [];
  page.on('request', req => {
    if (req.url().endsWith('/api/waterfall/refresh')) refreshes.push(req.postDataJSON());
  });
  await pixel.fill('800');
  await page.route(url, reject, { times: 1 });
  await save.click();
  await expect(editor.getByRole('status')).toContainText('保存失败');
  await expect(pixel).toHaveValue('800');
  expect(refreshes).toEqual([]);
  await save.click();
  await expect(cards(page)).toHaveCount(8);
  expect(refreshes).toHaveLength(1);
  expect(refreshes[0]).not.toHaveProperty('anchorWorkId');
});
