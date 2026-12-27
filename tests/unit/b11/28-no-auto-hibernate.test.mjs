import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, startServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const POWER_SYMBOLS = /SetThreadExecutionState|powercfg|shutdown\s+\/|rundll32|powerSaveBlocker|hibernate|sleep/i;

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

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq28-' });

test('B11-seq28 无自动休眠路由、偏好项或前端/脚本电源调用', async () => {
  const srv = getServer();

  for (const file of webFiles()) {
    const lines = stripComments(fs.readFileSync(file, 'utf8')).split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      assert.equal(POWER_SYMBOLS.test(lines[i]), false, `${path.relative(REPO_ROOT, file)}:${i + 1} 不得含电源/休眠调用`);
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const scripts = pkg.scripts ?? {};
  assert.deepEqual(
    Object.entries(scripts).filter(([, cmd]) => POWER_SYMBOLS.test(String(cmd))),
    [],
    '脚本不得含电源/休眠调用',
  );

  for (const [method, routePath] of [
    ['POST', '/api/system/hibernate'],
    ['POST', '/api/system/sleep'],
    ['POST', '/api/power/hibernate'],
    ['POST', '/api/power/sleep'],
    ['POST', '/api/shutdown'],
    ['GET', '/api/system/power'],
  ]) {
    const res = await srv.request(method, routePath, method === 'POST' ? {} : undefined);
    assert.equal(res.status, 404, `不得注册电源/休眠端点：${method} ${routePath}`);
  }

  const prefs = await srv.request('GET', '/api/settings/preference-package');
  assert.equal(prefs.status, 200);
  assert.equal(POWER_SYMBOLS.test(JSON.stringify(prefs.body)), false, '偏好包不得含电源/休眠项');

  const health = await srv.request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok' });
});

test('B11-seq28 保留显式安全退出端点 /api/exit 并正常退出进程', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-b11-seq28-exit-' });
  const exitRes = await srv.request('POST', '/api/exit', {});
  assert.equal(exitRes.status, 200, '保留安全退出端点');
  assert.deepEqual(exitRes.body, { ok: true });
  const { code } = await srv.exited;
  assert.equal(code, 0, '显式退出后进程应正常以退出码 0 结束');
});
