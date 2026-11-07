// M3 集成夹具（§9.1）：临时库（真实文件，migrate 含 006）+ 本地假平台服务（真实 socket，不 mock）
// + 真实 /api 服务（createHandler）。平台侧数据只来自既有记录（identity 域经真实 API 建档）
// 与本地假平台服务（测试专用，127.0.0.1 回环）；不连真实平台、不用生产凭据（裁定三 / 硬约束 1）。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import {
  createAccountHealthServices,
  createAccountHealthRoutes,
} from '../../../src/server/account-health/routes.js';
import { createEventStream, PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createHandler } from '../../../src/server/http.js';

const START_MS = 1_700_000_000_000; // 固定系统时间起点（K02=B：clock 注入，不做额外校时）

// 本地假平台服务：真实 http.Server，按 pathname 返回可配置响应；响应头携带探活所需的身份证据。
// 所有流量都在回环地址，不触任何外部域名。requests 供「请求计数 / 时间线」断言。
export function fakePlatform(t) {
  const replies = new Map();
  const requests = [];
  const stalls = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ path: u.pathname, at: Date.now() });
    const spec = replies.get(u.pathname);
    const r = typeof spec === 'function' ? spec() : (spec ?? { status: 404 });
    if (r.redirectTo) {
      res.writeHead(r.status ?? 302, { Location: r.redirectTo });
      res.end();
      return;
    }
    // SR-M3-B19 反例能力：状态行+响应头+部分正文后保持连接不结束（正文停滞），
    // 供「响应头已到、正文读取超时」用例；不结束响应，由 releaseStalls/连接清理收尾。
    if (r.stallBody) {
      res.writeHead(r.status ?? 200, {
        'x-account-uid': r.accountUid ?? '',
        'x-page-kind': r.pageKind ?? '',
        'x-homepage': r.isHomepage ? '1' : '0',
        'x-requires-login': r.requiresLogin ? '1' : '0',
      });
      res.write(r.body ?? '');
      stalls.push(res);
      return;
    }
    // SR-M3-B19 区分能力：正文读到一半被服务端切断（非 abort 的读失败，保持 read_failed 分类）。
    // 等首个分段真正刷出套接字后再切断，确保客户端先收到响应头（区分读失败与连接失败）。
    if (r.abortBody) {
      res.writeHead(r.status ?? 200, {
        'x-account-uid': r.accountUid ?? '',
        'x-page-kind': r.pageKind ?? '',
        'x-homepage': r.isHomepage ? '1' : '0',
        'x-requires-login': r.requiresLogin ? '1' : '0',
      });
      res.write(r.body ?? '', () => res.destroy());
      return;
    }
    res.writeHead(r.status ?? 200, {
      'x-account-uid': r.accountUid ?? '',
      'x-page-kind': r.pageKind ?? '',
      'x-homepage': r.isHomepage ? '1' : '0',
      'x-requires-login': r.requiresLogin ? '1' : '0',
      ...(r.retryAfter === undefined ? {} : { 'retry-after': String(r.retryAfter) }),
    });
    res.end(r.body ?? '');
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      t.after(() => {
        for (const res of stalls.splice(0)) res.destroy();
        server.closeAllConnections();
        return server.close();
      });
      resolve({
        baseUrl: `http://127.0.0.1:${server.address().port}`,
        requests,
        set(pathname, reply) {
          replies.set(pathname, reply);
        },
      });
    });
  });
}

// 一份「正常账号主页」响应：最终 URL 的稳定标识、页面结构、账号式标识三项证据齐备。
export function profileReply(accountUid, overrides = {}) {
  return {
    status: 200,
    accountUid,
    pageKind: 'profile',
    isHomepage: true,
    ...overrides,
  };
}

export async function m3Fixture(t, { fetchGet } = {}) {
  const platform = await fakePlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const stream = createEventStream();
  const published = [];
  const publish = (detail) => {
    published.push({ type: PANEL_CHANGED, detail });
    stream.publish(PANEL_CHANGED, detail);
  };
  let nowMs = START_MS;
  const clock = () => nowMs;
  const setNow = (ms) => {
    nowMs = ms;
  };
  // fetchGet 仅测试注入（SR-M3-B09 耗时场景用注入 fetch 推进 clock）；缺省用真实 httpGet。
  const services = createAccountHealthServices({ db, clock, publish, baseUrl: platform.baseUrl, fetchGet });
  const routes = [
    ...createIdentityRoutes({ repo: identityRepo }),
    ...createAccountHealthRoutes({ services }),
  ];
  const api = await startServer(t, routes);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return {
    db,
    identityRepo,
    services,
    platform,
    published,
    setNow,
    api,
    START_MS,
  };
}

// 账号夹具一律经真实 API 建立（§9.1）：画师建档走身份域仓储，账号绑定走 POST /api/accounts。
// 返回该账号在假平台上的主页路径，供 runProbe 构造已保存的同一平台同一账号请求。
export async function seedAccount(fx, { platform = 'p', accountUid = 'uid-1', displayName } = {}) {
  const artistId = fx.identityRepo.createArtist({ status: 'confirmed' });
  const { status, body } = await call(fx.api, '/api/accounts', {
    method: 'POST',
    body: {
      artistId,
      platform,
      accountUid,
      displayName: displayName ?? `${platform}:${accountUid}`,
    },
  });
  if (status !== 200) throw new Error(`seedAccount failed: ${status} ${JSON.stringify(body)}`);
  return {
    accountId: body.account.id,
    platform,
    accountUid,
    homepagePath: `/profile/${platform}/${encodeURIComponent(accountUid)}`,
  };
}

function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      t.after(() => server.close());
      resolve(`http://127.0.0.1:${server.address().port}`);
    });
  });
}

export async function call(base, pathname, { method = 'GET', body } = {}) {
  const res = await fetch(base + pathname, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
