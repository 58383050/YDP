// B05 M1 集成：seq 643 展示来源 P>Y>D（消费 B02 priority.pick，B05-R6）与偏好键读写面
// （seq 648 重启恢复 / 651 位置锚点 / §2.4 白名单增量与按键值校验）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase } from '../../../src/server/db.js';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createTaskRoutes } from '../../../src/server/crawl/task-routes.js';
import { validatePrefValue, WATERFALL_PREF_KEYS, importBlacklist } from '../../../src/server/platform/ui-pref-catalog.js';

test('648 重启恢复筛选模式与白名单按键值校验', () => {
  const env = createWaterfallEnv(test);
  // 复用既有偏好端点（B04 /api/ui-prefs/:key）：路由工厂真装配，白名单增 B05 键（§2.4）
  const routes = createTaskRoutes({ view: { listTasks: () => [], taskDetail: () => null }, prefs: env.prefs });
  const get = routes.find((r) => r.method === 'GET' && r.path === '/api/ui-prefs/:key');
  const put = routes.find((r) => r.method === 'PUT' && r.path === '/api/ui-prefs/:key');
  // 白名单只增方案列出的键：B05 六键、B06 高清预览缓存上限键与 B07 每日备份保留份数键可写，未知键 404（第 4 项：不预置成功态）
  assert.deepEqual([...WATERFALL_PREF_KEYS].sort(), [
    'hd_preview_cache_max_bytes',
    'managed_backup_keep_daily',
    'misc_search_root',
    'waterfall_anchor',
    'waterfall_blacklist',
    'waterfall_columns',
    'waterfall_hotkeys',
    'waterfall_full_img_preload',
    'waterfall_justified_base_width',
    'waterfall_masonry_layout',
    'waterfall_preload_num',
    'waterfall_resolution_filter',
    'waterfall_show_reso',
    'waterfall_strict',
    'waterfall_theme',
    'waterfall_thumb_sample',
  ].sort());
  const saved = put.handler({ params: { key: 'waterfall_strict' }, body: { value: 'strict' } });
  assert.deepEqual(saved, { key: 'waterfall_strict', value: 'strict' });
  // task_split_ratio 既有 Number+(0,1) 校验分派保留（§2.4 不迁移）
  assert.throws(() => put.handler({ params: { key: 'task_split_ratio' }, body: { value: 'dark' } }), (e) => e.status === 400);
  // B05 键按键值各自校验：非法值 400 不落库（Number('dark') 不再一律 400/NaN 落库路径）
  assert.throws(() => put.handler({ params: { key: 'waterfall_strict' }, body: { value: 3 } }), (e) => e.status === 400);
  assert.throws(() => put.handler({ params: { key: 'waterfall_columns' }, body: { value: 'wide' } }), (e) => e.status === 400);
  // M2 seq 4 接线（原「任意字符串 400」负例随导入语义作废）：字符串＝剪贴板导入原文，
  // 经 WF/PREF:importBlacklist 唯一规范化（按行拆分/去空白/去重保序）落库；非法类型仍 400。
  const imported = put.handler({ params: { key: 'waterfall_blacklist' }, body: { value: ' foo\nbar\nfoo\n\n baz ' } });
  assert.deepEqual(imported, { key: 'waterfall_blacklist', value: JSON.stringify(['foo', 'bar', 'baz']) });
  assert.deepEqual(
    get.handler({ params: { key: 'waterfall_blacklist' } }),
    { key: 'waterfall_blacklist', value: JSON.stringify(['foo', 'bar', 'baz']) },
  );
  assert.throws(() => put.handler({ params: { key: 'waterfall_blacklist' }, body: { value: 3 } }), (e) => e.status === 400);
  assert.throws(() => put.handler({ params: { key: 'waterfall_blacklist' }, body: { value: [1, 2] } }), (e) => e.status === 400);
  assert.throws(() => put.handler({ params: { key: 'waterfall_anchor' }, body: { value: 'drop table' } }), (e) => e.status === 400);
  assert.throws(() => put.handler({ params: { key: 'waterfall_hotkeys' }, body: { value: { open: 'not a key!' } } }), (e) => e.status === 400);
  assert.throws(() => put.handler({ params: { key: 'unknown_key' }, body: { value: 'x' } }), (e) => e.status === 404);
  // 重启恢复（seq 648）：新开库连接（重启语义）后上次明确生效值原样回来
  const reopened = openDatabase(env.dir + '/wf.db');
  const reread = { ...reopened.prepare('SELECT value FROM ui_pref WHERE key = ?').get('waterfall_strict') };
  reopened.close();
  assert.deepEqual(reread, { value: 'strict' });
});

// 697：列数只有一套设置（既有 ui_pref 键），0＝自动、正整数＝固定；重启原样恢复。
test('697 列数单一设置：0＝自动／固定值，重启原样恢复，非法值不落库', () => {
  const env = createWaterfallEnv(test);
  const routes = createTaskRoutes({ view: { listTasks: () => [], taskDetail: () => null }, prefs: env.prefs });
  const get = routes.find((r) => r.method === 'GET' && r.path === '/api/ui-prefs/:key');
  const put = routes.find((r) => r.method === 'PUT' && r.path === '/api/ui-prefs/:key');

  // 横向布局有独立模式键，固定列数仍只由同一个键保存。
  assert.deepEqual(WATERFALL_PREF_KEYS.filter((k) => /column/i.test(k)), ['waterfall_columns']);

  // 0＝自动（原件 selectedColumn:"0" 语义）：合法且按字符串落库
  assert.equal(validatePrefValue('waterfall_columns', 0), '0');
  assert.deepEqual(put.handler({ params: { key: 'waterfall_columns' }, body: { value: 0 } }), {
    key: 'waterfall_columns',
    value: '0',
  });
  assert.deepEqual(get.handler({ params: { key: 'waterfall_columns' } }), { key: 'waterfall_columns', value: '0' });

  // 固定列数：正整数可写
  assert.deepEqual(put.handler({ params: { key: 'waterfall_columns' }, body: { value: 4 } }), {
    key: 'waterfall_columns',
    value: '4',
  });

  // 非法值：负数/小数/字符串一律 400 且不覆盖上次有效值
  assert.throws(() => put.handler({ params: { key: 'waterfall_columns' }, body: { value: -1 } }), (e) => e.status === 400);
  assert.throws(() => put.handler({ params: { key: 'waterfall_columns' }, body: { value: 2.5 } }), (e) => e.status === 400);
  assert.throws(() => put.handler({ params: { key: 'waterfall_columns' }, body: { value: '4' } }), (e) => e.status === 400);
  assert.deepEqual(get.handler({ params: { key: 'waterfall_columns' } }), { key: 'waterfall_columns', value: '4' });

  // 重启恢复：重开库连接后仍是上次生效值
  const reopened = openDatabase(env.dir + '/wf.db');
  const reread = { ...reopened.prepare('SELECT value FROM ui_pref WHERE key = ?').get('waterfall_columns') };
  reopened.close();
  assert.deepEqual(reread, { value: '4' });
});

test('651 位置锚点', () => {
  const env = createWaterfallEnv(test);
  // 锚点走 ui_pref 键（§4 不建表）；重启优先回到上次浏览作品附近的服务端事实＝键值持久
  const saved = env.prefs.set('waterfall_anchor', '42');
  assert.equal(saved, '42');
  // 校验：十进制数字串或空串（清除）；其他一律拒绝
  assert.equal(validatePrefValue('waterfall_anchor', ''), '');
  assert.equal(validatePrefValue('waterfall_anchor', '12345'), '12345');
  assert.throws(() => validatePrefValue('waterfall_anchor', '12ab'), (e) => e.status === 400);
  // 黑名单导入纯函数（seq 4 导入）：按行拆分、去空白、去重保序（导出实现只在 UI 复制按钮）
  assert.deepEqual(importBlacklist(' a\n\nb\na\r\nc '), ['a', 'b', 'c']);
});
