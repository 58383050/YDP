// B05 M4 单测：卡片实时角度（seq 701、REQ-D019-1/REQ-D019-4 前半）。
// 角度唯一写接口＝resetAngle（归零只经它，其他任何路径不改 angles）；角度是独立模块，
// 与预览导航（preview-model）互不依赖。
import test from 'node:test';
import assert from 'node:assert/strict';
import { rotationOf, rotate90, resetAngle } from '../../../src/web/waterfall/rotation-model.js';
import { downloadRequest } from '../../../src/web/waterfall/preview-model.js';

const card = (workId, pageKey = null) => ({ workId, pageKey });

test('701 退出放大归零：resetAngle 是唯一写入口，封面/预览/下载同读同一事实', () => {
  const target = card(701);
  rotate90(target);
  rotate90(target);
  assert.equal(rotationOf(target), 180);
  // 旋转第二次后退出放大：归零返回 0，随后任何消费方（封面/预览/下载载荷）读到的都是 0
  assert.equal(resetAngle(target), 0);
  assert.equal(rotationOf(target), 0);
  assert.equal(downloadRequest(target, 2, rotationOf).angle, 0);
  // 其他卡的角度不受影响（按卡片实例身份）
  const other = card(701, 'p1');
  assert.equal(rotationOf(other), 0);
});

test('D019-4 下载时附着：点击瞬间读取实时角度（旋转两次＝180°）', () => {
  const target = card(904);
  rotate90(target);
  rotate90(target);
  assert.deepEqual(downloadRequest(target, 3, rotationOf), { workId: 904, pageKey: null, tier: 3, angle: 180 });
});
