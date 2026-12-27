// 第4阶段（用户 2026-12-19 裁决 5）：杂图文件夹路径可配置。
// 规则原文：设置页在图库、壁纸库路径设置的同一位置增加可配置的杂图文件夹路径，
// 默认 D:\1uid备份\新建文件夹；改后即时生效并持久化；杂图页默认取该值。
// 本文件用真 SQLite + 真临时目录验证设置语义，不触网、不碰生产路径。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/misc-search/folder-path.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import {
  WATERFALL_PREF_KEYS, isWaterfallPref, validatePrefValue, readPrefValue,
} from '../../../src/server/platform/ui-pref-catalog.js';

const MODULE = new URL('../../../src/server/misc-search/folder-path.js', import.meta.url);
const load = () => import(MODULE.href);

const DEFAULT_ROOT = 'D:\\1uid备份\\新建文件夹';

function env(t) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  t.after(() => db.close());
  const prefs = createUiPrefs(db);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p4-misc-folder-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return { db, prefs, dir };
}

test('第4阶段 杂图路径：默认值是用户裁决给出的绝对路径，不是空串', async (t) => {
  const { createMiscFolderPath } = await load();
  const { prefs } = env(t);
  const folder = createMiscFolderPath({ prefs });
  assert.equal(folder.status().root, DEFAULT_ROOT);
  assert.equal(folder.status().source, 'default');
});

test('第4阶段 杂图路径：改成真实存在的可写目录后持久化，重建实例仍读到', async (t) => {
  const { createMiscFolderPath } = await load();
  const { prefs, dir } = env(t);
  const folder = createMiscFolderPath({ prefs });
  folder.setFolder(dir);
  assert.equal(folder.status().root, path.resolve(dir));
  assert.equal(folder.status().source, 'custom');
  const reopened = createMiscFolderPath({ prefs });
  assert.equal(reopened.status().root, path.resolve(dir), '重启后仍生效');
});

test('第4阶段 杂图路径：不存在的目录与空值如实拒绝，不落库', async (t) => {
  const { createMiscFolderPath } = await load();
  const { prefs, dir } = env(t);
  const folder = createMiscFolderPath({ prefs });
  folder.setFolder(dir);
  for (const bad of ['', '   ', path.join(dir, 'missing')]) {
    assert.throws(() => folder.setFolder(bad), { status: 400 }, JSON.stringify(bad));
  }
  assert.equal(folder.status().root, path.resolve(dir), '拒绝的输入不改已存值');
});

test('第4阶段 杂图路径：作为 UI 偏好可校验、可随偏好包迁移', () => {
  assert.ok(WATERFALL_PREF_KEYS.includes('misc_search_root'), '杂图路径必须是可迁移 UI 偏好键');
  assert.equal(isWaterfallPref('misc_search_root'), true);
  assert.equal(validatePrefValue('misc_search_root', DEFAULT_ROOT), DEFAULT_ROOT, '合法路径原样落库');
  assert.equal(readPrefValue('misc_search_root', null), DEFAULT_ROOT, '未设置时读面给默认值');
  for (const bad of ['', '   ', 123, null]) {
    assert.throws(() => validatePrefValue('misc_search_root', bad), { status: 400 }, JSON.stringify(bad));
  }
});

test('第4阶段 杂图路径：重置回默认，改回默认不残留 custom 来源', async (t) => {
  const { createMiscFolderPath } = await load();
  const { prefs, dir } = env(t);
  const folder = createMiscFolderPath({ prefs });
  folder.setFolder(dir);
  folder.resetFolder();
  assert.equal(folder.status().root, DEFAULT_ROOT);
  assert.equal(folder.status().source, 'default');
});
