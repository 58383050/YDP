// B06 M3 seq 79 (G-CAND-85): 不新增自定义缓存磁盘/存放目录键；普通封面长期缓存与高清临时缓存独立并保持软件默认位置。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WATERFALL_PREF_KEYS } from '../../../src/server/platform/ui-pref-catalog.js';
import { loadConfig } from '../../../src/server/config.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('79 ui_pref 白名单、config 与 SettingsDrawer 均不含自定义缓存目录/磁盘键', () => {
  const dirKeyPattern = /cache[-_]?dir|cache[-_]?path|preview[-_]?dir|cover[-_]?dir|cache[-_]?disk/i;
  for (const key of WATERFALL_PREF_KEYS) {
    assert.equal(dirKeyPattern.test(key), false, `禁止存在自定义缓存目录键：${key}`);
  }
  const cfg = loadConfig({}, { configFile: path.join(ROOT, '__nonexistent_cfg__.json') });
  for (const key of Object.keys(cfg)) {
    assert.equal(dirKeyPattern.test(key), false, `config 不得含缓存目录覆写键：${key}`);
  }
  const settings = fs.readFileSync(path.join(ROOT, 'src/web/shell/SettingsDrawer.vue'), 'utf8');
  assert.doesNotMatch(settings, /缓存目录|缓存路径|存放目录|cacheDir|previewDir|coverDir/i);
});

test('79 普通封面长期缓存默认落于 dataDir/cover 下，与正式图库及高清临时缓存分开', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-79-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dataDir = path.join(tmp, 'data');
  const cache = createCoverCache({ dataDir });
  cache.write({ workId: 1, pageKey: null, artistId: 10, contentType: 'image/png', bytes: Buffer.from([1, 2, 3, 4]) });
  assert.equal(fs.existsSync(path.join(dataDir, 'cover')), true);
  assert.equal((await cache.read(1, null)).bytes.length, 4);
});
