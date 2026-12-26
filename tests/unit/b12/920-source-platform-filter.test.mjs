// 920 已展示图片来源平台筛选：瀑布流 HTTP 路由只筛选，不新增来源选择/添加入口。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-920-' });

test('920 已展示图片来源平台筛选：真实路由只筛选，不新增来源选择入口', async () => {
  const srv = getServer();
  const wf = await srv.request('GET', '/api/waterfall');
  assert.equal(wf.status, 200);

  for (const [method, urlPath] of [
    ['GET', '/api/waterfall/source-select'],
    ['POST', '/api/waterfall/source-select'],
    ['GET', '/api/waterfall/platform-select'],
    ['POST', '/api/waterfall/platform-select'],
    ['POST', '/api/waterfall/add-source'],
  ]) {
    const res = await srv.request(method, urlPath, method === 'POST' ? {} : undefined);
    assert.ok(res.status === 404 || res.status === 405, `禁止来源选择入口：${method} ${urlPath}`);
  }

  const control = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/ViewFilterControl.vue'), 'utf8');
  assert.match(control, /filter-mode/);
  assert.equal(/add-source|source-picker|platform-picker/i.test(control), false);
  const store = fs.readFileSync(path.join(REPO_ROOT, 'src/web/shell/store.js'), 'utf8');
  assert.match(store, /setWaterfallStrict|toggleResultsSource/);
});
