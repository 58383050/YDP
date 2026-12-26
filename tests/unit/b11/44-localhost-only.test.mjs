import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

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

// 传入 R275_HOST=0.0.0.0 以验证真实进程忽略外部 host 覆盖，恒绑定回环地址 127.0.0.1。
const getServer = createSharedServer(before, after, {
  prefix: 'r275-b11-seq44-',
  env: { R275_HOST: '0.0.0.0' },
});

test('B11-seq44 仅回环监听且无手机只读入口', async () => {
  const srv = getServer();

  const announced = new URL(srv.announcedUrl);
  assert.equal(announced.hostname, '127.0.0.1', '宿主绑定恒为回环 127.0.0.1，忽略 R275_HOST=0.0.0.0');
  assert.equal(srv.stdout.includes('0.0.0.0'), false, '启动输出不得暴露 0.0.0.0 监听地址');

  const health = await srv.request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok' });

  for (const routePath of [
    '/api/lan',
    '/api/lan/status',
    '/api/mobile',
    '/api/mobile/waterfall',
    '/api/remote',
    '/api/share',
    '/api/phone',
  ]) {
    const res = await srv.request('GET', routePath);
    assert.equal(res.status, 404, `不得注册局域网/手机/分享路由：${routePath}`);
  }

  for (const file of webFiles()) {
    const lines = stripComments(fs.readFileSync(file, 'utf8')).split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      assert.equal(/['"]0\.0\.0\.0['"]/.test(lines[i]), false, `${path.relative(REPO_ROOT, file)}:${i + 1} 不得含 0.0.0.0 监听字面`);
    }
  }

  const libStatus = await srv.request('GET', '/api/library/status');
  assert.equal(libStatus.status, 200);
  assert.equal(typeof libStatus.body?.status?.root, 'string', '保留本机图库根');
  assert.equal(typeof libStatus.body?.status?.backupDir, 'string', '保留备份目录');
});
