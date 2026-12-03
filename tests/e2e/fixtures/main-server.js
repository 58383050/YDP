import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { listenFree } from '../../integration/_listen.js';

export async function startMainServer(root) {
  fs.cpSync(path.resolve('src'), path.join(root, 'src'), { recursive: true });
  fs.symlinkSync(path.resolve('node_modules'), path.join(root, 'node_modules'), 'junction');
  fs.mkdirSync(path.join(root, 'dist'));
  fs.symlinkSync(path.resolve(process.env.R275_E2E_WEB_ROOT ?? 'dist/web'), path.join(root, 'dist/web'), 'junction');

  const reserve = http.createServer();
  const port = await listenFree(reserve);
  await new Promise((resolve) => reserve.close(resolve));
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['src/server/main.js'], {
    cwd: root,
    env: {
      ...process.env,
      R275_DATA_DIR: root,
      R275_LIBRARY_ROOT: path.join(root, 'library'),
      R275_PLATFORM_BASE_URL: 'http://127.0.0.1:9',
      R275_PORT: String(port),
    },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = once(child, 'close');
  let log = '';
  child.stdout.on('data', (chunk) => { log += chunk; });
  child.stderr.on('data', (chunk) => { log += chunk; });
  const close = async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await closed;
  };
  const ready = async () => {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline && child.exitCode === null && child.signalCode === null) {
      try {
        if ((await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(1000) })).ok) return;
      } catch {
        // The isolated server may still be starting.
      }
      await delay(100);
    }
    throw new Error('main.js health check timed out');
  };
  try {
    await Promise.race([ready(), closed.then(([code]) => { throw new Error(`main.js exited: ${code}`); })]);
    return { baseUrl, close };
  } catch (error) {
    await close().catch(() => {});
    throw new Error(`${error.message}\n${log}`, { cause: error });
  }
}
