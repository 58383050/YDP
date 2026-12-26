// B03 账号健康黑盒契约夹具（零 src/server/*.js 导入）：
// 启动真实服务进程（支持 R275_SERVER_BIN 切换 Rust 后端）+ 本地回环 mock HTTP + SQLite 读回/时间推进。
import assert from 'node:assert/strict';
import { startServer, startMockHttp } from '../../helpers/server-contract.mjs';

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
export const MONTH_MS = 30 * DAY_MS;
export const RECHECK_MS = 7 * DAY_MS;
export const COOLDOWN_MS = 24 * HOUR_MS;

const STAGE_MONTHS = [1, 2, 4];
export function stageIntervalMs(stage) {
  return STAGE_MONTHS[Math.min(stage, STAGE_MONTHS.length - 1)] * MONTH_MS;
}

export function profileReply(accountUid, { pageKind = 'profile', requiresLogin = false, body = 'ok', headers = {} } = {}) {
  return {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'x-account-uid': accountUid,
      'x-page-kind': pageKind,
      ...(requiresLogin ? { 'x-requires-login': '1' } : {}),
      ...headers,
    },
    body,
  };
}

export async function createMockUpstream(t) {
  const routes = new Map();
  const requests = [];
  const waiters = [];

  const notify = (reqItem) => {
    for (let i = waiters.length - 1; i >= 0; i -= 1) {
      if (waiters[i].predicate(reqItem)) {
        const w = waiters.splice(i, 1)[0];
        clearTimeout(w.timer);
        w.resolve(reqItem);
      }
    }
  };

  const mock = await startMockHttp(t, async (req, res) => {
    const parsed = new URL(req.url, 'http://127.0.0.1');
    const reqItem = { method: req.method, path: parsed.pathname, url: req.url, at: Date.now() };
    requests.push(reqItem);
    const spec = routes.get(parsed.pathname);
    notify(reqItem);
    if (!spec) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end('not found');
      return;
    }
    const resolved = typeof spec === 'function' ? await spec(reqItem) : spec;
    if (resolved.onRequest) resolved.onRequest(reqItem);
    if (resolved.gate) await resolved.gate;
    if (resolved.redirectTo) {
      res.writeHead(resolved.status ?? 302, { location: resolved.redirectTo, ...(resolved.headers ?? {}) });
      res.end('');
      return;
    }
    const headers = {
      'content-type': 'text/html; charset=utf-8',
      ...(resolved.headers ?? {}),
    };
    if (resolved.retryAfter !== undefined && resolved.retryAfter !== null) {
      headers['retry-after'] = String(resolved.retryAfter);
    }
    res.writeHead(resolved.status ?? 200, headers);
    res.end(resolved.body ?? '');
  });

  return {
    baseUrl: mock.baseUrl,
    requests,
    set(pathname, spec) { routes.set(pathname, spec); },
    clearRequests() { requests.length = 0; },
    waitRequest(predicate, timeoutMs = 5000) {
      const hit = requests.find(predicate);
      if (hit) return Promise.resolve(hit);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          const idx = waiters.findIndex((w) => w.resolve === resolve);
          if (idx >= 0) waiters.splice(idx, 1);
          reject(new Error(`Mock waitRequest timeout (${timeoutMs}ms), seen=${JSON.stringify(requests.map((r) => r.path))}`));
        }, timeoutMs);
        waiters.push({ predicate, resolve, reject, timer });
      });
    },
    close: mock.close,
  };
}

export async function startProbeEnv(t, { env = {} } = {}) {
  const upstream = await createMockUpstream(t);
  const srv = await startServer(t, {
    prefix: 'r275-b03-',
    env: { R275_PLATFORM_BASE_URL: upstream.baseUrl, ...env },
  });
  return { srv, upstream, baseUrl: upstream.baseUrl };
}

export async function seedAccount(srv, { platform = 'p', accountUid = `uid-${Math.random().toString(36).slice(2, 8)}`, displayName = '', bindingEvidence = null } = {}) {
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const res = await srv.request('POST', '/api/accounts', {
    artistId,
    platform,
    accountUid,
    displayName: displayName || `${platform}:${accountUid}`,
  });
  assert.equal(res.status, 200, `seedAccount failed: ${res.text}`);
  const accountId = res.body.account.id;
  if (bindingEvidence !== null) {
    db.prepare('UPDATE account SET binding_evidence = ? WHERE id = ?').run(JSON.stringify(bindingEvidence), accountId);
  }
  const homepagePath = `/profile/${encodeURIComponent(platform)}/${encodeURIComponent(accountUid)}`;
  return { artistId, accountId, platform, accountUid, homepagePath };
}

export async function actAccount(srv, accountId, action) {
  const res = await srv.request('POST', `/api/accounts/${accountId}/action`, { action });
  assert.equal(res.status, 200, `action ${action} failed: ${res.text}`);
  return res.body;
}

export function getRecord(db, accountId) {
  const row = db.prepare(
    "SELECT state, version, plan FROM account_check WHERE account_id = ? AND kind = 'homepage_probe'",
  ).get(accountId);
  const empty = { stage: 0, anchorAt: 0, nextDueAt: 0, lastVerdict: '', normalSince: 0, pending: 0, version: 0, disabledAt: 0 };
  if (!row) return { accountId, state: 'active', version: 0, plan: empty };
  return { accountId, state: row.state, version: row.version, plan: { ...empty, ...JSON.parse(row.plan) } };
}

export function setRecord(db, accountId, record) {
  db.prepare(
    `INSERT INTO account_check (account_id, kind, state, version, plan) VALUES (?, 'homepage_probe', ?, ?, ?)
     ON CONFLICT(account_id, kind) DO UPDATE SET state = excluded.state, version = excluded.version, plan = excluded.plan`,
  ).run(accountId, record.state, record.version, JSON.stringify(record.plan));
}

export function patchPlan(db, accountId, patch) {
  const rec = getRecord(db, accountId);
  const next = { ...rec, plan: { ...rec.plan, ...patch } };
  setRecord(db, accountId, next);
  return next;
}

export function getFaultState(db) {
  const faults = db.prepare('SELECT id, account_id, kind, state FROM account_fault ORDER BY id').all().map((r) => ({
    id: r.id, issue: `acct:${r.account_id}:${r.kind}`, accountId: r.account_id, kind: r.kind, state: r.state,
  }));
  const events = db.prepare('SELECT id, account_fault_id, event_type, at, voided, detail FROM fault_event ORDER BY id').all().map((r) => ({
    id: r.id, faultId: r.account_fault_id, eventType: r.event_type, at: r.at, voided: r.voided, detail: r.detail,
  }));
  return { faults, events };
}

export function countOpenFaults(db, accountId, kind = 'homepage_404') {
  return db.prepare(
    "SELECT COUNT(*) AS n FROM account_fault WHERE account_id = ? AND kind = ? AND state = 'open'",
  ).get(accountId, kind).n;
}

export function listActions(db, accountId) {
  return db.prepare('SELECT action, at FROM account_action WHERE account_id = ? ORDER BY id').all(accountId);
}

export function createGate() {
  let release;
  const promise = new Promise((resolve) => { release = resolve; });
  return { promise, release };
}

export async function waitUntil(predicate, { timeoutMs = 5000, intervalMs = 15, message = 'waitUntil timeout' } = {}) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (await predicate()) return;
    if (Date.now() >= deadline) throw new Error(message);
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

export function assertNear(actual, expected, toleranceMs = 10_000, label = '') {
  assert.ok(
    actual >= expected - toleranceMs && actual <= expected + toleranceMs,
    `${label ? `${label}: ` : ''}expected ${actual} to be within ${toleranceMs}ms of ${expected} (diff=${actual - expected})`,
  );
}
