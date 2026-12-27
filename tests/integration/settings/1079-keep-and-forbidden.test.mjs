// RUN-13 汇总行：G90 的行为见 84-preference-package，G92 见 86-no-reset-all；此处只验 G91、G93 与禁扩项。
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { rangeIds, selectableIds } from '../../../src/web/artist-panel/panel-selection.js';
import { DEFAULT_BINDINGS, FIXED_MOUSE_BINDINGS, resolveKey } from '../../../src/web/shell/hotkeys.js';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-1079-' });
const ctrlA = { key: 'a', ctrlKey: true, altKey: false, shiftKey: false, isComposing: false };

function code(file) {
  return readFileSync(file, 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function sources(root, pattern) {
  return readdirSync(root, { recursive: true })
    .filter((name) => pattern.test(name))
    .map((name) => `${root}/${name}`);
}

test('1079 画师侧栏保留 Windows 多选习惯：全选、连选与单项切换', () => {
  assert.deepEqual(resolveKey('list', ctrlA), { action: 'list.selectAll', handled: true });
  assert.deepEqual(FIXED_MOUSE_BINDINGS, { range: 'Shift+Click', toggle: 'Ctrl+Click' });
  const ids = selectableIds([
    { type: 'artist', artistId: 1 },
    { type: 'artist', artistId: 2, societyId: 9 }, { type: 'artist', artistId: 3 },
  ]);
  assert.deepEqual(rangeIds(ids, 3, 1), [1, 2, 3]);
});

test('1079 瀑布流不提供多选', () => {
  assert.equal(resolveKey('waterfall', ctrlA).handled, false);
  assert.ok(Object.keys(DEFAULT_BINDINGS).every((action) => !action.startsWith('waterfall.')));
  assert.doesNotMatch(code('src/web/waterfall/WaterfallCard.vue'), /type="checkbox"|<v-checkbox|<v-simple-checkbox/);
});

test('1079 界面没有壁纸文件夹复制、图片导入同步或版本检查入口', () => {
  for (const file of sources('src/web', /\.(vue|js)$/)) {
    assert.doesNotMatch(code(file), /壁纸|图片导入|导入图片|图片同步|同步图片|检查更新|版本检查|更新提醒/, file);
  }
});

test('1079 后端没有壁纸复制、图片导入同步或版本检查端点', async () => {
  const { request } = getServer();
  const forbiddenPaths = [
    '/api/wallpaper',
    '/api/wallpaper/copy',
    '/api/settings/wallpaper',
    '/api/image-import',
    '/api/import-images',
    '/api/images/import',
    '/api/sync',
    '/api/images/sync',
    '/api/library/sync',
    '/api/check-update',
    '/api/update-check',
    '/api/version-check',
    '/api/settings/check-update',
    '/api/settings/update-check',
    '/api/settings/version-check',
  ];
  for (const urlPath of forbiddenPaths) {
    for (const method of ['GET', 'POST']) {
      const res = await request(method, urlPath, method === 'POST' ? {} : undefined);
      assert.equal(res.status, 404, `${method} ${urlPath} should not exist`);
    }
  }
});
