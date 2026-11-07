import fs from 'node:fs';
import path from 'node:path';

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

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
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
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        const err = new Error('payload_too_large');
        err.status = 413;
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function createHandler({ routes, staticRoot }) {
  return async function handle(req, res) {
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? '127.0.0.1'}`);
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
            if (!route.raw) sendJson(res, 200, value);
          } catch (err) {
            sendJson(res, err.status ?? 500, { error: err.message ?? 'internal' });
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
    } catch (err) {
      sendJson(res, err.status ?? 500, { error: err.message ?? 'internal' });
    }
  };
}
