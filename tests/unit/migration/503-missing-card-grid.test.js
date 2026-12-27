// B07 M3 seq 503（G-CAND-524）：补回清单主视图是缩略图卡片网格；缺图如实占位，封面只读缓存，勾选语义不变。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hits, read, stripComments } from './_scan.js';
import { thumbnailCandidatesKey, thumbnailVariantAt } from '../../../src/web/restore/card-variants.js';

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

test('503 缩略图请求只带 localOnly=1 与清单报告的变体，不排程、不预取、不用预览链', () => {
  assert.match(card, /\/api\/cover\/\$\{encodeURIComponent\(workId\)\}\?localOnly=1/);
  assert.match(card, /variant=\$\{this\.candidate\.variant\}/, '卡片请求的变体必须取自清单报告的同一字段');
  assert.match(card, /rev=\$\{encodeURIComponent\(this\.candidate\.revision\)\}/, '请求身份必须含缓存内容 revision');
  assert.match(card, /thumbnailVariantAt\(/, '封面候选顺序由清单给出，卡片只按顺序尝试');
  assert.doesNotMatch(card, /broken/, '单次失败不得锁死占位，挡住另一份可读缓存');
  assert.deepEqual(hits('src/web/restore', /\/api\/cover\/schedule|\/api\/preview/), []);
});

// F-07：优先档解不开/读不出时按清单顺序退到下一档，两档都不可用才占位。
test('503/F-07 卡片按清单顺序尝试封面档，全部失败才占位', () => {
  const item = { thumbnailVariants: [{ variant: 'thumb', revision: '1-1' }, { variant: 'sample', revision: '1-2' }] };
  assert.deepEqual(thumbnailVariantAt(item, 0), { variant: 'thumb', revision: '1-1' });
  assert.deepEqual(thumbnailVariantAt(item, 1), { variant: 'sample', revision: '1-2' });
  assert.equal(thumbnailVariantAt(item, 2), null);
  assert.equal(thumbnailVariantAt({ thumbnailVariants: [] }, 0), null);
});

// F-07：档位名相同而缓存字节被修复后，候选身份必须变化，卡片才能从优先档重新尝试。
test('503/F-07 候选身份含缓存 revision：同档修复后必须重试，未变则不重试', () => {
  const before = { thumbnailVariants: [{ variant: 'thumb', revision: '3-100' }, { variant: 'sample', revision: '2-90' }] };
  const repaired = { thumbnailVariants: [{ variant: 'thumb', revision: '3-200' }, { variant: 'sample', revision: '2-90' }] };
  const unchanged = { thumbnailVariants: [{ variant: 'thumb', revision: '3-100' }, { variant: 'sample', revision: '2-90' }] };
  assert.notEqual(thumbnailCandidatesKey(repaired), thumbnailCandidatesKey(before), '同档字节修复后身份必须变化');
  assert.equal(thumbnailCandidatesKey(unchanged), thumbnailCandidatesKey(before), '内容未变不得触发重试');
  assert.match(card, /candidatesKey\(\)\s*\{\s*this\.attempt = 0;/, '身份变化必须从优先档重试');
  assert.doesNotMatch(card, /thumbnailVariants\.join\(/, '失败状态的有效期不得是档位名串');
});

test('503 全选/取消/清空/直接提交保持原语义', () => {
  for (const marker of ['restore-select-visible', 'restore-deselect-visible', 'restore-clear-all', 'restore-download']) {
    assert.ok(list.includes(marker), marker);
  }
  assert.doesNotMatch(list, /confirm\(/);
});
