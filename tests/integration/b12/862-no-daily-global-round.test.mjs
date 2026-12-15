// B12 M1 F-03：PF-034 每日定时全局新轮已撤销，常规启动增量轮仍成立。
// 真启动组合根进程时钩住全局定时器与轮次库：只允许备份任务的 15 分钟周期，
// 断言不存在 24h 定时，且真实 crawl_round 从无到有一条 incremental。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { openDatabase } from '../../../src/server/db.js';
import { listenFree } from '../_listen.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const MAIN = path.join(ROOT, 'src', 'server', 'main.js');
const DAY_MS = 24 * 60 * 60 * 1000;

async function freePort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

test('862 启动只登记一次增量轮，不注册每日全局新一轮定时器', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-862-'));
  const port = await freePort();
  const child = spawn(process.execPath, ['--input-type=module', '-e', `
    const nativeInterval = globalThis.setInterval.bind(globalThis);
    const intervals = [];
    globalThis.setInterval = (fn, ms, ...args) => {
      intervals.push({ ms, name: fn.name, stack: new Error().stack });
      return nativeInterval(fn, ms, ...args);
    };
    await import(${JSON.stringify(pathToFileURL(MAIN).href)});
    await new Promise((resolve) => setTimeout(resolve, 800));
    process.stdout.write('INTERVALS=' + JSON.stringify(intervals) + '\\n');
    process.exit(0);
  `], {
    cwd: ROOT,
    env: {
      ...process.env,
      R275_DATA_DIR: dir,
      R275_LIBRARY_ROOT: path.join(dir, 'library'),
      R275_PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const exited = new Promise((resolve) => child.once('exit', resolve));
  t.after(async () => {
    if (child.exitCode == null) child.kill();
    await exited;
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  await exited;
  const marker = output.match(/INTERVALS=(\[.*\])\s*$/m);
  assert.ok(marker, `启动探针未输出定时器清单：${output}`);
  const intervals = JSON.parse(marker[1]);
  assert.equal(intervals.some((entry) => entry.ms >= DAY_MS), false, '启动链没有每日 24h 新一轮定时器');
  // 本义务只否定「每日全局新一轮」；启动链上的周期必须逐条登记来源：
  //   备份维护 15 分钟（backup/daily.js，既有）与停用账号探活小时节拍
  //（account-health/scheduler.js，146/150 的合法职责，非每日全局轮）。
  const ALLOWED = [/backup\/daily\.js/, /account-health\/scheduler\.js/];
  assert.equal(
    intervals.every((entry) => ALLOWED.some((pattern) => pattern.test(entry.stack))
      || (entry.name === 'onHttp2SendPing' && entry.ms === 60000
        && /undici[\\/]lib[\\/]dispatcher[\\/]client-h2\.js/.test(entry.stack))),
    true,
    '启动链的周期只来自备份维护、停用探活与 HTTP/2 连接保活',
  );
  const db = openDatabase(path.join(dir, 'r275.db'));
  const rounds = db.prepare('SELECT kind, COUNT(*) AS n FROM crawl_round GROUP BY kind').all()
    .map((row) => ({ kind: row.kind, n: row.n }));
  db.close();
  assert.deepEqual(rounds, [{ kind: 'incremental', n: 1 }], '启动登记一条常规增量轮，不多开全局新轮');
});
