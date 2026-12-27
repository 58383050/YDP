import fs from 'node:fs';
import path from 'node:path';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';

const compress = promisify(gzip);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function matchRoute(pattern, pathname) {
  const p = pattern.split('/').filter(Boolean);
  const s = pathname.split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i += 1) {
    if (p[i].startsWith(':')) {
      params[p[i].slice(1)] = decodeURIComponent(s[i]);
    } else if (p[i] !== s[i]) {
      return null;
    }
  }
  return params;
}

async function sendJson(res, status, payload, encoding) {
  if (res.destroyed || res.writableEnded) return;
  let body = JSON.stringify(payload);
  if (encoding !== undefined && body.length >= 4096) {
    res.setHeader('Vary', 'Accept-Encoding');
    if (encoding.split(',').some(item => /^\s*gzip\s*(?:;\s*q=(?:1(?:\.0*)?|0?\.\d*[1-9]\d*))?\s*$/i.test(item))) {
      body = await compress(body, { level: 1 });
      res.setHeader('Content-Encoding', 'gzip');
    }
  }
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendStatic(res, staticRoot, pathname) {
  const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
  const filePath = path.resolve(staticRoot, rel);
  if (filePath !== staticRoot && !filePath.startsWith(staticRoot + path.sep)) {
    sendJson(res, 400, { error: 'bad_path' });
    return;
  }
  let stat = null;
  try {
    stat = fs.statSync(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') throw err;
    /* ENOENT/ENOTDIR fall through to 404 */
  }
  if (!stat || !stat.isFile()) {
    sendJson(res, 404, { error: 'not_found' });
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Content-Length': stat.size,
  });
  fs.createReadStream(filePath).pipe(res);
}

function readBody(req) {
  if (req.destroyed) return Promise.reject(Object.assign(new Error('request_aborted'), { status: 400 }));
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        const err = new Error('payload_too_large');
        err.status = 413;
        req.destroy();
        done(reject, err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => done(resolve, Buffer.concat(chunks).toString('utf8')));
    req.on('error', (err) => done(reject, err));
    req.on('close', () => {
      if (!req.complete) done(reject, Object.assign(new Error('request_aborted'), { status: 400 }));
    });
  });
}

export function createHandler({ routes, staticRoot, diagnostics = null }) {
  // 在途 /api 请求计数（B05 M3 seq 109）：入口 +1、finally −1，唯一读者＝POST /api/exit 的
  // 排空判定（只读 inflight()）。静态资源不计：sendStatic 的 pipe 在 handler 返回后仍在写，
  // 但退出时截断静态流不造成数据损失（本应用自带 bundle），把 pipe 纳入计数会牵动体积。
  let inflight = 0;
  async function handle(req, res) {
    const isApi = typeof req.url === 'string' && req.url.startsWith('/api');
    if (isApi) inflight += 1;
    let finishDiagnostic = null;
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? '127.0.0.1'}`);
      finishDiagnostic = diagnostics?.requestStart(req.method, url.pathname);
      const execute = async () => {
        res.setHeader('Content-Security-Policy', "connect-src 'self'");
        if (url.pathname.startsWith('/api')) {
          let body = null;
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            const raw = await readBody(req);
            if (raw) {
              try {
                body = JSON.parse(raw);
              } catch (err) {
                sendJson(res, 400, { error: 'invalid_json' });
                return;
              }
            }
          }
          for (const route of routes) {
            if (route.method !== req.method) continue;
            const params = matchRoute(route.path, url.pathname);
            if (params === null) continue;
            try {
              const value = await route.handler({ params, query: url.searchParams, req, res, body });
              // raw 路由（如 §5.1 SSE /artist-panel/stream）：响应由 handler 自管
              // （stream.subscribe 写头并保持长连），不走 sendJson，也不在此结束连接。
              if (!route.raw) await sendJson(res, 200, value, route.compress ? req.headers['accept-encoding'] ?? '' : undefined);
            } catch (err) {
              // err.payload＝错误体需带原因/分类字段时由抛出方给出（如预览端点 reason／outcome）；
              // 未给出时沿用既有「error＝message」形态。
              sendJson(res, err.status ?? 500, err.payload ?? { error: err.message ?? 'internal' });
            }
            return;
          }
          sendJson(res, 404, { error: 'not_found' });
          return;
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          sendJson(res, 405, { error: 'method_not_allowed' });
          return;
        }
        sendStatic(res, staticRoot, url.pathname);
      };
      await (diagnostics?.runInContext
        ? diagnostics.runInContext({ kind: 'http', method: req.method, pathname: url.pathname }, execute)
        : execute());
    } catch (err) {
      sendJson(res, err.status ?? 500, { error: err.message ?? 'internal' });
    } finally {
      finishDiagnostic?.(res.statusCode);
      if (isApi) inflight -= 1;
    }
  }
  // 只读口：唯一消费方＝lifecycle/routes.js 的排空等待（不清零、不重置、不按路由拆分）。
  handle.inflight = () => inflight;
  return handle;
}
