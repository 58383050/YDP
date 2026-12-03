import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { createRoutes } from '../../../src/server/http/routes.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { fakePlatform, profileReply } from '../account-health/_fixture.js';

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test('945 复查结算不保留身份复原分支：生产归档账号带归档确认事件且不进入复查', async (t) => {
  const platform = await fakePlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-945-settle-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist({ status: 'confirmed' });
  const archived = writeBinding(repo, { artistId, platform: 'p', accountUid: '94510', origin: 'manual' }).account.id;
  const health = createAccountHealthServices({
    db,
    clock: () => 1_700_000_000_000,
    baseUrl: platform.baseUrl,
    publish: () => {},
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
    archiveConfirmedOf: (id) => repo.listEvents('archive_confirmed').some((event) => event.subject === `account:${id}`),
  });
  const routes = createRoutes({
    repo,
    library: { repo: createLibraryRepository(db), pathConfig: { root: () => path.join(dir, 'library') }, scanner: {}, presence: {}, repairApproval: null },
    health,
    stream: { publish() {}, close() {} },
    societies: null,
    logJournal: {}, logQuery: {}, logDiagnostics: {},
    crawlQueue: {}, portObserver: null,
    crawlRepo: {}, crawlVersions: { listByWork: () => [] },
    db, clock: () => 1_700_000_000_000,
    review: {}, ai: {},
    platformRepo: {}, platformLogin: { shutdown() {} }, platformClient: () => ({}),
    dpyComputation: { mark: () => ({}) },
    waterfallDomain: { repository: { previewFacts: () => null } },
    similarityDrive: null,
  }, { getServer: () => ({ close() {} }), getInflight: () => 0 });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const base = `http://127.0.0.1:${port}`;
  platform.set('/profile/p/94510', profileReply('94510'));

  const confirm = await fetch(`${base}/api/accounts/${archived}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'archived', confirmArchive: true }),
  });
  assert.equal(confirm.status, 200);
  assert.deepEqual(
    repo.listEvents('archive_confirmed').map((event) => event.subject),
    [`account:${archived}`],
    '生产归档写者必须在同事务写 archive_confirmed',
  );

  const reviewed = await postJson(`${base}/api/account-health/archived-review`);
  assert.deepEqual(reviewed.body, { checked: 0, restored: 0 }, '已确认归档账号不进入复查');
  assert.equal(repo.getAccount(archived).status, 'archived', '复查结算不得改写身份归档');
  assert.equal(health.repo.getRecord(archived).state, 'active', '身份归档账号未进入健康复查');
  assert.deepEqual(platform.requests, [], '已确认归档账号不触发平台探测');
  assert.equal(repo.listEvents('archive_restored').length, 0, '复查结算不产生身份复原事件');
});
