import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as layout from '../../../src/web/waterfall/layout-model.js';

test('532 横向布局按原顺序铺满已换行的行，末行保持基准宽度和比例', () => {
  const boxes = layout.placeJustified(['800x400', '400x400', '400x800'], 710, 200, 8, 300);
  assert.equal(boxes[0].top, 0);
  assert.equal(boxes[1].top, 0);
  assert.equal(boxes[0].width + boxes[1].width + 8, 710);
  assert.equal(boxes[0].width / 2, boxes[0].height);
  assert.equal(boxes[1].width, boxes[1].height);
  assert.equal(boxes[2].top, boxes[0].height + 8);
  assert.equal(boxes[2].width, 100);
  assert.equal(boxes[2].height, 200);
});

test('532 窄屏不溢出，未知尺寸使用占位高度', () => {
  const boxes = layout.placeJustified(['1600x400', null], 300, 340, 8, 180);
  assert.equal(boxes[0].width, 300);
  assert.equal(boxes[0].height, 75);
  assert.equal(boxes[1].top, 83);
  assert.ok(Math.abs(boxes[1].height - 180) < 0.001);
});
