// B02 集成夹具（方案卷三 §11 行 1—4 口径）：本地假 Pixiv/Danbooru（真实 socket，不 mock、不连真实站点、
// 不用生产凭据）+ 临时真库（migrate 含 009）+ 真实 /api 服务（createHandler）。
// 登录测试注入 browserLauncher 替身：打开假站点登录页（记录命中）→ 模拟「用户在受控窗口完成登录」
// 取得 Set-Cookie → 返回站点 Cookie，驱动与生产同一条「CDP 提取→校验→加密保存→激活」链。
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

// 假 Pixiv：GET /login.php（Set-Cookie 可配置）→ GET /（当前账号身份）。
// mode: 'ok'（身份一致）| 'mismatch'（200 但身份异）| 'nologin'（requires-login）。
export function pixivHomepage(self) {
  const serverSerializedPreloadedState = JSON.stringify({ userData: { self } });
  const props = { pageProps: { serverSerializedPreloadedState } };
  return `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props })}</script>`;
}

export function fakePixiv(t, { cookieName = 'PHPSESSID', cookieValue = '777_sid-ok-1' } = {}) {
  const state = { mode: 'ok' };
  const requests = [];
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ method: req.method, path: u.pathname, cookie: req.headers.cookie ?? '', at: Date.now() });
    if (u.pathname === '/login.php') {
      const cookie = { 'Set-Cookie': `${cookieName}=${cookieValue}; Path=/` };
      if (state.homeAfterLogin) return res.writeHead(302, { ...cookie, Location: '/' }).end();
      res.writeHead(200, cookie);
      res.end('<html>fake pixiv login</html>');
      return;
    }
    // §11 行 5/6/13：目录与元数据取数面（真实 ajax 协议形态）
    let m = /^\/ajax\/user\/(\d+)\/profile\/all$/.exec(u.pathname);
    if (m) {
      // 835 F-07：站点 challenge 附着在真实状态码上（403/429），供分类器与消费方回归。
      if (state.profileAllChallenge === 403) {
        res.writeHead(403, { 'cf-mitigated': 'challenge' });
        res.end();
        return;
      }
      if (state.profileAllChallenge === 429) {
        res.writeHead(429, { 'Retry-After': '2', 'cf-mitigated': 'challenge' });
        res.end();
        return;
      }
      // §11 行 5/10：目录请求的 429 注入（带 Retry-After，供 refresh/池冷却链消费）。
      if (state.profileAll429) {
        res.writeHead(429, { 'Retry-After': '2' });
        res.end();
        return;
      }
      const hasSession = (req.headers.cookie ?? '').includes(`${cookieName}=${cookieValue}`);
      if (!hasSession || state.mode === 'nologin') {
        res.writeHead(200, { 'x-requires-login': '1' });
        res.end('{"error":true}');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ body: { illustIds: state.illustIds ?? [] } }));
      return;
    }
    if (u.pathname === '/') {
      if (state.homeDelayMs) await delay(state.homeDelayMs);
      if (state.homeForbidden || (state.nodeHomeForbidden && req.headers['x-test-client'] === 'node')) {
        return res.writeHead(403).end();
      }
      if (state.profile429) return res.writeHead(429, { 'Retry-After': '2' }).end();
      const hasSession = (req.headers.cookie ?? '').includes(`${cookieName}=${cookieValue}`);
      const uid = state.mode === 'mismatch' ? '999' : '777';
      const self = hasSession && state.mode !== 'nologin' ? { id: uid, name: state.userName ?? 'pixiv-user' } : null;
      const headers = { 'Content-Type': 'text/html' };
      if (state.homeCookie) headers['Set-Cookie'] = `${cookieName}=${state.homeCookie}; Path=/`;
      res.writeHead(200, headers).end(pixivHomepage(self));
      return;
    }
    m = /^\/ajax\/illust\/(\d+)$/.exec(u.pathname);
    if (m) {
      const hasSession = (req.headers.cookie ?? '').includes(`${cookieName}=${cookieValue}`);
      if (!hasSession || state.mode === 'nologin') {
        res.writeHead(200, { 'x-requires-login': '1' });
        res.end('{"error":true}');
        return;
      }
      const tags = state.illustTags?.[m[1]] ?? ['風景'];
      res.writeHead(state.illustStatus?.[m[1]] ?? 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ body: { id: m[1], userId: '777', pageCount: state.illustPageCounts?.[m[1]] ?? state.illustPages?.[m[1]]?.length, tags: { tags: tags.map((t) => ({ tag: t })) } } }));
      return;
    }
    m = /^\/ajax\/illust\/(\d+)\/pages$/.exec(u.pathname);
    if (m) {
      // §11 行 13：P 页列表临时 429 注入（带 Retry-After，退避不绕过断言用）
      if (state.pages500) return res.writeHead(500).end();
      if (state.pages429) {
        res.writeHead(429, { 'Retry-After': '2' });
        res.end();
        return;
      }
      const hasSession = (req.headers.cookie ?? '').includes(`${cookieName}=${cookieValue}`);
      if (!hasSession || state.mode === 'nologin') {
        res.writeHead(200, { 'x-requires-login': '1' });
        res.end('{"error":true}');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ body: state.illustPages?.[m[1]] ?? [] }));
      return;
    }
    if (state.status429 && !u.pathname.startsWith('/login')) {
      // §11 行 5/10/13：临时 429 注入（带 Retry-After）
      res.writeHead(429, { 'Retry-After': '2' });
      res.end();
      return;
    }
    res.writeHead(404).end();
  });
  return listenFree(server).then((port) => {
    t.after(() => new Promise((r) => server.close(r)));
    return {
      origin: `http://127.0.0.1:${port}`,
      requests,
      state,
      port,
    };
  });
}

// 假 Danbooru：GET /login → POST /session（凭据对→Set-Cookie）→ GET /profile.json（身份 JSON）。
export function fakeDanbooru(t) {
  const state = { mode: 'ok' };
  const requests = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ method: req.method, path: u.pathname, at: Date.now() });
    if (req.method === 'GET' && u.pathname === '/login') {
      res.writeHead(200).end('<html>fake danbooru login</html>');
      return;
    }
    if (req.method === 'POST' && u.pathname === '/session') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const params = new URLSearchParams(body);
        if (params.get('name') === 'dan' && params.get('password') === 'pw') {
          res.writeHead(200, { 'Set-Cookie': 'DSESS=d-ok-1; Path=/' });
          res.end('ok');
        } else {
          res.writeHead(401).end('bad credentials');
        }
      });
      return;
    }
    if (u.pathname === '/profile.json') {
      const session = /(?:^|;\s*)DSESS=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
      if (state.mode === 'nologin') return res.writeHead(401).end();
      if (state.mode === 'anonymous' || session === 'expired') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ id: null, name: 'Anonymous', level: 0 }));
      }
      if (session === 'unrecognized') return res.writeHead(200).end('<html>unverified</html>');
      if (session !== 'd-ok-1' && session !== 'd-ok-2') return res.writeHead(401).end();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(session === 'd-ok-1' ? { id: 'd1', name: 'dan' } : { id: 'd2', name: 'second' }));
      return;
    }
    // §11 行 8：Danbooru 取数面（posts/artists；认证失败 401 同路径注入）
    if (u.pathname === '/posts.json') {
      if (state.mode === 'nologin') {
        res.writeHead(401).end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(state.posts ?? []));
      return;
    }
    if (u.pathname === '/artists.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(state.artists ?? []));
      return;
    }
    res.writeHead(404).end();
  });
  return listenFree(server).then((port) => {
    t.after(() => new Promise((r) => server.close(r)));
    return { origin: `http://127.0.0.1:${port}`, requests, state, port };
  });
}

// 登录替身（browserLauncher 注入）：记录登录页命中（1098 (1) 启动行为），
// 按 platform 模拟用户完成登录并返回会话 Cookie 与窗口落点 URL。
export function testLauncher(fakeP, fakeD) {
  return async function browserLauncher({ platform, loginUrl }) {
    const hit = { method: 'GET', path: new URL(loginUrl).pathname, at: Date.now() };
    if (platform === 'P') {
      fakeP.requests.push(hit);
      const res = await fetch(`${fakeP.origin}/login.php`);
      const cookie = res.headers.get('set-cookie').split(';')[0];
      return {
        async cookies() {
          return cookie;
        },
        async pageUrl() {
          return `${fakeP.origin}/`;
        },
        async readPixivHomepage() {
          const response = await fetch(`${fakeP.origin}/`, { headers: { cookie } });
          return {
            status: response.status,
            url: response.url,
            body: await response.text(),
            cookiesBefore: cookie,
            cookiesAfter: response.headers.get('set-cookie')?.split(';')[0] ?? cookie,
          };
        },
        async accountDetails() {
          return null;
        },
        async close() {},
      };
    }
    if (platform === 'D') {
      fakeD.requests.push(hit);
      await fetch(`${fakeD.origin}/login`);
      const post = await fetch(`${fakeD.origin}/session`, {
        method: 'POST',
        body: new URLSearchParams({ name: 'dan', password: 'pw' }),
      });
      if (!post.ok) return { async cookies() { return ''; }, async pageUrl() { return loginUrl; }, async close() {} };
      const cookie = post.headers.get('set-cookie').split(';')[0];
      return {
        async cookies() {
          return cookie;
        },
        async pageUrl() {
          return `${fakeD.origin}/login`;
        },
        async close() {},
      };
    }
    throw new Error('no such fake platform');
  };
}

// §11 行 7/9：Moebooru 家族假站点（Y/K 共用端点与正文协议）；host 标签仅用于请求日志断言。
export function fakeMoebooru(t, { posts = [], artists = [], tags = {}, status429 = false, mode = 'ok' } = {}) {
  const state = { mode, status429, posts, artists, tags };
  const requests = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ method: req.method, path: u.pathname, query: Object.fromEntries(u.searchParams), at: Date.now() });
    if (u.pathname === '/post.json') {
      if (state.status429) {
        res.writeHead(429, { 'Retry-After': '2' });
        res.end();
        return;
      }
      if (state.mode === '403') {
        res.writeHead(403).end();
        return;
      }
      if (state.mode === '401') {
        res.writeHead(401).end();
        return;
      }
      if (state.mode === 'stall') {
        // 响应头已到、正文停滞：保持连接不结束（客户端 abort/夹具清理收尾）→ timeout 分类。
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.write('');
        state.stalled = state.stalled ?? [];
        state.stalled.push(res);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(state.posts));
      return;
    }
    if (u.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(state.artists));
      return;
    }
    if (u.pathname === '/tag.json') {
      const name = u.searchParams.get('name') ?? '';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(state.tags[name] ?? []));
      return;
    }
    res.writeHead(404).end();
  });
  return listenFree(server).then((port) => {
    t.after(() => {
      for (const res of state.stalled ?? []) res.destroy();
      return new Promise((r) => server.close(r));
    });
    return { origin: `http://127.0.0.1:${port}`, requests, state, port };
  });
}

// §11 行 11：本地 CONNECT 假代理线路（health/fault 两态）。
// 同时支持两种转发形态：CONNECT 隧道（https 目标）与绝对形态 GET（http 目标——undici ProxyAgent
// 对明文目标不发 CONNECT，直接以绝对 URI 请求代理），转发日志统一入 state.forward。
export function fakeProxyLine(t, { mode = 'health', loopbackOnly = false } = {}) {
  const state = { mode, connects: 0, forward: [] };
  const server = http.createServer((req, res) => {
    // 绝对形态转发（forward proxy GET/POST）
    state.forward.push({ path: req.url, at: Date.now() });
    if (state.mode === 'fault') {
      res.destroy();
      return;
    }
    const target = new URL(req.url);
    if (loopbackOnly && target.hostname !== '127.0.0.1') return res.writeHead(403).end();
    const proxyReq = http.request(
      {
        host: target.hostname,
        port: target.port ?? 80,
        path: target.pathname + target.search,
        method: req.method,
        headers: { ...req.headers, host: target.host },
      },
      (pr) => {
        res.writeHead(pr.statusCode ?? 502, pr.headers);
        pr.pipe(res);
      },
    );
    proxyReq.on('error', () => {
      try {
        res.writeHead(502);
        res.end();
      } catch {
        /* 已销毁 */
      }
    });
    req.pipe(proxyReq);
  });
  server.on('connect', (req, socket, head) => {
    state.connects += 1;
    if (state.mode === 'fault') {
      socket.destroy(); // CONNECT 断开＝出口故障
      return;
    }
    const [host, port] = req.url.split(':');
    if (loopbackOnly && host !== '127.0.0.1') return socket.destroy();
    const target = net.connect(Number(port ?? 80), host, () => {
      socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      target.write(head);
      socket.pipe(target);
      target.pipe(socket);
    });
    target.on('error', () => socket.destroy());
    socket.on('error', () => target.destroy());
  });
  return listenFree(server).then((port) => {
    t.after(() => new Promise((r) => server.close(r)));
    return { url: `http://127.0.0.1:${port}`, state, port };
  });
}

// 进程内平台服务：临时真库 + 账号域服务 + /api/platform 路由（createHandler），与组合根同型装配。
export async function startPlatformEnv(t, { credentialKey = 'test-key', pollMs = 15, browserLauncher, request, dataDir } = {}) {
  const dir = dataDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-int-'));
  const [fakeP, fakeD] = await Promise.all([fakePixiv(t), fakeDanbooru(t)]);
  const db = openDatabase(path.join(dir, 'r275.db'));
  migrate(db);
  // 假站点 origin 写入 source_adapter.target_domain（组合根生产语义：适配器目标域登记，完整 origin）。
  for (const [source, origin] of [
    ['P', fakeP.origin],
    ['D', fakeD.origin],
  ]) {
    db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?').run(origin, source);
  }
  const repo = createAccountRepository(db);
  const facts = [];
  const login = createAccountLogin({
    db,
    repo,
    credentialKey,
    publish: (detail) => facts.push({ at: Date.now(), detail }),
    now: () => Date.now(),
    browserLauncher: browserLauncher ?? testLauncher(fakeP, fakeD),
    request,
    dataDir: dir,
    pollMs,
  });
  const routes = [
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
    ...createPlatformRoutes({ db, repo, login }),
  ];
  const { createServer } = await import('node:http');
  const server = createServer(createHandler({ routes, staticRoot: dir }));
  const port = await listenFree(server);
  let closing;
  function close() {
    closing ??= (async () => {
      await login.shutdown();
      await new Promise((resolve) => server.close(resolve));
      db.close();
      if (!dataDir) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    })();
    return closing;
  }
  t.after(close);
  return { db, repo, login, fakeP, fakeD, facts, close, origin: `http://127.0.0.1:${port}` };
}

export async function call(origin, method, path, body) {
  const res = await fetch(`${origin}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* 非 JSON */
  }
  return { status: res.status, json };
}
