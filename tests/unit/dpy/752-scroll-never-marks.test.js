import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createDpyRoutes } from '../../../src/server/dpy/routes.js';

// GM-040：标记只由右键明确设置；滚动/浏览不得构成第二条写面。
test('752 标记写入只有右键确认入口：路由仅 mark 一条，视图侧不写 marker', async () => {
  const routes = createDpyRoutes({ computation: { mark: () => ({ computationId: 1 }), resume: () => {} } });
  assert.equal(routes.length, 1);
  assert.equal(routes[0].method, 'POST');
  assert.equal(routes[0].path, '/api/waterfall/dpy/mark');
  const writer = await readFile(new URL('../../../src/server/dpy/repository.js', import.meta.url), 'utf8');
  assert.equal((writer.match(/INSERT INTO dpy_marker/g) ?? []).length, 1, 'marker 唯一写点＝settleTarget');
  const filter = await readFile(new URL('../../../src/server/waterfall/filter.js', import.meta.url), 'utf8');
  assert.equal(/INSERT INTO dpy_marker|UPDATE dpy_marker/.test(filter), false, '筛选/滚动路径不得写 marker');
});
