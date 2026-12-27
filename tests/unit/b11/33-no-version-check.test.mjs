import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const UPDATE_SYMBOLS = /checkUpdate|latestRelease|release\/latest|autoUpdate|electron-updater|app-update/i;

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

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq33-' });

test('B11-seq33 无正式版检查/提醒且保留健康面', async () => {
  const srv = getServer();

  for (const [method, routePath] of [
    ['GET', '/api/update'],
    ['POST', '/api/update'],
    ['GET', '/api/upgrade'],
    ['POST', '/api/upgrade'],
    ['GET', '/api/version-check'],
    ['POST', '/api/version-check'],
    ['GET', '/api/release'],
    ['GET', '/api/release/latest'],
    ['GET', '/api/check-update'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册更新检查/升级路由：${method} ${routePath}`);
  }

  for (const file of webFiles()) {
    const lines = stripComments(fs.readFileSync(file, 'utf8')).split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      assert.equal(UPDATE_SYMBOLS.test(lines[i]), false, `${path.relative(REPO_ROOT, file)}:${i + 1} 不得含版本检查符号`);
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  assert.deepEqual(
    Object.keys(deps).filter((name) => /updater|auto-update|update-check/i.test(name)),
    [],
    '无升级器依赖',
  );

  const prefs = await srv.request('GET', '/api/settings/preference-package');
  assert.equal(prefs.status, 200);
  assert.equal(UPDATE_SYMBOLS.test(JSON.stringify(prefs.body)), false, '偏好包不得含版本检查配置');

  const health = await srv.request('GET', '/api/health');
  assert.equal(health.status, 200, '保留运行健康端点');
  assert.deepEqual(health.body, { status: 'ok' });
  assert.equal(fs.existsSync(path.join(REPO_ROOT, 'src', 'web', 'dashboard')), true, '保留运行状态页');
});
