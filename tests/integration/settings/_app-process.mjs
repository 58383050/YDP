// 起一个真实的 main.js 进程（临时数据目录），用于验证组合根装配本身；播种经第二个库连接。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from '../../../src/server/db.js';
import { listenFree } from '../_listen.js';

const MAIN = fileURLToPath(new URL('../../../src/server/main.js', import.meta.url));

async function freePort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

export async function startApp(t, { prepare } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b10-app-'));
  const libraryRoot = path.join(dir, 'library');
  const port = await freePort();
  await prepare?.(libraryRoot, dir);
  const child = spawn(process.execPath, [MAIN], {
    env: {
      ...process.env,
      R275_DATA_DIR: dir,
      R275_LIBRARY_ROOT: libraryRoot,
      R275_PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exited = new Promise((resolve) => child.once('exit', resolve));
  let db = null;
  t.after(async () => {
    db?.close();
    child.kill();
    await exited;
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 50 });
  });
  let output = '';
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (chunk) => {
      output += chunk;
      if (output.includes('R275 访问地址')) resolve();
    });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.once('exit', (code) => reject(new Error(`app exited ${code}: ${output}`)));
  });
  db = openDatabase(path.join(dir, 'r275.db'));
  const baseUrl = `http://127.0.0.1:${port}`;
  const request = async (method, url, body) => {
    const response = await fetch(`${baseUrl}${url}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, body: await response.json() };
  };
  return { dir, db, baseUrl, request };
}
