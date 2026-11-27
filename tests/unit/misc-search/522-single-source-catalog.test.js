// B09 seq 522（G-CAND-543 第 3 段）：三站顺序与显示名只有一份数据。
// 服务端查询顺序与前端逐图三行来源顺序都从同一个目录派生；改目录一处，两侧同时变。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCE_ORDER } from '../../../src/server/misc-search/sources.js';
import { resultZones } from '../../../src/web/misc-search/result-model.js';

const CATALOG_PATH = fileURLToPath(new URL('../../../src/shared/misc-search-sources.json', import.meta.url));

function catalogInOrder() {
  return JSON.parse(readFileSync(CATALOG_PATH, 'utf8')).sort((a, b) => a.order - b.order);
}

function undecidedRow() {
  return {
    imageId: 1,
    ordinal: 1,
    relPath: 'a.png',
    sha256: 'h-a',
    status: 'no_match',
    verifiedSourceId: null,
    verifiedArtist: null,
    originalUrl: null,
    failureReason: null,
    attempts: [],
    notQueried: [],
  };
}

test('522 服务端顺序与前端显示顺序同源：改数据文件一处两侧同时改变', () => {
  const catalog = catalogInOrder();
  assert.deepEqual(SOURCE_ORDER.map((source) => source.id), catalog.map((entry) => entry.id));
  assert.deepEqual(SOURCE_ORDER.map((source) => source.label), catalog.map((entry) => entry.label));

  const zones = resultZones({
    groups: [], unknown: [undecidedRow()], conflict: [], failed: [], counts: {},
  });
  assert.deepEqual(zones.unknown[0].sources.map((source) => source.sourceId), catalog.map((entry) => entry.id));
  assert.deepEqual(zones.unknown[0].sources.map((source) => source.label), catalog.map((entry) => entry.label));
});

test('522 三站名称不在代码面复制：只有共享数据文件持有', () => {
  const roots = [
    path.resolve(import.meta.dirname, '../../../src/server/misc-search'),
    path.resolve(import.meta.dirname, '../../../src/web/misc-search'),
  ];
  const stripComments = (text) => text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  const offenders = [];
  for (const root of roots) {
    for (const name of readdirSync(root).filter((file) => file.endsWith('.js'))) {
      const code = stripComments(readFileSync(path.join(root, name), 'utf8'));
      if (/['"](?:Yande\.re|IQDB|SauceNAO)['"]/.test(code)) offenders.push(`${root}/${name}`);
    }
  }
  assert.deepEqual(offenders, []);
});
