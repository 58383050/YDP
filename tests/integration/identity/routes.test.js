// R18 / R13a：断言与产品事实解耦。不再冻结整张路由表，只定向断言人工绑定入口集合，
// 并把字段有效性、origin 服务端指定、PATCH 读取次数、seq 56 能力清单逐项落到行为上。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { identityFixture } from './_fixture.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createHandler } from '../../../src/server/http.js';
import {
  autoAssociate,
  denyCandidate,
  registerArtist,
  writeBinding,
} from '../../../src/server/identity/binding.js';
import { applyArtistNames } from '../../../src/server/identity/names.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      t.after(() => server.close());
      resolve(`http://127.0.0.1:${server.address().port}`);
    });
  });
}

async function call(base, path, { method = 'GET', body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const MANUAL_ENTRY_PATHS = ['/api/accounts', '/api/binding-candidates/:id/confirm'];
const PARALLEL_BINDING = /(^|\/)(bindings|links|merges|identify-requests)(\/|$)/;

test('555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中', (t) => {
  const { repo } = identityFixture(t);
  const routes = createIdentityRoutes({ repo });

  // 两条路径存在（按方法 + 路径定向断言，不冻结整张表）。
  for (const path of MANUAL_ENTRY_PATHS) {
    assert.equal(routes.some((r) => r.method === 'POST' && r.path === path), true, path);
  }
  // 平行绑定路径 0 命中。
  assert.equal(routes.filter((r) => PARALLEL_BINDING.test(r.path)).length, 0);
  // 没有 POST /api/artists 这一第三条人工绑定入口。
  assert.equal(routes.filter((r) => r.method === 'POST' && r.path === '/api/artists').length, 0);
  // POST /api/identify 是自动路径（强证据自动关联），本批不作为人工入口、也不存在于人工写入端点。
  assert.equal(routes.some((r) => r.method === 'POST' && r.path === '/api/identify'), false);

  // 删掉一条无关路由不再误报：入口断言只依赖两处端点与平行路径枚举。
  const withoutUnrelated = routes.filter((r) => r.path !== '/api/artists/:id/selection');
  for (const path of MANUAL_ENTRY_PATHS) {
    assert.equal(withoutUnrelated.some((r) => r.method === 'POST' && r.path === path), true, path);
  }
  assert.equal(withoutUnrelated.filter((r) => PARALLEL_BINDING.test(r.path)).length, 0);
});

test('555 deny 独立建档不是第三条人工绑定入口', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const weak = autoAssociate(repo, {
    artistId,
    platform: 'p',
    accountUid: 'p-deny',
    evidence: [{ kind: 'name_similarity' }],
  });
  const denied = denyCandidate(repo, weak.candidateId, { createIndependentArtist: true });
  const rows = repo.listAccountsByPlatformUid('p', 'p-deny');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].artist_id, denied.artistId);
  assert.notEqual(denied.artistId, artistId);
  assert.equal(repo.countAccounts(artistId), 0);
});

test('555 服务端入口：来源管理添加账号与候选确认都写同一绑定路径', async (t) => {
  const { repo } = identityFixture(t);
  const base = await startServer(t, createIdentityRoutes({ repo }));
  const artistId = repo.createArtist();

  const created = await call(base, '/api/accounts', {
    method: 'POST',
    body: { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' },
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.created, true);
  assert.equal(repo.countAccounts(artistId), 1);

  const weak = autoAssociate(repo, {
    artistId,
    platform: 'p',
    accountUid: 'p-2',
    evidence: [{ kind: 'name_similarity' }],
  });
  const confirmed = await call(base, `/api/binding-candidates/${weak.candidateId}/confirm`, { method: 'POST' });
  assert.equal(confirmed.status, 200);
  assert.equal(repo.countAccounts(artistId), 2);

  const conflicts = await call(base, '/api/identity/conflicts');
  assert.equal(conflicts.status, 200);
  assert.equal(conflicts.body.conflicts.length, 0);

  const removed = await call(base, `/api/accounts/${created.body.account.id}`, { method: 'DELETE' });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.removed, true);
});

test('555 缺字段 400 binding_fields_required；非法 JSON 400 invalid_json，不写库', async (t) => {
  const { repo } = identityFixture(t);
  const base = await startServer(t, createIdentityRoutes({ repo }));

  const missing = await call(base, '/api/accounts', { method: 'POST', body: { platform: 'p' } });
  assert.equal(missing.status, 400);
  assert.equal(missing.body.error, 'binding_fields_required');

  const invalid = await fetch(base + '/api/accounts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, 'invalid_json');
  assert.equal(repo.listAllAccounts().length, 0);
});

test('555 POST /api/accounts 传 origin:auto 仍落 manual 且画师 confirmed', async (t) => {
  const { repo } = identityFixture(t);
  const base = await startServer(t, createIdentityRoutes({ repo }));
  const artistId = repo.createArtist();

  const created = await call(base, '/api/accounts', {
    method: 'POST',
    body: { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲', origin: 'auto' },
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.created, true);
  // origin 由服务端指定，不受请求体左右。
  assert.equal(repo.listAccountsByPlatformUid('p', 'p-1')[0].binding_origin, 'manual');
  assert.equal(repo.getArtist(artistId).status, 'confirmed');
});

test('555 成功 PATCH 的 getAccount 恰 2 次、404 路径 1 次（路由层 0 次）', async (t) => {
  const { repo: real } = identityFixture(t);
  const artistId = registerArtist(real);
  const bound = writeBinding(real, { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' });

  let count = 0;
  const repo = {
    ...real,
    getAccount(id) {
      count += 1;
      return real.getAccount(id);
    },
  };
  const base = await startServer(t, createIdentityRoutes({ repo }));

  count = 0;
  const ok = await call(base, `/api/accounts/${bound.account.id}`, {
    method: 'PATCH',
    body: { displayName: '乙' },
  });
  assert.equal(ok.status, 200);
  // 1 次存在性检查（requireAccount）+ 1 次结果读取；路由层 0 次。
  assert.equal(count, 2);

  count = 0;
  const missing = await call(base, '/api/accounts/999999', {
    method: 'PATCH',
    body: { displayName: '乙' },
  });
  assert.equal(missing.status, 404);
  assert.equal(count, 1);
});

test('56 列表与身份管理仍存在：listArtistPanel + 已存在 PATCH/GET 能力', async (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' });
  applyArtistNames(repo, artistId, { y: '甲' });

  // (2) 画师列表读模型：返回该画师行，含 name / status / accounts。
  const row = listArtistPanel(repo).artists.find((item) => item.artistId === artistId);
  assert.ok(row);
  assert.equal(row.name, '甲');
  assert.equal(row.status, 'confirmed');
  assert.ok(Array.isArray(row.accounts));
  assert.equal(row.accounts.length, 1);

  const base = await startServer(t, createIdentityRoutes({ repo }));

  // 已存在端点 PATCH /api/accounts/:id：改名 2xx 且读回生效。
  const renamed = await call(base, `/api/accounts/${bound.account.id}`, {
    method: 'PATCH',
    body: { displayName: '乙' },
  });
  assert.equal(renamed.status, 200);
  assert.equal(repo.getAccount(bound.account.id).display_name, '乙');

  // 已存在端点 PATCH /api/accounts/:id：待归档 2xx 且读回生效。
  const pending = await call(base, `/api/accounts/${bound.account.id}`, {
    method: 'PATCH',
    body: { status: 'pending_archive' },
  });
  assert.equal(pending.status, 200);
  assert.equal(repo.getAccount(bound.account.id).status, 'pending_archive');

  // 已存在端点 GET /api/identity/conflicts：seq 58 只读呈现。
  const conflicts = await call(base, '/api/identity/conflicts');
  assert.equal(conflicts.status, 200);
  assert.ok(Array.isArray(conflicts.body.conflicts));
});

test('555 PATCH 无支持变更与归档未确认均按 400 返回', async (t) => {
  const { repo } = identityFixture(t);
  const base = await startServer(t, createIdentityRoutes({ repo }));
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  const path = `/api/accounts/${bound.account.id}`;

  const noChange = await call(base, path, { method: 'PATCH', body: {} });
  assert.equal(noChange.status, 400);
  assert.equal(noChange.body.error, 'no_supported_change');

  const unconfirmed = await call(base, path, { method: 'PATCH', body: { status: 'archived' } });
  assert.equal(unconfirmed.status, 400);
  assert.equal(unconfirmed.body.error, 'archive_requires_confirmation');
});

test('R12 PATCH 分派：混合变更/未知状态/归档未确认均按 400 返回', async (t) => {
  const { repo } = identityFixture(t);
  const base = await startServer(t, createIdentityRoutes({ repo }));
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  const path = `/api/accounts/${bound.account.id}`;

  const ambiguous = await call(base, path, {
    method: 'PATCH',
    body: { status: 'active', displayName: '乙' },
  });
  assert.equal(ambiguous.status, 400);
  assert.equal(ambiguous.body.error, 'ambiguous_account_change');

  const unknown = await call(base, path, { method: 'PATCH', body: { status: 'bogus' } });
  assert.equal(unknown.status, 400);
  assert.equal(unknown.body.error, 'no_supported_change');

  const unconfirmed = await call(base, path, { method: 'PATCH', body: { status: 'archived' } });
  assert.equal(unconfirmed.status, 400);
  assert.equal(unconfirmed.body.error, 'archive_requires_confirmation');
});
