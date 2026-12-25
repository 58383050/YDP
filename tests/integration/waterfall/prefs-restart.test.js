// B05 M1 集成：seq 648 重启恢复 / 651 位置锚点 / 697 列数单一设置 / 偏好白名单按键值校验（进程/HTTP 黑盒契约）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

const EXPECTED_KEYS = [
  'hd_preview_cache_max_bytes',
  'import_select_only_new_artist',
  'managed_backup_keep_daily',
  'misc_search_root',
  'waterfall_anchor',
  'waterfall_blacklist',
  'waterfall_columns',
  'waterfall_full_img_preload',
  'waterfall_hotkeys',
  'waterfall_justified_base_width',
  'waterfall_masonry_layout',
  'waterfall_preload_num',
  'waterfall_resolution_filter',
  'waterfall_show_reso',
  'waterfall_strict',
  'waterfall_theme',
  'waterfall_thumb_sample',
];

test('648/651/697 偏好白名单按键值校验、列数单一设置、位置锚点、黑名单规范化与重启持久化', async (t) => {
  const srv = await startServer(t);

  // 白名单内每个键均可 GET 读取（200），未知键一律 404。
  for (const key of EXPECTED_KEYS) {
    const res = await srv.request('GET', `/api/ui-prefs/${key}`);
    assert.equal(res.status, 200, `白名单键应可读：${key}`);
  }
  assert.equal((await srv.request('PUT', '/api/ui-prefs/unknown_key', { value: 'x' })).status, 404);
  assert.equal((await srv.request('GET', '/api/ui-prefs/unknown_key')).status, 404);

  // 648：waterfall_strict 合法写入与非法拒绝。
  const savedStrict = await srv.request('PUT', '/api/ui-prefs/waterfall_strict', { value: 'strict' });
  assert.equal(savedStrict.status, 200);
  assert.deepEqual(savedStrict.body, { key: 'waterfall_strict', value: 'strict' });
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_strict', { value: 3 })).status, 400);

  // 黑名单字符串按行拆分/去空白/去重保序，非法类型 400。
  const imported = await srv.request('PUT', '/api/ui-prefs/waterfall_blacklist', { value: ' foo\nbar\nfoo\n\n baz ' });
  assert.equal(imported.status, 200);
  assert.deepEqual(imported.body, { key: 'waterfall_blacklist', value: JSON.stringify(['foo', 'bar', 'baz']) });
  assert.deepEqual(
    (await srv.request('GET', '/api/ui-prefs/waterfall_blacklist')).body,
    { key: 'waterfall_blacklist', value: JSON.stringify(['foo', 'bar', 'baz']) },
  );
  const importedCrLf = await srv.request('PUT', '/api/ui-prefs/waterfall_blacklist', { value: ' a\n\nb\na\r\nc ' });
  assert.equal(importedCrLf.status, 200);
  assert.equal(importedCrLf.body.value, JSON.stringify(['a', 'b', 'c']));
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_blacklist', { value: 3 })).status, 400);
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_blacklist', { value: [1, 2] })).status, 400);

  // 651：位置锚点允许十进制数字串或空串，其他 400。
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_anchor', { value: 'drop table' })).status, 400);
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_anchor', { value: '12ab' })).status, 400);
  assert.deepEqual((await srv.request('PUT', '/api/ui-prefs/waterfall_anchor', { value: '' })).body, { key: 'waterfall_anchor', value: '' });
  assert.deepEqual((await srv.request('PUT', '/api/ui-prefs/waterfall_anchor', { value: '42' })).body, { key: 'waterfall_anchor', value: '42' });

  // 热键非法值 400。
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_hotkeys', { value: { open: 'not a key!' } })).status, 400);

  // 697：列数单一设置（0＝自动，正整数＝固定；非法值 400 不覆盖上次有效值）。
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_columns', { value: 'wide' })).status, 400);
  assert.deepEqual((await srv.request('PUT', '/api/ui-prefs/waterfall_columns', { value: 0 })).body, { key: 'waterfall_columns', value: '0' });
  assert.deepEqual((await srv.request('GET', '/api/ui-prefs/waterfall_columns')).body, { key: 'waterfall_columns', value: '0' });
  assert.deepEqual((await srv.request('PUT', '/api/ui-prefs/waterfall_columns', { value: 4 })).body, { key: 'waterfall_columns', value: '4' });
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_columns', { value: -1 })).status, 400);
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_columns', { value: 2.5 })).status, 400);
  assert.equal((await srv.request('PUT', '/api/ui-prefs/waterfall_columns', { value: '4' })).status, 400);
  assert.deepEqual((await srv.request('GET', '/api/ui-prefs/waterfall_columns')).body, { key: 'waterfall_columns', value: '4' });

  // 重启恢复（648 / 651 / 697）：服务重启后上次明确生效值原样回来。
  await srv.restart();
  assert.deepEqual((await srv.request('GET', '/api/ui-prefs/waterfall_strict')).body, { key: 'waterfall_strict', value: 'strict' });
  assert.deepEqual((await srv.request('GET', '/api/ui-prefs/waterfall_columns')).body, { key: 'waterfall_columns', value: '4' });
  assert.deepEqual((await srv.request('GET', '/api/ui-prefs/waterfall_anchor')).body, { key: 'waterfall_anchor', value: '42' });
});
