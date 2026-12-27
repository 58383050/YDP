import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { REPO_ROOT, resolveServerCommand } from '../../helpers/server-contract.mjs';
import { listenFree } from '../../integration/_listen.js';

const STRIP_ENV_KEYS = [
  'R275_DATA_DIR', 'R275_LIBRARY_ROOT', 'R275_PORT', 'R275_HOST',
  'R275_PLATFORM_BASE_URL', 'R275_CREDENTIAL_KEY', 'R275_E2E_WEB_ROOT',
  'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'all_proxy',
];

function cleanEnv(extraEnv) {
  const env = { ...process.env };
  for (const key of STRIP_ENV_KEYS) delete env[key];
  for (const [key, value] of Object.entries(extraEnv)) {
    if (value === undefined || value === null) delete env[key];
    else env[key] = String(value);
  }
  return env;
}

export async function startMainServer(root, options = {}) {
  const external = Boolean(process.env.R275_SERVER_BIN || process.env.R275_SERVER_CMD);
  const webRoot = path.resolve(process.env.R275_E2E_WEB_ROOT ?? path.join(REPO_ROOT, 'dist', 'web'));
  const defaultWebRoot = path.join(REPO_ROOT, 'dist', 'web');
  const needsIsolatedWeb = !external && webRoot !== defaultWebRoot;

  let cwd = REPO_ROOT;
  let cmd = resolveServerCommand();
  if (needsIsolatedWeb) {
    const srcTarget = path.join(root, 'src');
    if (!fs.existsSync(srcTarget)) fs.cpSync(path.join(REPO_ROOT, 'src'), srcTarget, { recursive: true });
    const modulesTarget = path.join(root, 'node_modules');
    if (!fs.existsSync(modulesTarget)) fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), modulesTarget, 'junction');
    fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
    const distWeb = path.join(root, 'dist', 'web');
    if (!fs.existsSync(distWeb)) fs.symlinkSync(webRoot, distWeb, 'junction');
    cwd = root;
    cmd = { command: process.execPath, args: ['src/server/main.js'] };
  }

  let port = options.port;
  if (!port) {
    const reserve = http.createServer();
    port = await listenFree(reserve);
    await new Promise((resolve) => reserve.close(resolve));
  }
  const baseUrl = `http://127.0.0.1:${port}`;
  const dataDir = options.dataDir ?? root;
  const libraryRoot = options.libraryRoot ?? path.join(root, 'library');
  fs.mkdirSync(dataDir, { recursive: true });

  const child = spawn(cmd.command, cmd.args, {
    cwd,
    env: cleanEnv({
      R275_DATA_DIR: dataDir,
      R275_LIBRARY_ROOT: libraryRoot,
      R275_PLATFORM_BASE_URL: options.platformBaseUrl ?? 'http://127.0.0.1:9',
      R275_PORT: String(port),
      ...options.env,
    }),
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = once(child, 'close');
  let log = '';
  child.stdout.on('data', (chunk) => { log += chunk; });
  child.stderr.on('data', (chunk) => { log += chunk; });
  const close = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      await fetch(`${baseUrl}/api/exit`, { method: 'POST' }).catch(() => {});
      const timer = setTimeout(() => {
        if (child.exitCode === null && child.signalCode === null) child.kill();
      }, 2000);
      await closed.finally(() => clearTimeout(timer));
    } else {
      await closed;
    }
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
    throw new Error('main server health check timed out');
  };
  try {
    await Promise.race([ready(), closed.then(([code]) => { throw new Error(`main server exited: ${code}`); })]);
    return { baseUrl, port, close, stdout: () => log };
  } catch (error) {
    await close().catch(() => {});
    throw new Error(`${error.message}\n${log}`, { cause: error });
  }
}
