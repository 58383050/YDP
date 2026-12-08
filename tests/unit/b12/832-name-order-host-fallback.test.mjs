// 832 / F-08 全量门禁：Windows 宿主排序助手（powershell + Shell 自然序）不可用时，
// 画师侧栏读取面仍须返回完整排序，不能把整个 GET /api/artist-panel 变成 500。
import test from 'node:test';
import assert from 'node:assert/strict';

test('832 宿主排序助手创建失败时退回进程内自然序，排名仍完整', {
  skip: process.platform !== 'win32' ? '仅 Windows 走宿主排序助手' : false,
}, async () => {
  const savedPath = process.env.PATH;
  // 让 powershell.exe 解析失败（ENOENT），复现全量串行时宿主助手不可用的路径。
  process.env.PATH = '';
  try {
    const { createNameOrder } = await import('../../../src/server/artist-panel/name-order.js');
    const ranks = await createNameOrder()([{ name: 'B' }, { name: 'A10' }, { name: 'A2' }]);
    assert.equal(ranks.length, 3);
    assert.deepEqual([...ranks].sort((a, b) => a - b), [0, 1, 2], '排名完整且唯一');
  } finally {
    process.env.PATH = savedPath;
  }
});

test('832 宿主助手恢复后同一实例不得沿用替代排序', {
  skip: process.platform !== 'win32' ? '仅 Windows 走宿主排序助手' : false,
}, async () => {
  const savedPath = process.env.PATH;
  const { createNameOrder } = await import('../../../src/server/artist-panel/name-order.js');
  const order = createNameOrder();
  const names = [{ name: 'A2' }, { name: 'A02' }, { name: 'A10' }];
  let fallback;
  process.env.PATH = '';
  try {
    fallback = await order(names);
    assert.deepEqual([...fallback].sort((a, b) => a - b), [0, 1, 2], '降级排序仍完整且唯一');
  } finally {
    process.env.PATH = savedPath;
  }
  const restored = await order(names);
  assert.deepEqual(restored, [1, 0, 2], '宿主恢复后同一实例重新按权威名称序排序');
  assert.deepEqual(restored, await createNameOrder()(names), '与同等输入的新实例同一口径');
});
