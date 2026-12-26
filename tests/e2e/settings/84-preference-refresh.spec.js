import { test, expect } from './_preference-fixture.js';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';

const groupOrder = (page, dimension) => page.getByTestId('priority-' + dimension).locator('li')
  .evaluateAll((rows) => rows.map((row) => row.dataset.source));
const imageOrder = (page) => groupOrder(page, 'image');
const NAME_IMPORTED = ['X', 'Y', 'D', 'P'];

// 只改图片组并带着草稿离开扩展层，随后导入只改名称组的偏好包。
async function draftImageThenImportName(page, prefs) {
  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await page.getByTestId('priority-image').getByRole('button', { name: /^X/ }).press('ArrowUp');
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  await page.getByRole('button', { name: '保留草稿并继续' }).click();
  await applyAll(prefs, prefs.pack({}, { ...prefs.orders(), name: NAME_IMPORTED }));
}

async function applyAll(prefs, pack) {
  await prefs.choose(pack);
  await expect(prefs.preview).toBeVisible();
  for (const box of await prefs.preview.getByRole('checkbox').all()) await box.check();
  await prefs.preview.getByRole('button', { name: '应用所选' }).click();
  await expect(prefs.panel.getByRole('status')).toContainText('已应用');
}

test('84 应用后主题、抽屉字段、键位、图库与已打开过的来源优先级就地刷新', async ({ page, prefs }) => {
  prefs.setLocal({
    waterfall_theme: 'light',
    waterfall_strict: 'lenient',
    waterfall_columns: 4,
    waterfall_blacklist: [],
    waterfall_hotkeys: { ...DEFAULT_BINDINGS },
    hd_preview_cache_max_bytes: 134217728,
    waterfall_show_reso: false,
  });
  await prefs.open();
  await page.evaluate(() => { window.__sameDocument = true; });
  const extension = page.getByTestId('settings-extension');
  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await expect(page.getByTestId('priority-image')).toBeVisible();
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  await expect(extension).toBeHidden();

  const orders = { ...prefs.orders(), image: ['Y', 'X', 'P', 'D'] };
  await applyAll(prefs, prefs.pack({
    waterfall_theme: 'dark',
    waterfall_strict: 'strict',
    waterfall_columns: 6,
    waterfall_blacklist: ['tag_1'],
    waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'preview.next': 'N' },
    hd_preview_cache_max_bytes: 67108864,
    waterfall_show_reso: true,
  }, orders));

  await expect(page.locator('.v-application')).toHaveClass(/theme--dark/);
  await expect(prefs.drawer.getByTestId('settings-columns')).toContainText('6 列');
  await expect(prefs.drawer.getByTestId('hd-cache-max-mib')).toHaveValue('64');
  await expect(prefs.drawer.getByTestId('binding-preview.next')).toHaveValue('N');
  await expect(prefs.drawer.getByTestId('waterfall_show_reso').getByRole('switch')).toBeChecked();

  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await expect.poll(() => imageOrder(page)).toEqual(['Y', 'X', 'P', 'D']);
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  await prefs.drawer.getByTestId('settings-close').click();

  const grid = page.getByTestId('waterfall-masonry');
  await expect(grid.locator('[data-work-id]')).toHaveCount(9);
  await expect.poll(() => grid.evaluate((element) =>
    getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(6);
  await expect(grid.getByTestId('card-resolution').first()).toBeVisible();
  await expect(page.getByTestId('filter-mode')).toHaveAccessibleName('仅看未下载');
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true);
});

test('84 刷新只触及已应用项：未保存的抽屉字段与来源优先级草稿保留', async ({ page, prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light', hd_preview_cache_max_bytes: 134217728 });
  await prefs.open();
  const hd = prefs.drawer.getByTestId('hd-cache-max-mib');
  await expect(hd).toHaveValue('128');
  await hd.fill('99');
  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await page.getByTestId('priority-image').getByRole('button', { name: /^X/ }).press('ArrowUp');
  await expect.poll(() => imageOrder(page)).toEqual(['Y', 'P', 'X', 'D']);
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  await page.getByRole('button', { name: '保留草稿并继续' }).click();

  await applyAll(prefs, prefs.pack(
    { waterfall_theme: 'dark' },
    { ...prefs.orders(), image: ['Y', 'X', 'P', 'D'] },
  ));
  expect(prefs.priority.orderFor('image')).toEqual(['Y', 'X', 'P', 'D']);
  await expect(hd).toHaveValue('99');

  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await expect.poll(() => imageOrder(page)).toEqual(['Y', 'P', 'X', 'D']);
  // 取消回到“上次成功保存的有效排列”＝刚导入的排序。
  await page.getByRole('button', { name: '取消更改' }).click();
  await expect.poll(() => imageOrder(page)).toEqual(['Y', 'X', 'P', 'D']);
});

test('84 导入后保存单组草稿，未编辑组保持导入值', async ({ page, prefs }) => {
  await prefs.open();
  await draftImageThenImportName(page, prefs);
  const { tag } = prefs.orders();

  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await expect.poll(() => groupOrder(page, 'name')).toEqual(NAME_IMPORTED);
  expect(await imageOrder(page)).toEqual(['Y', 'P', 'X', 'D']);
  await page.getByRole('button', { name: '保存更改' }).click();
  await expect(page.getByTestId('settings-extension').getByRole('status')
    .filter({ hasText: '来源优先级已保存' })).toBeVisible();
  expect(prefs.orders()).toEqual({ image: ['Y', 'P', 'X', 'D'], name: NAME_IMPORTED, tag });
});

test('84 导入后重读来源排序失败时，保存只交改过的组，导入组保持', async ({ page, prefs }) => {
  let failing = false;
  const puts = [];
  await page.route('**/api/settings/source-priorities', (route) => {
    const method = route.request().method();
    if (method === 'PUT') puts.push(route.request().postDataJSON());
    return method === 'GET' && failing
      ? route.fulfill({ status: 500, json: { error: 'fixture_failure' } })
      : route.fallback();
  });
  await prefs.open();
  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await expect(page.getByTestId('priority-image')).toBeVisible();
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  failing = true;
  await draftImageThenImportName(page, prefs);

  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  const extension = page.getByTestId('settings-extension');
  await expect(extension.getByRole('alert')).toContainText('读取来源优先级失败');
  await page.getByRole('button', { name: '保存更改' }).click();
  await expect(extension.getByRole('status').filter({ hasText: '来源优先级已保存' })).toBeVisible();
  expect(puts).toEqual([{ image: ['Y', 'P', 'X', 'D'] }]);
  expect(prefs.orders().name).toEqual(NAME_IMPORTED);
  expect(prefs.orders().image).toEqual(['Y', 'P', 'X', 'D']);
});

test('84 导入一条键位变化保留另一条未保存草稿，保存后两者都在', async ({ prefs }) => {
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS } });
  await prefs.open();
  const close = prefs.drawer.getByTestId('binding-preview.close');
  const next = prefs.drawer.getByTestId('binding-preview.next');
  await expect(next).toHaveValue('ArrowRight');
  await close.press('q');
  await applyAll(prefs, prefs.pack({ waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'preview.next': 'N' } }));

  await expect(next).toHaveValue('N');
  await expect(close).toHaveValue('Q');
  await prefs.drawer.getByTestId('settings-save').click();
  await expect(prefs.drawer.getByTestId('settings-message')).toHaveText('键位已保存');
  expect(JSON.parse(prefs.stored('waterfall_hotkeys')))
    .toEqual({ ...DEFAULT_BINDINGS, 'preview.next': 'N', 'preview.close': 'Q' });
});

test('84 导入保留未保存的缓存草稿，已自动保存的预加载张数按导入值刷新', async ({ page, prefs }) => {
  prefs.setLocal({
    hd_preview_cache_max_bytes: 134217728,
    waterfall_full_img_preload: true,
    waterfall_preload_num: 1,
    waterfall_show_reso: false,
  });
  await prefs.open();
  const hd = prefs.drawer.getByTestId('hd-cache-max-mib');
  const count = prefs.drawer.getByTestId('waterfall_preload_num');
  await expect(hd).toHaveValue('128');
  await expect(count).toHaveValue('1');
  await hd.fill('99');
  await count.fill('3');
  await expect(prefs.drawer.getByTestId('display-prefs-message')).toHaveText('显示偏好已保存');
  expect(prefs.stored('waterfall_preload_num')).toBe('3');
  const hdReread = page.waitForResponse('**/api/ui-prefs/hd_preview_cache_max_bytes');
  await applyAll(prefs, prefs.pack({
    hd_preview_cache_max_bytes: 67108864, waterfall_preload_num: 2, waterfall_show_reso: true,
  }));
  await (await hdReread).finished();

  await expect(prefs.drawer.getByTestId('waterfall_show_reso').getByRole('switch')).toBeChecked();
  await expect(count).toHaveValue('2');
  await expect(hd).toHaveValue('99');
  expect(prefs.stored('hd_preview_cache_max_bytes')).toBe('67108864');
  expect(prefs.stored('waterfall_preload_num')).toBe('2');
});

// 扣住下一次 GET，等放行时交付扣住那一刻的旧内容。
async function holdNextRead(page, pattern, bodyNow) {
  let armed = false;
  let release;
  let seen;
  const gate = new Promise((resolve) => { release = resolve; });
  const held = new Promise((resolve) => { seen = resolve; });
  await page.route(pattern, async (route) => {
    if (!armed || route.request().method() !== 'GET') {
      await route.fallback();
      return;
    }
    armed = false;
    const json = bodyNow();
    seen();
    await gate;
    await route.fulfill({ json });
  });
  return {
    arm() { armed = true; },
    held,
    async deliver() {
      const response = page.waitForResponse(pattern);
      release();
      await (await response).finished();
    },
  };
}

test('84 连续两次导入时迟到的旧读取不回写，保存后保持最新导入值', async ({ page, prefs }) => {
  const stale = await holdNextRead(page, '**/api/settings/source-priorities',
    () => ({ ...prefs.orders(), available: ['D', 'P', 'X', 'Y'], movable: ['X'] }));
  await prefs.open();
  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await page.getByTestId('priority-image').getByRole('button', { name: /^X/ }).press('ArrowUp');
  await page.getByRole('button', { name: '关闭扩展设置' }).click();
  await page.getByRole('button', { name: '保留草稿并继续' }).click();
  const latest = ['Y', 'X', 'D', 'P'];
  stale.arm();
  await applyAll(prefs, prefs.pack({}, { ...prefs.orders(), name: NAME_IMPORTED }));
  await stale.held;
  await applyAll(prefs, prefs.pack({}, { ...prefs.orders(), name: latest }));
  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await expect.poll(() => groupOrder(page, 'name')).toEqual(latest);
  await stale.deliver();
  await page.waitForTimeout(200); // 给旧响应的回写（若有）留出落到界面的时间

  expect(await groupOrder(page, 'name')).toEqual(latest);
  await page.getByRole('button', { name: '保存更改' }).click();
  await expect(page.getByTestId('settings-extension').getByRole('status')
    .filter({ hasText: '来源优先级已保存' })).toBeVisible();
  expect(prefs.orders().name).toEqual(latest);
  expect(prefs.orders().image).toEqual(['Y', 'P', 'X', 'D']);
});

test('84 键位重读失败后保存另一动作：只交改过的动作，导入值保持', async ({ page, prefs }) => {
  let failing = false;
  const patches = [];
  await page.route('**/api/ui-prefs/waterfall_hotkeys', async (route) => {
    const method = route.request().method();
    if (method === 'PATCH') patches.push(route.request().postDataJSON());
    if (method === 'GET' && failing) await route.fulfill({ status: 503, json: { error: 'fixture_failure' } });
    else await route.fallback();
  });
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS } });
  await prefs.open();
  const close = prefs.drawer.getByTestId('binding-preview.close');
  const next = prefs.drawer.getByTestId('binding-preview.next');
  const save = prefs.drawer.getByTestId('settings-save');
  const message = prefs.drawer.getByTestId('settings-message');
  await expect(next).toHaveValue('ArrowRight');
  await close.press('q');
  failing = true;
  await applyAll(prefs, prefs.pack({ waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'preview.next': 'N' } }));
  // 关掉重开抽屉后界面与生效表仍是旧值，保存同样只交改过的动作。
  await prefs.drawer.getByTestId('settings-close').click();
  await page.getByTestId('topbar-settings').click();
  await expect(next).toHaveValue('ArrowRight');
  await close.press('q');
  await save.click();
  await expect(message).toHaveText('键位已保存');
  expect(patches).toEqual([{ changes: { 'preview.close': 'Q' } }]);
  await expect(next).toHaveValue('N');
  expect(JSON.parse(prefs.stored('waterfall_hotkeys')))
    .toEqual({ ...DEFAULT_BINDINGS, 'preview.next': 'N', 'preview.close': 'Q' });
});

test('84 缓存上限：迟到旧读取不回写，重读失败时保存不把旧值写回', async ({ page, prefs }) => {
  const url = '**/api/ui-prefs/hd_preview_cache_max_bytes';
  let failing = false;
  await page.route(url, async (route) => {
    if (route.request().method() === 'GET' && failing) await route.fulfill({ status: 503, json: {} });
    else await route.fallback();
  });
  const stale = await holdNextRead(page, url,
    () => ({ value: prefs.stored('hd_preview_cache_max_bytes') }));
  prefs.setLocal({ hd_preview_cache_max_bytes: 134217728 });
  await prefs.open();
  const hd = prefs.drawer.getByTestId('hd-cache-max-mib');
  const save = prefs.drawer.getByTestId('hd-cache-save');
  const message = prefs.drawer.getByTestId('hd-cache-message');
  await expect(hd).toHaveValue('128');

  stale.arm();
  await applyAll(prefs, prefs.pack({ hd_preview_cache_max_bytes: 67108864 }));
  await stale.held;
  await applyAll(prefs, prefs.pack({ hd_preview_cache_max_bytes: 33554432 }));
  await expect(hd).toHaveValue('32');
  await stale.deliver();
  await page.waitForTimeout(200); // 给旧响应的回写（若有）留出落到界面的时间
  expect(await hd.inputValue()).toBe('32');

  failing = true;
  await applyAll(prefs, prefs.pack({ hd_preview_cache_max_bytes: 16777216 }));
  await save.click();
  await expect(message).toHaveText('没有需要保存的改动');
  expect(prefs.stored('hd_preview_cache_max_bytes')).toBe('16777216');
  failing = false;
  await hd.fill('8');
  await save.click();
  await expect(message).toHaveText('缓存上限已保存');
  expect(prefs.stored('hd_preview_cache_max_bytes')).toBe('8388608');
});

test('84 应用在途关闭抽屉，已写入项仍然生效', async ({ page, prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light' });
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  await page.route('**/api/settings/preference-package/apply', async (route) => {
    await gate;
    await route.fallback();
  });
  await prefs.open();
  await prefs.choose(prefs.pack({ waterfall_theme: 'dark' }));
  await prefs.preview.getByRole('checkbox', { name: '主题', exact: true }).check();
  const response = page.waitForResponse('**/api/settings/preference-package/apply');
  await prefs.preview.getByRole('button', { name: '应用所选' }).click();
  await prefs.drawer.getByTestId('settings-close').click();
  await expect(prefs.drawer).toHaveCount(0);
  release();
  await response;
  await expect(page.locator('.v-application')).toHaveClass(/theme--dark/);
});
