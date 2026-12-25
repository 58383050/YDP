import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const COMPARE_TOOL = /(?:image|version)[-_ ]?(?:compare|diff)|side[-_ ]?by[-_ ]?side|flicker|blink|compare[-_ ]?(opacity|offset|align|shift)|\u56fe\u7247\u7248\u672c\u5bf9\u7167|\u53e0\u56fe|\u5e76\u6392\u5bf9\u6bd4|\u95ea\u70c1\u5207\u6362/;

function webFiles(dir = path.join(REPO_ROOT, 'src', 'web')) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...webFiles(full));
    else if (/\.(js|mjs|vue)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq1093-' });

test('B11-seq1093 无独立版本对照工具，保留审核查看与备份只读比对路径', async () => {
  for (const file of webFiles()) {
    const text = stripComments(fs.readFileSync(file, 'utf8'));
    assert.equal(COMPARE_TOOL.test(text), false, `${path.relative(REPO_ROOT, file)} 不得重建版本对照工具`);
  }

  const toolbar = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'waterfall', 'PreviewToolbar.vue'), 'utf8');
  assert.match(toolbar, /data-testid="preview-rotate"/);
  assert.match(toolbar, /data-testid="preview-close"/);
  assert.match(toolbar, /data-testid="preview-tags"/);

  const srv = getServer();

  for (const [method, routePath] of [
    ['GET', '/api/compare'],
    ['POST', '/api/compare'],
    ['GET', '/api/version-compare'],
    ['GET', '/api/image-diff'],
    ['GET', '/api/waterfall/compare'],
    ['POST', '/api/works/compare'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册独立对比页/对照工具路由：${method} ${routePath}`);
  }

  const backupDiff = await srv.request('POST', '/api/backup/diff', {});
  assert.notEqual(backupDiff.status, 404, '备份只读比对端点 /api/backup/diff 应保持注册');

  const reviewList = await srv.request('GET', '/api/review/items');
  assert.equal(reviewList.status, 200, '审核查看端点 /api/review/items 可用');
  assert.ok(Array.isArray(reviewList.body.items), '审核列表返回 items 数组');

  const missingDecision = await srv.request('POST', '/api/review/items/999999/decision', { verdict: 'accept' });
  assert.equal(missingDecision.status, 404, '不存在的审核条目应返回 404 业务错误');
  assert.notEqual(missingDecision.body?.error, 'not_found', '应进入审核裁决处理路径而非未匹配路由');
});
