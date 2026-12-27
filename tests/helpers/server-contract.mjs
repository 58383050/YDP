// 通用黑盒进程/HTTP/SSE/SQLite 契约测试夹具（零 src/server/*.js 内部导入）。
// 默认启动 Node 后端 src/server/main.js；未来切换 Rust 后端时只需设置
// R275_SERVER_BIN（可执行文件路径）或 R275_SERVER_CMD（JSON 数组命令）。
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DEFAULT_ENTRY = path.join(REPO_ROOT, 'src', 'server', 'main.js');
const STRIP_ENV_KEYS = [
  'R275_DATA_DIR', 'R275_LIBRARY_ROOT', 'R275_PORT', 'R275_HOST',
  'R275_PLATFORM_BASE_URL', 'R275_CREDENTIAL_KEY', 'R275_E2E_WEB_ROOT',
  'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'all_proxy',
];

export function resolveServerCommand(args = []) {
  if (process.env.R275_SERVER_CMD) {
    const parsed = JSON.parse(process.env.R275_SERVER_CMD);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('R275_SERVER_CMD must be a non-empty JSON string array');
    }
    return { command: String(parsed[0]), args: [...parsed.slice(1).map(String), ...args] };
  }
  if (process.env.R275_SERVER_BIN) {
    return { command: process.env.R275_SERVER_BIN, args: [...args] };
  }
  return { command: process.execPath, args: [DEFAULT_ENTRY, ...args] };
}

function cleanBaseEnv(extraEnv = {}) {
  const env = { ...process.env };
  for (const key of STRIP_ENV_KEYS) delete env[key];
  for (const [key, value] of Object.entries(extraEnv)) {
    if (value === undefined || value === null) delete env[key];
    else env[key] = String(value);
  }
  return env;
}

const FETCH_BAD_PORTS = new Set([
  1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95, 101, 102,
  103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161, 179, 389, 427, 465,
  512, 513, 514, 515, 526, 530, 531, 532, 540, 548, 554, 556, 563, 587, 601, 636, 989, 990, 993,
  995, 1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668,
  6669, 6697, 10080,
]);

export async function findFreePort() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const probe = http.createServer();
    await new Promise((resolve, reject) => {
      probe.once('error', reject);
      probe.listen(0, '127.0.0.1', resolve);
    });
    const { port } = probe.address();
    await new Promise((resolve) => probe.close(resolve));
    if (!FETCH_BAD_PORTS.has(port)) return port;
  }
  throw new Error('Unable to allocate a non-blocked ephemeral port');
}

export async function startMockHttp(t, handler) {
  const server = http.createServer(handler);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const close = async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(() => resolve()));
  };
  t?.after?.(close);
  return { server, port, baseUrl, close };
}

export function rawHttpRequest(baseUrl, { method = 'GET', path: rawPath = '/', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(baseUrl);
    const req = http.request(
      { host: url.hostname, port: url.port, method, path: rawPath, headers },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const text = buffer.toString('utf8');
          let json = null;
          try { json = JSON.parse(text); } catch { /* non-json */ }
          resolve({ status: res.statusCode, headers: res.headers, buffer, text, body: json });
        });
      },
    );
    req.on('error', reject);
    if (body !== null && body !== undefined) req.write(body);
    req.end();
  });
}

function createSseClient(baseUrl, urlPath = '/api/artist-panel/stream') {
  const url = new URL(urlPath, baseUrl);
  const events = [];
  const waiters = [];
  let req = null;
  let res = null;
  let closed = false;

  const ready = new Promise((resolve, reject) => {
    req = http.request(
      { host: url.hostname, port: url.port, path: `${url.pathname}${url.search}`, method: 'GET', headers: { accept: 'text/event-stream' } },
      (response) => {
        res = response;
        if (response.statusCode !== 200) {
          reject(new Error(`SSE status ${response.statusCode}`));
          return;
        }
        let buf = '';
        let curEvent = 'message';
        let curData = [];
        response.setEncoding('utf8');
        response.on('data', (chunk) => {
          buf += chunk;
          const lines = buf.split(/\r?\n/);
          buf = lines.pop() ?? '';
          for (const line of lines) {
            if (line === '') {
              if (curData.length > 0) {
                const raw = curData.join('\n');
                let data = raw;
                try { data = JSON.parse(raw); } catch { /* text */ }
                const item = { event: curEvent, data, raw };
                events.push(item);
                for (let i = waiters.length - 1; i >= 0; i -= 1) {
                  if (waiters[i].predicate(item)) {
                    const w = waiters.splice(i, 1)[0];
                    clearTimeout(w.timer);
                    w.resolve(item);
                  }
                }
              }
              curEvent = 'message';
              curData = [];
            } else if (line.startsWith('event:')) {
              curEvent = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              curData.push(line.slice(5).trim());
            }
          }
        });
        resolve();
      },
    );
    req.on('error', (err) => { if (!closed) reject(err); });
    req.end();
  });

  const waitEvent = (predicate, timeoutMs = 5000) => {
    const existing = events.find(predicate);
    if (existing) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = waiters.findIndex((w) => w.resolve === resolve);
        if (idx >= 0) waiters.splice(idx, 1);
        reject(new Error(`SSE waitEvent timeout (${timeoutMs}ms), received=${events.length}`));
      }, timeoutMs);
      waiters.push({ predicate, resolve, reject, timer });
    });
  };

  const close = () => {
    closed = true;
    for (const w of waiters.splice(0)) clearTimeout(w.timer);
    res?.destroy();
    req?.destroy();
  };

  return ready.then(() => ({ events, waitEvent, close }));
}

export async function startServer(t, options = {}) {
  const {
    prefix = 'r275-contract-',
    dir: existingDir = null,
    createLibraryRoot = true,
    port: requestedPort = 0,
    args = [],
    env: extraEnv = {},
    prepare = null,
    waitForReady = true,
    waitForHealth = true,
    readyTimeoutMs = 15000,
    cwd = REPO_ROOT,
  } = options;

  const ownDir = !existingDir;
  const dir = existingDir ?? fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const dataDir = options.dataDir ?? path.join(dir, 'data');
  const libraryRoot = options.libraryRoot ?? path.join(dir, 'library');
  const dbFile = path.join(dataDir, 'r275.db');
  fs.mkdirSync(dataDir, { recursive: true });
  if (createLibraryRoot) fs.mkdirSync(libraryRoot, { recursive: true });

  await prepare?.({ dir, dataDir, libraryRoot, dbFile });

  const openDbs = new Set();
  const openSses = new Set();
  let child = null;
  let exited = Promise.resolve(0);
  let exitCode = null;
  let exitSignal = null;
  let stdout = '';
  let stderr = '';
  let baseUrl = '';
  let announcedUrl = '';
  let boundPort = requestedPort;

  const closeHandles = () => {
    for (const sse of openSses) { try { sse.close(); } catch { /* ignore */ } }
    openSses.clear();
    for (const db of openDbs) { try { db.close(); } catch { /* ignore */ } }
    openDbs.clear();
  };

  const killProcessTree = (target) => {
    if (process.platform === 'win32' && target.pid) {
      spawnSync('taskkill', ['/PID', String(target.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    }
    if (target.exitCode === null && target.signalCode === null) {
      try { target.kill(); } catch { /* ignore */ }
    }
  };

  const stopProcess = async () => {
    closeHandles();
    const target = child;
    const waitExit = exited;
    if (!target || target.exitCode !== null || target.signalCode !== null) {
      await waitExit.catch(() => {});
      target?.stdout?.destroy();
      target?.stderr?.destroy();
      return { code: exitCode, signal: exitSignal };
    }
    killProcessTree(target);
    let timer = null;
    await Promise.race([
      waitExit,
      new Promise((resolve) => {
        timer = setTimeout(() => {
          if (target.exitCode === null && target.signalCode === null) {
            try { target.kill('SIGKILL'); } catch { /* ignore */ }
          }
          resolve();
        }, 3000);
        timer.unref?.();
      }),
    ]);
    if (timer) clearTimeout(timer);
    await waitExit.catch(() => {});
    target.stdout?.destroy();
    target.stderr?.destroy();
    return { code: exitCode, signal: exitSignal };
  };

  const spawnProcess = async (overrideOpts = {}) => {
    const rawPort = overrideOpts.port ?? requestedPort;
    const runPort = rawPort === 0 ? await findFreePort() : rawPort;
    const runArgs = overrideOpts.args ?? args;
    const runEnv = cleanBaseEnv({
      R275_DATA_DIR: dataDir,
      R275_LIBRARY_ROOT: libraryRoot,
      R275_PORT: String(runPort),
      ...extraEnv,
      ...(overrideOpts.env ?? {}),
    });
    const cmd = resolveServerCommand(runArgs);
    stdout = '';
    stderr = '';
    exitCode = null;
    exitSignal = null;
    announcedUrl = '';
    baseUrl = '';

    child = spawn(cmd.command, cmd.args, { cwd, env: runEnv, stdio: ['ignore', 'pipe', 'pipe'] });
    exited = new Promise((resolve) => {
      child.once('exit', (code, signal) => {
        exitCode = code;
        exitSignal = signal;
        resolve({ code, signal });
      });
    });

    const wantReady = overrideOpts.waitForReady ?? waitForReady;
    const wantHealth = overrideOpts.waitForHealth ?? waitForHealth;

    if (!wantReady) {
      child.stdout.on('data', (chunk) => { stdout += chunk.toString('utf8'); });
      child.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
      return;
    }

    await new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error(`Server start timeout (${readyTimeoutMs}ms)\nstdout:\n${stdout}\nstderr:\n${stderr}`));
      }, readyTimeoutMs);
      const finish = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err) reject(err);
        else resolve();
      };
      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString('utf8');
        if (!announcedUrl) {
          const match = /R275 访问地址:\s*(http:\/\/[^\s]+)/.exec(stdout);
          if (match) {
            announcedUrl = match[1];
            const parsed = new URL(announcedUrl);
            boundPort = Number(parsed.port);
            baseUrl = parsed.origin;
            finish();
          }
        }
      });
      child.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
      child.once('error', (err) => finish(err));
      child.once('exit', (code, signal) => {
        finish(new Error(`Server exited early code=${code} signal=${signal}\nstdout:\n${stdout}\nstderr:\n${stderr}`));
      });
    });

    if (wantHealth) {
      const deadline = Date.now() + readyTimeoutMs;
      let lastErr = null;
      while (Date.now() < deadline) {
        if (child.exitCode !== null || child.signalCode !== null) {
          throw new Error(`Server exited during health check code=${child.exitCode} signal=${child.signalCode}\nstdout:\n${stdout}\nstderr:\n${stderr}`);
        }
        try {
          const res = await fetch(`${baseUrl}/api/health`);
          const text = await res.text().catch(() => '');
          if (res.ok) {
            lastErr = null;
            break;
          }
          lastErr = new Error(`Health check failed status=${res.status}: ${text}`);
        } catch (err) {
          lastErr = err;
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      if (lastErr) throw lastErr;
    }
  };

  let cleaned = false;
  const cleanup = async () => {
    if (cleaned) return;
    cleaned = true;
    await stopProcess();
    if (ownDir) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    }
  };

  t?.after?.(cleanup);

  try {
    await spawnProcess();
  } catch (err) {
    await cleanup();
    throw err;
  }

  const request = async (method, urlPath, body, extraHeaders = {}) => {
    const headers = { ...extraHeaders };
    let payload;
    if (body !== undefined && body !== null) {
      if (Buffer.isBuffer(body) || typeof body === 'string') {
        payload = body;
      } else {
        headers['content-type'] ??= 'application/json';
        payload = JSON.stringify(body);
      }
    }
    const res = await fetch(`${baseUrl}${urlPath}`, { method, headers, body: payload });
    const buf = Buffer.from(await res.arrayBuffer());
    const text = buf.toString('utf8');
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, ok: res.ok, headers: res.headers, body: parsed, text, buffer: buf };
  };

  const openDb = ({ readOnly = false } = {}) => {
    const db = new DatabaseSync(dbFile, { readOnly });
    if (!readOnly) db.exec('PRAGMA busy_timeout = 5000');
    openDbs.add(db);
    return db;
  };

  const openSse = async (urlPath = '/api/artist-panel/stream') => {
    const sse = await createSseClient(baseUrl, urlPath);
    openSses.add(sse);
    return sse;
  };

  const restart = async (overrideOpts = {}) => {
    await stopProcess();
    await spawnProcess(overrideOpts);
    return ctx;
  };

  const ctx = {
    get baseUrl() { return baseUrl; },
    get announcedUrl() { return announcedUrl; },
    get port() { return boundPort; },
    get child() { return child; },
    get stdout() { return stdout; },
    get stderr() { return stderr; },
    get exited() { return exited; },
    dir,
    dataDir,
    libraryRoot,
    dbFile,
    request,
    rawRequest: (opts) => rawHttpRequest(baseUrl, opts),
    openDb,
    openSse,
    restart,
    stop: stopProcess,
    cleanup,
  };
  return ctx;
}

export function createSharedServer(before, after, options = {}) {
  let instance = null;
  before(async () => {
    instance = await startServer(null, options);
  });
  after(async () => {
    if (instance) await instance.cleanup();
    instance = null;
  });
  return () => {
    if (!instance) throw new Error('Shared server has not started yet');
    return instance;
  };
}
