// 282（G-CAND-296 / S04-PG17=A）「退出再启动程序仍恢复上次保存的分栏比例」的真进程边界证据。
// 唯一做法：独立 R275_DATA_DIR＋独立端口起两次 `node src/server/main.js`（两次不同 PID），
// 第一次 PUT，进程结束后第二次 GET 同一接口读回同一值。不复用 page.reload()（只重载页面、
// 进程不变），不共用内存桩；读回的值只能来自磁盘上的 ui_pref（014）。
// 为什么两次用不同端口：Windows 上监听套接字关闭后同端口立即重绑可能短暂 EADDRINUSE，
// 端口不是本义务的变量，数据目录才是；同一 data dir 保证是同一「程序」的再次启动。
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { listenFree } from '../_listen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const MAIN = path.join(ROOT, 'src', 'server', 'main.js');
const KEY = 'task_split_ratio';

async function freePort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

// 起一个真实服务进程并等到 /api/health 可用；返回 base 与收尾函数。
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
  child.stdout.on('data', (b) => { log += b.toString(); });
  child.stderr.on('data', (b) => { log += b.toString(); });
  const base = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (child.exitCode != null) throw new Error(`服务进程提前退出（code=${child.exitCode}）：${log}`);
    try {
      if ((await fetch(`${base}/api/health`)).ok) return { child, base, log: () => log };
    } catch { /* 尚未就绪：继续等 */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error(`服务进程 30s 内未就绪：${log}`);
}

async function stopServer(child) {
  if (child.exitCode != null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill('SIGTERM');
  const timer = new Promise((resolve) => setTimeout(resolve, 5000));
  await Promise.race([exited, timer]);
  if (child.exitCode == null) child.kill('SIGKILL');
}

test('282 退出再启动程序：分栏比例跨进程恢复（同一 data dir，两次独立进程）', async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'r275-restart-'));
  t.after(() => { try { rmSync(dataDir, { recursive: true, force: true }); } catch { /* Windows 句柄延迟释放 */ } });

  const db = openDatabase(path.join(dataDir, 'r275.db'));
  migrate(db);
  const repository = createCrawlRepository(db);
  const artistId = createIdentityRepository(db).createArtist({ status: 'confirmed' });
  const now = Date.now();
  const round = repository.createRound({ kind: 'incremental', batchId: 'b3', startedAt: now });
  const task = repository.createTask({ roundId: round.id, artistId, tier: 1, scope: 'incremental', now });
  repository.updateTask(task.id, { status: 'done', updatedAt: now });
  for (const kind of ['failure', 'recovery']) {
    repository.appendTaskEvent({ taskId: task.id, ts: now, kind, detail: { source: 'P', chainId: 'c1' } });
  }
  repository.appendTaskEvent({ taskId: task.id, ts: now, kind: 'p_valid_detail',
    detail: { pid: '91', basic: true, pagesComplete: 3, pagesTotal: null } });
  repository.setRoundStatus(round.id, 'closed', { endedAt: now });
  db.close();

  async function readBusiness(base) {
    const paths = ['/dashboard/tasks', '/dashboard/tasks/' + task.id, '/dashboard/results',
      '/ui-prefs/task_split_ratio', '/artist-panel', '/review/items?status=open', '/notifications'];
    const responses = await Promise.all(paths.map(async endpoint => {
      const response = await fetch(base + '/api' + endpoint, { signal: AbortSignal.timeout(5000) });
      assert.equal(response.status, 200, endpoint);
      return response.json();
    }));
    const [list, detail] = responses;
    assert.equal(list.allTasks.find(row => row.id === task.id).status, 'done');
    assert.deepEqual(detail.events.map(e => e.kind), ['recovery', 'failure']);
    assert.deepEqual(detail.sourceProgress.find(s => s.key === 'P').pidPages,
      [{ pid: '91', complete: 3, total: null }]);
    return { task: detail.task, events: detail.events };
  }
  let persisted;
  // 第一次启动：写入用户拖动后的比例。
  const firstPort = await freePort();
  const first = await startServer({ dataDir, port: firstPort });
  let firstPid;
  try {
    firstPid = first.child.pid;
    persisted = await readBusiness(first.base);
    // 对照：全新数据目录下未设置＝null——证明后面读回的 0.42 不是默认值或硬编码。
    assert.equal((await (await fetch(`${first.base}/api/ui-prefs/${KEY}`)).json()).value, null, '未设置＝null');
    const put = await fetch(`${first.base}/api/ui-prefs/${KEY}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ value: '0.42' }),
    });
    assert.equal(put.status, 200, 'PUT 分栏比例');
    assert.equal((await (await fetch(`${first.base}/api/ui-prefs/${KEY}`)).json()).value, '0.42');
  } finally {
    await stopServer(first.child);
  }
  // 第一次进程必须真的结束（不是页面重载）：POSIX 下被信号结束时 exitCode 为 null、signalCode 有值。
  assert.ok(first.child.exitCode != null || first.child.signalCode != null, '第一次进程必须真的结束（不是页面重载）');

  // 第二次启动：全新进程、同一 data dir；只读 GET 必须仍是上次保存的比例。
  const secondPort = await freePort();
  const second = await startServer({ dataDir, port: secondPort });
  try {
    assert.notEqual(second.child.pid, firstPid, '必须是另一个进程');
    assert.deepEqual(await readBusiness(second.base), persisted);
    const got = await (await fetch(`${second.base}/api/ui-prefs/${KEY}`)).json();
    assert.equal(got.value, '0.42', '退出再启动程序后仍恢复上次保存的分栏比例');
  } finally {
    await stopServer(second.child);
  }
});
