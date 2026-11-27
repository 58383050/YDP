// B07 M3 seq 503（G-CAND-524）：补回清单主视图是缩略图卡片网格；缺图如实占位，封面只读缓存，勾选语义不变。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hits, read, stripComments } from './_scan.js';

const list = stripComments(read('src/web/restore/RestoreMissingList.vue'));
const grid = stripComments(read('src/web/restore/RestoreGrid.vue'));
const card = stripComments(read('src/web/restore/RestoreCard.vue'));

test('503 清单以卡片网格为主视图，不保留逐行列表布局', () => {
  assert.match(list, /<RestoreGrid :items="visible" :selected="selected" @toggle="toggle" \/>/);
  assert.doesNotMatch(list, /rs-list|rs-item\b/);
  assert.match(grid, /display: grid/);
  assert.match(grid, /gap: var\(--rs-gap\)/);
  assert.match(card, /border-radius: var\(--rs-radius\)/);
});

test('503 卡片含勾选框、画师、作品编号与来源链接、缺图态与无图占位', () => {
  for (const marker of [
    'restore-item-check', 'restore-item-artist', 'restore-item-source', 'restore-item-missing',
    'restore-item-history', 'restore-item-no-thumb', '无可用缩略图', 'item.workId', 'item.artistName',
  ]) {
    assert.ok(card.includes(marker), marker);
  }
});

test('503 缩略图请求只带 localOnly=1，不排程、不预取、不用预览链', () => {
  assert.match(card, /\/api\/cover\/\$\{encodeURIComponent\(workId\)\}\?localOnly=1/);
  assert.match(card, /v-if="item\.thumbnailAvailable && !broken"/);
  assert.deepEqual(hits('src/web/restore', /\/api\/cover\/schedule|\/api\/preview/), []);
});

test('503 全选/取消/清空/直接提交保持原语义', () => {
  for (const marker of ['restore-select-visible', 'restore-deselect-visible', 'restore-clear-all', 'restore-download']) {
    assert.ok(list.includes(marker), marker);
  }
  assert.doesNotMatch(list, /confirm\(/);
});
