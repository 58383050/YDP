// B05 M4 单测：预览导航纯函数（方案 §5.3／§6：692/698/701/707）。
// 卡片实时角度与归零归 rotation-model（rotation-model.test.js），本文件不测角度状态。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSequence,
  indexOfCard,
  stepOf,
  keyIntent,
  canNavigate,
  scaleStyleOf,
  hdUrlOf,
} from '../../../src/web/waterfall/preview-model.js';

const card = (workId, pageKey = null) => ({ workId, pageKey });

test('692 步进严格按序列、首尾停住（不循环、不自动加载）', () => {
  const seq = [card(1), card(2), card(3)];
  assert.equal(stepOf(seq, 0, 'next'), 1);
  assert.equal(stepOf(seq, 1, 'prev'), 0);
  assert.equal(stepOf(seq, 2, 'next'), 2, '尾张停住');
  assert.equal(stepOf(seq, 0, 'prev'), 0, '首张停住');
});

test('698 导航守卫：放大且档位≠FitToPage 不换图；其余放行', () => {
  assert.equal(canNavigate({ zoomed: false, mode: 'Original' }), true);
  assert.equal(canNavigate({ zoomed: true, mode: 'FitToPage' }), true);
  assert.equal(canNavigate({ zoomed: true, mode: 'Original' }), false);
  assert.equal(canNavigate({ zoomed: true, mode: 'FitToWidth' }), false);
  assert.equal(canNavigate({ zoomed: true, mode: 'FitToHeight' }), false);
});

test('698 键意图：可改键动作＋固定别名 a/A/d/D；f/F 收藏不实现；Esc 关闭', () => {
  const ev = (k) => ({ key: k });
  assert.equal(keyIntent(ev('ArrowLeft'), 'preview.prev'), 'prev');
  assert.equal(keyIntent(ev('ArrowRight'), 'preview.next'), 'next');
  assert.equal(keyIntent(ev('Escape'), 'preview.close'), 'close');
  assert.equal(keyIntent(ev('a'), null), 'prev');
  assert.equal(keyIntent(ev('A'), null), 'prev');
  assert.equal(keyIntent(ev('d'), null), 'next');
  assert.equal(keyIntent(ev('D'), null), 'next');
  assert.equal(keyIntent(ev('f'), null), null, '收藏键不实现、不占位');
  assert.equal(keyIntent(ev('F'), null), null);
  assert.equal(keyIntent(ev('x'), null), null);
});

test('701 缩放样四档取值与原件 scaleImgStyleMap 一致', () => {
  assert.deepEqual(scaleStyleOf('FitToPage'), { maxWidth: '100vw', maxHeight: '100vh' });
  assert.deepEqual(scaleStyleOf('FitToWidth'), { width: '100vw' });
  assert.deepEqual(scaleStyleOf('FitToHeight'), { height: '100vh' });
  assert.deepEqual(scaleStyleOf('Original'), {});
});

test('707 序列快照：打开时浅拷贝，后台 items 变化不改当次顺序；重开取最新', () => {
  const items = [card(1), card(2), card(3)];
  const seq = buildSequence(items);
  assert.notEqual(seq, items, '快照是新数组（浅拷贝）');
  assert.deepEqual(seq, items);
  items.push(card(4));
  assert.equal(seq.length, 3, '当次序列不随后台更新');
  // 重开：重新取当次 items
  assert.equal(buildSequence(items).length, 4);
  // 定位按卡片实例身份：同 workId 不同 pageKey 是两张卡
  const p0 = card(9, 'p0');
  const p1 = card(9, 'p1');
  assert.equal(indexOfCard([p0, p1], p1), 1);
  assert.equal(indexOfCard([p0, p1], p0), 0, '按卡片身份定位，不按 workId 猜');
});

test('692/663 hdUrlOf：单页卡不带 pageKey，多页卡带页身份', () => {
  assert.equal(hdUrlOf(card(5)), '/api/preview/hd/5');
  assert.equal(hdUrlOf(card(5, 'p1')), '/api/preview/hd/5?pageKey=p1');
});
