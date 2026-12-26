// B12 seq 945 黑盒契约测试共享夹具（零 src/server/*.js 导入）：
// 启动真实服务进程 + 本地回环 mock 平台 + SQLite 读回，支持 R275_SERVER_BIN 切换 Rust 后端。
import assert from 'node:assert/strict';
import { startServer, startMockHttp } from '../../helpers/server-contract.mjs';

export function profileReply(accountUid, overrides = {}) {
  return {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'x-page-kind': 'profile',
      'x-account-uid': accountUid,
      'x-homepage': '1',
      ...(overrides.headers ?? {}),
    },
    body: overrides.body ?? '',
  };
}

export async function createMockPlatform(t, handler) {
  const routes = new Map();
  const requests = [];
  const mock = await startMockHttp(t, async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    const item = { method: req.method, path: u.pathname, url: req.url, at: Date.now() };
    requests.push(item);
    if (handler) {
      await handler(req, res, item);
      return;
    }
    const spec = routes.get(u.pathname);
    if (!spec) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end('not found');
      return;
    }
    const reply = typeof spec === 'function' ? await spec(item) : spec;
    res.writeHead(reply.status ?? 200, reply.headers ?? {});
    res.end(typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body ?? ''));
  });
  return {
    baseUrl: mock.baseUrl,
    requests,
    set(pathname, reply) { routes.set(pathname, reply); },
    close: mock.close,
  };
}

export async function startApp(t, platform, options = {}) {
  return startServer(t, {
    prefix: options.prefix ?? 'r275-b12-945-',
    env: { R275_PLATFORM_BASE_URL: platform.baseUrl, ...(options.env ?? {}) },
  });
}

export async function seedArtistAndAccounts(srv, uids, { platform = 'p' } = {}) {
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const ids = [];
  for (const uid of uids) {
    const res = await srv.request('POST', '/api/accounts', {
      artistId,
      platform,
      accountUid: uid,
      displayName: `${platform}:${uid}`,
    });
    assert.equal(res.status, 200, `seed account ${uid} failed: ${res.text}`);
    ids.push(res.body.account.id);
  }
  return { artistId, ids, db };
}

export function getAccountStatus(db, accountId) {
  return db.prepare('SELECT status FROM account WHERE id = ?').get(accountId)?.status ?? null;
}

export function getHealthRecord(db, accountId) {
  const row = db.prepare(
    "SELECT state, version, plan FROM account_check WHERE account_id = ? AND kind = 'homepage_probe'",
  ).get(accountId);
  if (!row) return { state: 'active', version: 0, plan: {} };
  return { state: row.state, version: row.version, plan: JSON.parse(row.plan) };
}

export function listEvents(db, kind) {
  return db.prepare('SELECT subject, detail, at FROM identity_event WHERE kind = ? ORDER BY id').all(kind);
}
