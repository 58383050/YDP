// 80 / F-03：用户实际启动入口（启动R275.bat → node src/server/main.js）与 npm start 共用同一
// 真实解码准入。解码器缺失时不得进入支持 JXL 的正常运行态（不监听、不发就绪地址）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { admitJxlDecoder } from '../../../src/server/image/jxl-decoder.js';
import { listenFree } from '../_listen.js';

const MAIN = fileURLToPath(new URL('../../../src/server/main.js', import.meta.url));
const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

async function freePort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

// 起一个与桌面启动器同参数（临时库、回环基址、独立端口）的真实 main.js 进程；
// 结束时先停进程再删临时目录，避免数据库文件仍被占用。
async function launch(t, env) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-jxl-entry-'));
  const child = spawn(process.execPath, [MAIN], {
    env: { ...env, R275_DATA_DIR: dir, R275_LIBRARY_ROOT: path.join(dir, 'library'), R275_PORT: String(await freePort()) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const exited = new Promise((resolve) => child.once('exit', (code) => resolve(code)));
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
      await exited;
    }
    child.stdout?.destroy();
    child.stderr?.destroy();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  });
  return { child, exited, stdout: () => stdout, stderr: () => stderr };
}

function withoutKeys(keys, overrides) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (keys.includes(key.toUpperCase())) delete env[key];
  }
  return { ...env, ...overrides };
}

test('80 桌面入口在解码器缺失时拒绝进入正常运行态，不发就绪地址', async (t) => {
  const entry = await launch(t, withoutKeys(['PATH', 'R275_JXL_DECODER'], {
    PATH: 'C:\\Windows\\System32',
  }));
  const timer = setTimeout(() => entry.child.kill(), 20000);
  timer.unref();
  const code = await entry.exited;
  clearTimeout(timer);

  assert.notEqual(code, 0, '解码器缺失不得以成功码退出');
  assert.match(entry.stderr(), /JXL_DECODER_UNAVAILABLE command=\S+ reason=\S+/, '必须如实报出缺失');
  assert.doesNotMatch(entry.stdout(), /R275 访问地址/, '缺失时不得向桌面启动器发送就绪地址');
});

test('80 桌面入口在解码器可用时进入正常运行态并返回可访问地址', async (t) => {
  const capability = await admitJxlDecoder();
  assert.equal(capability.available, true, `本机缺少 JXL 解码器（reason=${capability.reason}）`);
  const entry = await launch(t, process.env);
  const timer = setTimeout(() => entry.child.kill(), 30000);
  timer.unref();
  let url = null;
  for (let i = 0; i < 300 && url === null; i += 1) {
    url = /R275 访问地址: (\S+)/.exec(entry.stdout())?.[1] ?? null;
    if (url === null) await new Promise((resolve) => setTimeout(resolve, 100));
  }
  clearTimeout(timer);
  assert.ok(url, `可用时桌面入口必须进入正常运行态：${entry.stderr()}`);

  const res = await fetch(url);
  assert.equal(res.status, 200);
  await res.arrayBuffer();
});

// F-03：npm start 与桌面入口共用同一准入，不得在数据库引导之前被预检截断；
// 库损坏时仍须进入恢复模式（seq 773 的用户恢复路径），缺失解码器只在正常态拒绝。
test('80 npm start 在解码器缺失时仍能进入数据库恢复模式', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-jxl-npm-'));
  fs.writeFileSync(path.join(dir, 'r275.db'), Buffer.from('this is not a sqlite database'));
  const port = await freePort();
  const nodeDir = path.dirname(process.execPath);
  const env = withoutKeys(['PATH', 'R275_JXL_DECODER', 'R275_DATA_DIR', 'R275_LIBRARY_ROOT', 'R275_PORT'], {
    PATH: `${nodeDir};C:\\Windows\\System32`,
    R275_DATA_DIR: dir,
    R275_LIBRARY_ROOT: path.join(dir, 'library'),
    R275_PORT: String(port),
  });
  const child = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['start', '--silent'], {
    cwd: ROOT,
    env,
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const exited = new Promise((resolve) => child.once('exit', (code) => resolve(code)));
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      // npm 经 shell 启动，脚本自身还会派生 main.js：整棵树一起收，避免残留进程持有管道让测试进程退不出。
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
      else child.kill('SIGKILL');
      await exited;
    }
    child.stdout?.destroy();
    child.stderr?.destroy();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  });

  const timer = setTimeout(() => child.kill(), 60000);
  timer.unref();
  let url = null;
  for (let i = 0; i < 600 && url === null; i += 1) {
    url = /R275 恢复模式访问地址: (\S+)/.exec(stdout)?.[1] ?? null;
    if (url === null) await new Promise((resolve) => setTimeout(resolve, 100));
  }
  clearTimeout(timer);

  assert.ok(url, `npm start 必须进入数据库恢复模式：stdout=${stdout} stderr=${stderr}`);
  assert.doesNotMatch(stderr, /JXL_DECODER_UNAVAILABLE/, '恢复模式不得被 JXL 预检截断');
  const res = await fetch(`${url}api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'db_corrupt');
  assert.equal(child.exitCode, null, '恢复模式服务须保持运行');
});
