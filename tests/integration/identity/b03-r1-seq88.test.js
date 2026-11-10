// B03-R1（seq 88，归属 B02）：只验 B02 该行 loc 中指向本批的两项（construction-plan §9.3）——
// (1) 画师人工确认路径：弱证据候选不经确认就不产生 account 记录，确认只走 §5.5 两入口
//     （入口① POST /binding-candidates/:id/confirm、入口② POST /accounts）；
// (2) 禁错跨源关联：同平台同账号 ID 挂两个画师只产生只读冲突，不自动合并/拆分/改身份；
//     跨平台无证据不合并。
// 不验实例登记流水线本身（归 B02）。种子一律经真实路径（registerArtist/writeBinding/HTTP 端点）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { CONFLICT_EVIDENCE, identityFixture, syntheticSameUidFixture } from './_fixture.js';
import { listenFree } from '../_listen.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createHandler } from '../../../src/server/http.js';
import { autoAssociate, registerArtist } from '../../../src/server/identity/binding.js';
import { detectConflicts } from '../../../src/server/identity/conflicts.js';

function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  return listenFree(server).then((port) => {
    t.after(() => server.close());
    return `http://127.0.0.1:${port}`;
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

// 账号快照（只读断言助手，与夹具 bindingSnapshot 同纪律：经仓储公开面，不直写 SQL）。
function accountSnapshot(repo) {
  return repo
    .listAllAccounts()
    .map((a) => `${a.id}:${a.artist_id}:${a.platform}:${a.account_uid}:${a.binding_origin}:${a.status}`)
    .sort();
}

test('B03-R1 弱证据候选不经确认不产生 account 记录；确认只经入口①写绑定', async (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const base = await startServer(t, [
    ...createIdentityRoutes({ repo }),
    ...createIdentifyRoutes({ repo }),
  ]);

  // 弱证据识别（只有平台+UID，无可核实 URL 结构）→ 只入候选队列
  const res = await call(base, '/api/identify', {
    method: 'POST',
    body: { platform: 'p', accountUid: 'u-1', artistId, displayName: '候选甲' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.outcome, 'ok');
  assert.equal(res.body.candidates.length, 1);
  assert.equal(res.body.candidates[0].strength, 'weak');
  assert.equal(res.body.candidates[0].queued, true);
  const candidateId = res.body.candidates[0].candidateId;

  // 未确认：account 表 0 行，候选保持 pending
  assert.deepEqual(accountSnapshot(repo), []);
  assert.equal(repo.getCandidate(candidateId).status, 'pending');

  // 确认走入口①：写绑定（origin manual）+ 画师转 confirmed
  const confirmed = await call(base, `/api/binding-candidates/${candidateId}/confirm`, { method: 'POST' });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.created, true);
  assert.equal(confirmed.body.account.binding_origin, 'manual');
  assert.deepEqual(accountSnapshot(repo), [
    `${confirmed.body.account.id}:${artistId}:p:u-1:manual:active`,
  ]);
  assert.equal(repo.getCandidate(candidateId).status, 'confirmed');
});

test('B03-R1 入口② POST /accounts 人工建档；跨平台同 UID 无证据不合并', async (t) => {
  const { repo } = identityFixture(t);
  const a = registerArtist(repo);
  const b = registerArtist(repo);
  const base = await startServer(t, createIdentityRoutes({ repo }));

  // 入口②：A 建平台 p 账号
  const first = await call(base, '/api/accounts', {
    method: 'POST',
    body: { artistId: a, platform: 'p', accountUid: 'u-1', displayName: '甲' },
  });
  assert.equal(first.status, 200);
  assert.equal(first.body.account.binding_origin, 'manual');

  // 跨平台同 UID（y/u-1）挂 B：无证据不合并——独立账号行，两画师各自持有
  const second = await call(base, '/api/accounts', {
    method: 'POST',
    body: { artistId: b, platform: 'y', accountUid: 'u-1', displayName: '乙' },
  });
  assert.equal(second.status, 200);
  assert.notEqual(second.body.account.id, first.body.account.id);
  assert.equal(second.body.account.artist_id, b);

  const accounts = repo.listAllAccounts();
  assert.equal(accounts.length, 2);
  assert.deepEqual(
    accounts.map((r) => `${r.platform}:${r.account_uid}:${r.artist_id}`).sort(),
    ['p:u-1:' + a, 'y:u-1:' + b].sort(),
  );
  // 无跨源冲突（判定键含平台，跨平台同 UID 不成组）
  assert.deepEqual(detectConflicts(repo), []);
});

test('B03-R1 同平台同账号 ID 挂两个画师：只产生只读冲突，自动路径不改写人工绑定', async (t) => {
  const { repo, first, second } = syntheticSameUidFixture(t);
  const base = await startServer(t, [
    ...createIdentityRoutes({ repo }),
    ...createIdentifyRoutes({ repo }),
  ]);
  const before = accountSnapshot(repo);
  const conflictsBefore = detectConflicts(repo);
  assert.equal(conflictsBefore.length, 1);
  assert.deepEqual(
    conflictsBefore[0].artists.map((a) => a.artistId).sort((x, y) => x - y),
    [first, second].sort((x, y) => x - y),
  );

  // 冲突只读：HTTP 检测端点前后账号快照与冲突输出完全相同（不合并/不拆分/不改身份）
  const viaHttp = await call(base, '/api/identity/conflicts');
  assert.equal(viaHttp.status, 200);
  assert.equal(viaHttp.body.conflicts.length, 1);
  assert.deepEqual(viaHttp.body.conflicts[0].artists.map((a) => a.artistId).sort((x, y) => x - y),
    conflictsBefore[0].artists.map((a) => a.artistId).sort((x, y) => x - y));
  assert.deepEqual(accountSnapshot(repo), before);
  assert.deepEqual(detectConflicts(repo), conflictsBefore);

  // 自动路径遇人工绑定：跳过留痕，不改写（538(3)）——强证据也不得动人工行
  const auto = autoAssociate(repo, {
    artistId: first,
    platform: 'p',
    accountUid: 'u-1',
    displayName: '',
    evidence: CONFLICT_EVIDENCE,
  });
  assert.equal(auto.skipped, true);
  assert.equal(auto.reason, 'manual_binding_exists');
  assert.deepEqual(accountSnapshot(repo), before);
});

test('B03-R1 强证据自动关联只经 autoAssociate → writeBinding 同一写路径落库（seq 539，非第三入口）', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);

  // 强证据（homepage_link）→ autoAssociate 内部直接走 writeBinding（origin auto），不落候选队列
  const result = autoAssociate(repo, {
    artistId,
    platform: 'p',
    accountUid: 'u-2',
    displayName: '强证甲',
    evidence: CONFLICT_EVIDENCE,
  });
  assert.equal(result.strength, 'strong');
  assert.equal(result.queued, undefined);
  assert.equal(result.created, true);
  const row = repo.listAllAccounts().find((r) => r.account_uid === 'u-2');
  assert.ok(row, '强证据账号应落库');
  assert.equal(row.binding_origin, 'auto');
  assert.equal(row.artist_id, artistId);
});
