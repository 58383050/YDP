// M2 单元：临时故障/永久失效判定与预览回退许可（seq 598/595/607/608/613/1072 判定面；
// 方案卷一 §2.2(b)；§11 行 13 断言 2/5/6 的谓词面）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  samePage,
  classifyOutcome,
  isConfirmedDeletion,
  previewFallbackPermitted,
} from '../../../src/server/platform/failure.js';

const row = (over) => ({ source: 'P', page_key: null, content_key: null, ...over });

test('同页唯一谓词：page_key 相等或 content_key 相等；两者皆无＝不同页', () => {
  assert.equal(samePage(row({ page_key: 'p1' }), row({ page_key: 'p1' })), true);
  assert.equal(samePage(row({ page_key: 'p1' }), row({ page_key: 'p0' })), false);
  assert.equal(samePage(row({ content_key: 'md5x' }), row({ content_key: 'md5x' })), true);
  assert.equal(samePage(row({ content_key: 'md5x' }), row({ content_key: 'md5y' })), false);
  assert.equal(samePage(row(), row()), false); // 两个待定行不构成同页
  assert.equal(samePage(row({ page_key: 'p1' }), row({ content_key: 'md5x' })), false);
});

test('classifyOutcome：临时故障族 vs 永久失效族；未知观测显式报错（不静默）', () => {
  for (const o of ['timeout', 'connection', 'read_failed', 'wrong_endpoint', 'http_403', 'http_429', 'http_401', 'requires_login', 'scan_missing']) {
    assert.equal(classifyOutcome(o), 'temporary', o);
    assert.equal(isConfirmedDeletion(o), false, o);
  }
  for (const o of ['source_confirmed_deleted', 'artist_confirmed_absent']) {
    assert.equal(classifyOutcome(o), 'permanent', o);
    assert.equal(isConfirmedDeletion(o), true, o);
  }
  assert.throws(() => classifyOutcome('something_else'));
});

test('598 断言 6 正向：P-p1 临时失败 → 同页 Y-A（pximg p1）获预览许可；正式面仍等 P（许可只作用于预览面）', () => {
  const pP1 = row({ source: 'P', page_key: 'p1' });
  const yA = row({ source: 'Y', page_key: 'p1', content_key: 'md5a' });
  assert.equal(previewFallbackPermitted(pP1, yA), true);
});

test('598 断言 5 负向：P-p0 临时失败、同页无他源 → 无预览许可；跨页 Y-A 不得替代 p0', () => {
  const pP0 = row({ source: 'P', page_key: 'p0' });
  const yA = row({ source: 'Y', page_key: 'p1', content_key: 'md5a' });
  assert.equal(previewFallbackPermitted(pP0, yA), false, '跨页不许可（内容也不同）');
  const yC = row({ source: 'Y', page_key: null, content_key: 'md5c' });
  assert.equal(previewFallbackPermitted(pP0, yC), false, '待定行不充当他页替身');
});

test('598 断言 2：待定行（仅作品链接、无 md5 对碰）不获回退许可', () => {
  const pP1 = row({ source: 'P', page_key: 'p1' });
  const yB = row({ source: 'Y', page_key: null, content_key: null }); // Y-B：source 仅 artworks 链接
  assert.equal(previewFallbackPermitted(pP1, yB), false);
});

test('598 断言 4：同源不构成回退（跨源才许可）', () => {
  const pP1 = row({ source: 'P', page_key: 'p1' });
  const pP1b = row({ source: 'P', page_key: 'p1' });
  assert.equal(previewFallbackPermitted(pP1, pP1b), false);
});
