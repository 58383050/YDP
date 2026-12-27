import fs from 'node:fs';
import { test, expect } from './_preference-fixture.js';

const DEFAULT_BINDINGS = Object.freeze({
  'list.selectAll': 'Ctrl+A',
  'pageInput.prev': 'ArrowUp',
  'pageInput.next': 'ArrowDown',
  'pageInput.caretLeft': 'ArrowLeft',
  'pageInput.caretRight': 'ArrowRight',
  'pageInput.selectText': 'Ctrl+A',
  'pageInput.submit': 'Enter',
  'preview.prev': 'ArrowLeft',
  'preview.next': 'ArrowRight',
  'preview.close': 'Escape',
});

const APPLY = 'POST /api/settings/preference-package/apply';
const PREVIEW = 'POST /api/settings/preference-package/preview';

test('84 唯一偏好包分组在扩展设置组之前，打开零写入', async ({ page, prefs }) => {
  await prefs.open();
  await expect(page.getByTestId('preference-package')).toHaveCount(1);
  await expect(prefs.panel.getByRole('button', { name: '导出偏好设置' })).toBeVisible();
  await expect(prefs.file).toBeAttached();
  await expect(prefs.preview).toHaveCount(0);
  const before = await prefs.panel.evaluate((element) => {
    const group = element.parentElement.querySelector('[aria-label="扩展设置"]');
    return Boolean(element.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(before).toBe(true);
  expect(prefs.writes).toEqual([]);
});

test('84 导出下载只含可迁移偏好与来源排序', async ({ page, prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light', waterfall_columns: 4, waterfall_anchor: '100' });
  await prefs.open();
  const waiting = page.waitForEvent('download');
  await prefs.panel.getByRole('button', { name: '导出偏好设置' }).click();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
  const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  expect(exported).toEqual(prefs.pack({ waterfall_theme: 'light', waterfall_columns: 4 }));
  expect(prefs.writes).toEqual([]);
});

test('84 选文件只做预览：列出冲突与不支持项，冲突默认不选，库不变', async ({ prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light', waterfall_columns: 4 });
  await prefs.open();
  const before = prefs.snapshot();
  await prefs.choose(prefs.pack({
    waterfall_theme: 'dark', waterfall_columns: 6, hd_preview_cache_max_bytes: 67108864, mystery_option: 'x',
  }));
  await expect(prefs.preview.getByRole('checkbox')).toHaveCount(2);
  await expect(prefs.preview.getByRole('checkbox', { name: '主题', exact: true })).not.toBeChecked();
  await expect(prefs.preview.getByRole('checkbox', { name: '瀑布流列数', exact: true })).not.toBeChecked();
  await expect(prefs.preview).toContainText('mystery_option');
  await expect(prefs.preview.getByRole('button', { name: '应用所选' })).toBeEnabled();
  expect(prefs.writes).toEqual([PREVIEW]);
  expect(prefs.snapshot()).toEqual(before);
});

test('84 取消与关闭抽屉都丢弃预览，不写入', async ({ page, prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light' });
  await prefs.open();
  const before = prefs.snapshot();
  const pack = prefs.pack({ waterfall_theme: 'dark', waterfall_columns: 6 });
  await prefs.choose(pack);
  await prefs.preview.getByRole('checkbox', { name: '主题', exact: true }).check();
  await prefs.preview.getByRole('button', { name: '取消' }).click();
  await expect(prefs.preview).toHaveCount(0);
  await expect(prefs.file).toHaveValue('');

  await prefs.choose(pack);
  await expect(prefs.preview.getByRole('checkbox', { name: '主题', exact: true })).not.toBeChecked();
  await prefs.drawer.getByTestId('settings-close').click();
  await page.getByTestId('topbar-settings').click();
  await expect(prefs.panel).toBeVisible();
  await expect(prefs.preview).toHaveCount(0);
  expect(prefs.writes).toEqual([PREVIEW, PREVIEW]);
  expect(prefs.snapshot()).toEqual(before);
});

test('84 应用只覆盖明确勾选的冲突，如实报告保留项', async ({ page, prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light', waterfall_columns: 4 });
  await prefs.open();
  const pack = prefs.pack({ waterfall_theme: 'dark', waterfall_columns: 6, hd_preview_cache_max_bytes: 67108864 });
  await prefs.choose(pack);
  await prefs.preview.getByRole('checkbox', { name: '主题', exact: true }).check();
  const request = page.waitForRequest('**/api/settings/preference-package/apply');
  await prefs.preview.getByRole('button', { name: '应用所选' }).click();
  expect((await request).postDataJSON()).toEqual({ package: pack, overwrite: ['waterfall_theme'] });
  const status = prefs.panel.getByRole('status');
  await expect(status).toContainText('已应用 2 项');
  await expect(status).toContainText('保留本机 1 项');
  await expect(prefs.preview).toHaveCount(0);
  expect(prefs.stored('waterfall_theme')).toBe('dark');
  expect(prefs.stored('waterfall_columns')).toBe('4');
  expect(prefs.stored('hd_preview_cache_max_bytes')).toBe('67108864');
  expect(prefs.writes).toEqual([PREVIEW, APPLY]);
});

test('84 不可识别、版本不兼容、非 JSON 与非法值都不能应用，新选文件替换旧预览', async ({ prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light' });
  await prefs.open();
  const before = prefs.snapshot();
  const good = prefs.pack({ waterfall_theme: 'dark' });
  const apply = prefs.panel.getByRole('button', { name: '应用所选' });
  const rejected = [
    'not json',
    { ...good, format: 'other' },
    { ...good, formatVersion: 2 },
    prefs.pack({ waterfall_columns: -1 }),
  ];
  for (const [index, content] of rejected.entries()) {
    await prefs.choose(good, `good-${index}.json`);
    await expect(apply).toBeVisible();
    await prefs.choose(content, `bad-${index}.json`);
    await expect(prefs.panel.getByRole('alert')).toBeVisible();
    await expect(apply).toHaveCount(0);
  }
  await prefs.choose(good);
  await expect(prefs.panel.getByRole('alert')).toHaveCount(0);
  expect(prefs.writes).not.toContain(APPLY);
  expect(prefs.snapshot()).toEqual(before);
});

test('84 不完整键位表不可应用，已生效的自定义键位与库值不动', async ({ prefs }) => {
  prefs.setLocal({ waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'preview.next': 'N' } });
  await prefs.open();
  const before = prefs.snapshot();
  await prefs.choose(prefs.pack({ waterfall_hotkeys: { 'preview.next': 'Z' } }));
  await expect(prefs.panel.getByRole('alert')).toBeVisible();
  await expect(prefs.panel.getByRole('button', { name: '应用所选' })).toHaveCount(0);
  await expect(prefs.drawer.getByTestId('binding-preview.next')).toHaveValue('N');
  expect(prefs.writes).toEqual([PREVIEW]);
  expect(prefs.snapshot()).toEqual(before);
});

test('84 应用失败保留预览与勾选，不报成功', async ({ page, prefs }) => {
  prefs.setLocal({ waterfall_theme: 'light' });
  await prefs.open();
  const before = prefs.snapshot();
  await prefs.choose(prefs.pack({ waterfall_theme: 'dark' }));
  const theme = prefs.preview.getByRole('checkbox', { name: '主题', exact: true });
  await theme.check();
  await page.route('**/api/settings/preference-package/apply', (route) => route.fulfill({
    status: 500, json: { error: 'fixture_failure' },
  }));
  await prefs.preview.getByRole('button', { name: '应用所选' }).click();
  await expect(prefs.panel.getByRole('alert')).toBeVisible();
  await expect(theme).toBeChecked();
  await expect(prefs.panel.getByText('已应用')).toHaveCount(0);
  await expect(page.locator('.v-application')).toHaveClass(/theme--light/);
  expect(prefs.snapshot()).toEqual(before);
});
