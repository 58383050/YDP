// M3M4-FR-E01 反例取证（只读探针）：真实服务下 /api/dashboard/ports 各口 events 条数。
// 目的：证明施工一审 r1 所指「真实服务 8 口 events 全 0」——即原 if (eventCount > 1) 分支
// 从未执行；因此倒序义务必须搬到注入同形载荷的 spec 上执行（本仓无第二套夹具）。
// 不写产品代码，不改任何 src 文件；仅起一次独立进程、读一次投影、读一次 sqlite 计数。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { listenFree } from '../../../tests/integration/_listen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const MAIN = path.join(ROOT, 'src', 'server', 'main.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// listenFree 只借端口：拿到后立刻关掉监听，避免它自己撑住事件循环。
async function pickPort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((r) => probe.close(r));
  return port;
}

async function waitHealth(base, child, limitMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < limitMs) {
    if (child.exitCode != null || child.signalCode != null) {
      throw new Error(`server exited early: code=${child.exitCode} signal=${child.signalCode}`);
    }
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return;
    } catch {
      // 未就绪，继续轮询
    }
    await sleep(100);
  }
  throw new Error('server not healthy in time');
}

async function stop(child) {
  if (child.exitCode != null || child.signalCode != null) return;
  const exited = new Promise((r) => child.once('exit', r));
  child.kill('SIGTERM');
  const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
  await exited;
  clearTimeout(timer);
}

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-probe-'));
const port = await pickPort();
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, [MAIN], {
  cwd: ROOT,
  env: {
    ...process.env,
    R275_DATA_DIR: dataDir,
    R275_PORT: String(port),
    R275_LIBRARY_ROOT: path.join(dataDir, 'library'),
  },
  stdio: 'ignore',
});

try {
  await waitHealth(base, child);
  const res = await fetch(`${base}/api/dashboard/ports`);
  const body = await res.json();
  const rows = [...(body.pixiv ?? []), ...(body.other ?? [])];
  const perPort = rows.map((p) => `${p.port}:${(p.events ?? []).length}`);
  const total = rows.reduce((n, p) => n + (p.events ?? []).length, 0);
  console.log(`E01 真实服务 ports=${rows.length} eventsPerPort=[${perPort.join(',')}] totalEvents=${total}`);
  console.log(`E01 原 if (eventCount > 1) 分支可执行？ ${total > 1 ? '是' : '否（比较从未执行）'}`);
  const db = new DatabaseSync(path.join(dataDir, 'r275.db'));
  const n = db.prepare('SELECT COUNT(*) AS n FROM port_observation').get().n;
  db.close();
  console.log(`E01 port_observation 行数=${n}`);
} finally {
  await stop(child);
  fs.rmSync(dataDir, { recursive: true, force: true });
}

// 显式退出：探针是一次性只读取证，不留定时器/句柄。
process.exit(0);
