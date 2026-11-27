import test from 'node:test';
import assert from 'node:assert/strict';
import { dpyAnchor } from '../../../src/web/waterfall/dpy-model.js';

test('752-dpy-model: 仅正整数作品 ID 产生锚点，非整数/字符串/负数均拒绝', () => {
  assert.deepEqual(dpyAnchor({ workId: 7 }), { anchorWorkId: 7 });
  assert.equal(dpyAnchor({ workId: 1.5 }), null);
  assert.equal(dpyAnchor({ workId: '7' }), null);
  assert.equal(dpyAnchor({ workId: -1 }), null);
});
