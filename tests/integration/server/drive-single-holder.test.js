// B05 M5 整改 r10-b05：相似轮驱动只有一个持有处——相似域实例。
// 缺陷（二审全量 r3）：main.js 用模块级 `let similarityDrive` 承接 drive，再由 services 另传一次，
// 同一引用两个持有处＋一个未登记模块级可变变量（最高要求 2「状态纪律」）。
// 判定分两段：
//   ① 装配面（源码事实）：无模块级可变 drive 变量；关轮、启动恢复、HTTP 装配三处都读
//      `similarityDomain.drive` 同一字段（同一实例，无副本）；
//   ② 真进程面：改线后主进程仍能启动（端点 200）、关轮/退出端点 200 且进程正常结束。
// 为什么身份用源码断言而非运行期探针：coverProvider 属 @B06 未就位，生产装配的 drive
// 方法全部是 runner==null 的空转（similarity/drive.js:9/16/21），运行期无法从外部区分两个
// 副本——可区分的事实只有「谁持有它」，故按派单允许的真实进程级证据补②。
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listenFree } from '../_listen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const MAIN = path.join(ROOT, 'src', 'server', 'main.js');
const STARTUP_JOBS = path.join(ROOT, 'src', 'server', 'wiring', 'startup-jobs.js');

test('r10-b05 相似轮驱动只有一个持有处：组合实例字段，无模块级可变副本', async () => {
  const main = await readFile(MAIN, 'utf8');
  const startupJobs = await readFile(STARTUP_JOBS, 'utf8');

  assert.doesNotMatch(main, /^\s*(?:let|var)\s+similarityDrive\b/m, '不得有模块级可变 drive 变量');
  assert.doesNotMatch(main, /^\s*similarityDrive\s*=(?!=)/m, '不得向模块级变量回填 drive');

  // 三处消费点都取自组合实例的同一字段（同一对象，各自不持副本）。
  assert.match(main, /onRoundClosed: \(roundId\) => similarityDomain\.drive\.onRoundClosed\(roundId\)/, '关轮读组合实例');
  assert.match(startupJobs, /\.then\(\(\) => similarityDomain\.drive\.resume\(\)\)/, '启动恢复读组合实例');
  assert.match(main, /similarityDrive: similarityDomain\.drive,/, 'HTTP 装配读组合实例');

  // 全文件只剩 services 的协议键 `similarityDrive`（routes.js 的解构名），无第二个持有处。
  assert.equal(main.match(/similarityDrive/g).length, 1);

  // 构造序：关轮回调引用的相似域必须先于 createRounds 装配（惰性闭包也不得引用未声明的域）。
  assert.ok(
    main.indexOf('createSimilarityDomain(') < main.indexOf('const crawlRounds = createRounds('),
    '相似域先于轮次装配',
  );
});

async function freePort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

async function startServer({ dataDir, port }) {
  const child = spawn(process.execPath, [MAIN], {
    cwd: ROOT,
    env: {
      ...process.env,
      R275_DATA_DIR: dataDir,
      R275_PORT: String(port),
      R275_LIBRARY_ROOT: path.join(dataDir, 'library'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (b) => {
    log += b.toString();
  });
  child.stderr.on('data', (b) => {
    log += b.toString();
  });
  const base = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (child.exitCode != null) throw new Error(`服务进程提前退出（code=${child.exitCode}）：${log}`);
    try {
      if ((await fetch(`${base}/api/health`)).ok) return { child, base, log: () => log };
    } catch {
      /* 尚未就绪：继续等 */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error(`服务进程 30s 内未就绪：${log}`);
}

// /api/exit 的响应先写回、finish 后才退出进程（lifecycle/routes.js）；全量套件负载下这段
// 排空可能超过数秒，故按「等它自己退出」判，只有超时才强杀——强杀不计入结论。
async function waitForExit(child, ms) {
  if (child.exitCode != null || child.signalCode != null) return child.exitCode ?? child.signalCode;
  const exited = new Promise((resolve) => child.once('exit', (code, signal) => resolve(code ?? signal)));
  const timer = new Promise((resolve) => setTimeout(() => resolve('timeout'), ms));
  const result = await Promise.race([exited, timer]);
  if (result === 'timeout') child.kill('SIGKILL');
  return result;
}

test('r10-b05 改线后主进程真跑：启动→读瀑布流→关轮/退出端点，进程正常结束', async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'r275-drive-'));
  t.after(() => {
    try {
      rmSync(dataDir, { recursive: true, force: true });
    } catch {
      /* Windows 句柄延迟释放 */
    }
  });
  const server = await startServer({ dataDir, port: await freePort() });
  t.after(() => server.child.kill('SIGKILL'));

  const health = await fetch(`${server.base}/api/health`);
  assert.equal(health.status, 200, '启动后端点 200');
  assert.deepEqual(await health.json(), { status: 'ok' });

  // 进页驱动挂在瀑布流首次加载上（waterfall/routes.js:30 调 drive.onEntry）。
  const view = await fetch(`${server.base}/api/waterfall`);
  assert.equal(view.status, 200, '瀑布流读面可用（drive.onEntry 已接线）');
  const body = await view.json();
  assert.ok(body.viewId, '返回浏览文档');

  const exit = await fetch(`${server.base}/api/exit`, { method: 'POST' });
  assert.equal(exit.status, 200, '关轮/退出端点 200');
  assert.deepEqual(await exit.json(), { ok: true });
  const ended = await waitForExit(server.child, 20000);
  assert.equal(ended, 0, `退出后进程自行正常结束（实际 ${ended}）：${server.log()}`);
});
