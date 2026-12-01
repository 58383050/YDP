// seq 84／1079（F02／F03）：普通保存与偏好包应用交错时的真实界面行为。只控制传输次序，
// 请求本身走真实路由。
import { test, expect } from './_preference-fixture.js';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';

const HOTKEYS = '/api/ui-prefs/waterfall_hotkeys';
const PRIORITIES = '/api/settings/source-priorities';
const APPLY = '/api/settings/preference-package/apply';
const IMPORTED = { ...DEFAULT_BINDINGS, 'preview.next': 'N' };

// 扣住指定写请求（尚未到达服务端），release 放行并等响应交付完。
async function hold(page, path, method) {
  const sent = [];
  let open;
  const gate = new Promise((resolve) => { open = resolve; });
  await page.route(`**${path}`, async (route) => {
    if (route.request().method() === method) {
      sent.push(route.request().postDataJSON());
      await gate;
    }
    await route.fallback();
  });
  return {
    sent,
    async release() {
      const done = page.waitForResponse((response) =>
        response.url().endsWith(path) && response.request().method() === method);
      open();
      await (await done).finished();
    },
  };
}

async function previewAll(prefs, pack) {
  await prefs.choose(pack);
  await expect(prefs.preview).toBeVisible();
  for (const box of await prefs.preview.getByRole('checkbox').all()) await box.check();
}
const clickApply = (prefs) => prefs.preview.getByRole('button', { name: '应用所选' }).click();
const applied = (prefs) => expect(prefs.panel.getByRole('status')).toContainText('已应用');
const table = (prefs) => JSON.parse(prefs.stored('waterfall_hotkeys'));

test('84 键位保存在途时导入落库，后到的保存只改用户动过的动作', async ({ page, prefs }) => {
  const patch = await hold(page, HOTKEYS, 'PATCH');
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS } });
  await prefs.open();
  const close = prefs.drawer.getByTestId('binding-preview.close');
  const next = prefs.drawer.getByTestId('binding-preview.next');
  await expect(next).toHaveValue('ArrowRight');
  await previewAll(prefs, prefs.pack({ waterfall_hotkeys: IMPORTED }));
  await close.fill('Q');
  await prefs.drawer.getByTestId('settings-save').click();
  await expect.poll(() => patch.sent.length).toBe(1);
  await clickApply(prefs);
  await applied(prefs);
  await patch.release();

  await expect(prefs.drawer.getByTestId('settings-message')).toHaveText('键位已保存');
  expect(patch.sent).toEqual([{ changes: { 'preview.close': 'Q' } }]);
  expect(table(prefs)).toEqual({ ...IMPORTED, 'preview.close': 'Q' });
  await expect(next).toHaveValue('N');
  await expect(close).toHaveValue('Q');
});

test('84 导入在途时先保存键位：随后到达的导入按所选整项覆盖，界面一致', async ({ page, prefs }) => {
  const apply = await hold(page, APPLY, 'POST');
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS } });
  await prefs.open();
  const close = prefs.drawer.getByTestId('binding-preview.close');
  await previewAll(prefs, prefs.pack({ waterfall_hotkeys: IMPORTED }));
  await clickApply(prefs);
  await close.fill('Q');
  await prefs.drawer.getByTestId('settings-save').click();
  await expect(prefs.drawer.getByTestId('settings-message')).toHaveText('键位已保存');
  await apply.release();
  await applied(prefs);

  expect(table(prefs)).toEqual(IMPORTED);
  await expect(prefs.drawer.getByTestId('binding-preview.next')).toHaveValue('N');
  await expect(close).toHaveValue('Escape');
});

test('84 键位保存在途时继续编辑另一动作，返回后该草稿仍在', async ({ page, prefs }) => {
  const patch = await hold(page, HOTKEYS, 'PATCH');
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS } });
  await prefs.open();
  const next = prefs.drawer.getByTestId('binding-preview.next');
  await expect(next).toHaveValue('ArrowRight');
  await prefs.drawer.getByTestId('binding-preview.close').fill('Q');
  await prefs.drawer.getByTestId('settings-save').click();
  await expect.poll(() => patch.sent.length).toBe(1);
  await next.fill('M');
  await patch.release();

  await expect(prefs.drawer.getByTestId('settings-message')).toHaveText('键位已保存');
  await expect(next).toHaveValue('M');
  expect(table(prefs)).toEqual({ ...DEFAULT_BINDINGS, 'preview.close': 'Q' });
});

test('84 键位重读失败一次后，服务端当前值允许的改动可以保存', async ({ page, prefs }) => {
  let failNext = false;
  await page.route(`**${HOTKEYS}`, async (route) => {
    if (route.request().method() !== 'GET' || !failNext) {
      await route.fallback();
      return;
    }
    failNext = false;
    await route.fulfill({ status: 503, json: { error: 'fixture_failure' } });
  });
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS } });
  await prefs.open();
  const close = prefs.drawer.getByTestId('binding-preview.close');
  const next = prefs.drawer.getByTestId('binding-preview.next');
  await expect(next).toHaveValue('ArrowRight');
  await previewAll(prefs, prefs.pack({ waterfall_hotkeys: IMPORTED }));
  failNext = true;
  const failed = page.waitForResponse((response) => response.url().endsWith(HOTKEYS) && response.status() === 503);
  await clickApply(prefs);
  await failed;
  await expect(next).toHaveValue('ArrowRight');
  await close.fill('ArrowRight');
  await prefs.drawer.getByTestId('settings-save').click();

  await expect(prefs.drawer.getByTestId('settings-message')).toHaveText('键位已保存');
  expect(table(prefs)).toEqual({ ...IMPORTED, 'preview.close': 'ArrowRight' });
  await expect(next).toHaveValue('N');
  await expect(close).toHaveValue('ArrowRight');
});

test('84 真实重键仍被拒绝，草稿保留、库不变', async ({ prefs }) => {
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS } });
  await prefs.open();
  const close = prefs.drawer.getByTestId('binding-preview.close');
  await expect(close).toHaveValue('Escape');
  await close.fill('ArrowRight');
  await prefs.drawer.getByTestId('settings-save').click();
  await expect(prefs.drawer.getByTestId('settings-message')).toHaveText('与同作用域其他动作冲突');
  await expect(close).toHaveValue('ArrowRight');
  expect(table(prefs)).toEqual(DEFAULT_BINDINGS);
});

for (const { title, imported, edit, expected } of [
  {
    title: '添加',
    imported: ['imported'],
    async edit(page) {
      await page.getByTestId('blacklist-input').fill('mine');
      await page.getByTestId('blacklist-add').click();
    },
    expected: ['imported', 'mine'],
  },
  {
    title: '删除',
    imported: ['imported', 'old'],
    async edit(page) {
      await page.getByTestId('blacklist-chip').filter({ hasText: 'old' }).locator('.v-chip__close').click();
    },
    expected: ['imported'],
  },
]) {
  test(`84 黑名单弹窗载入旧名单后导入落库，${title}只作用于该词`, async ({ page, prefs }) => {
    const apply = await hold(page, APPLY, 'POST');
    prefs.setLocal({ waterfall_blacklist: ['old'] });
    await prefs.open();
    await previewAll(prefs, prefs.pack({ waterfall_blacklist: imported }));
    await clickApply(prefs);
    await prefs.drawer.getByTestId('settings-blacklist').click();
    await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
    await apply.release();
    expect(JSON.parse(prefs.stored('waterfall_blacklist'))).toEqual(imported);
    await edit(page);

    await expect.poll(() => JSON.parse(prefs.stored('waterfall_blacklist'))).toEqual(expected);
    await expect(page.getByTestId('blacklist-chip')).toHaveCount(expected.length);
  });
}

test('84 来源排序保存在途时导入落库，未编辑组保持导入值', async ({ page, prefs }) => {
  const apply = await hold(page, APPLY, 'POST');
  const put = await hold(page, PRIORITIES, 'PUT');
  await prefs.open();
  const order = (dimension) => page.getByTestId('priority-' + dimension).locator('li')
    .evaluateAll((rows) => rows.map((row) => row.dataset.source));
  const name = ['X', 'Y', 'D', 'P'];
  const image = ['P', 'Y', 'X', 'D'];
  const { tag } = prefs.orders();
  await previewAll(prefs, prefs.pack({}, { ...prefs.orders(), name }));
  await clickApply(prefs);
  await prefs.drawer.getByRole('button', { name: '来源优先级' }).click();
  await page.getByTestId('priority-image').getByRole('button', { name: /^X/ }).press('ArrowUp');
  await page.getByRole('button', { name: '保存更改' }).click();
  await expect.poll(() => put.sent.length).toBe(1);
  await apply.release();
  await put.release();

  await expect(page.getByTestId('settings-extension').getByRole('status')
    .filter({ hasText: '来源优先级已保存' })).toBeVisible();
  expect(put.sent).toEqual([{ image }]);
  expect(prefs.orders()).toEqual({ image, name, tag });
  await expect.poll(() => order('name')).toEqual(name);
  expect(await order('image')).toEqual(image);
});

test('84 导入在途时点保存未改过的列数与缓存上限：不发请求，导入值保留', async ({ page, prefs }) => {
  const apply = await hold(page, APPLY, 'POST');
  prefs.setLocal({ waterfall_columns: 4, hd_preview_cache_max_bytes: 134217728 });
  await prefs.open();
  const hd = prefs.drawer.getByTestId('hd-cache-max-mib');
  await expect(hd).toHaveValue('128');
  await expect(prefs.drawer.getByTestId('settings-columns')).toContainText('4 列');
  await previewAll(prefs, prefs.pack({ waterfall_columns: 6, hd_preview_cache_max_bytes: 67108864 }));
  await clickApply(prefs);
  await prefs.drawer.getByTestId('columns-save').click();
  await prefs.drawer.getByTestId('hd-cache-save').click();
  await expect(prefs.drawer.getByTestId('columns-message')).toHaveText('没有需要保存的改动');
  await expect(prefs.drawer.getByTestId('hd-cache-message')).toHaveText('没有需要保存的改动');
  await apply.release();
  await applied(prefs);

  expect(prefs.writes.filter((write) => write.startsWith('PUT'))).toEqual([]);
  expect(prefs.stored('waterfall_columns')).toBe('6');
  expect(prefs.stored('hd_preview_cache_max_bytes')).toBe('67108864');
  await expect(hd).toHaveValue('64');
});
