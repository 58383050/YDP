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
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { listenFree } from '../_listen.js';
import { profileReply } from '../account-health/_fixture.js';

async function request(base, url, method, body) {
  const response = await fetch(base + url, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(3000),
  });
  return { status: response.status, body: await response.json() };
}

test('945 批量复查首响应后才确认归档：统一结算前不得写回首账号健康态', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-945-defer-'));
  const db = openDatabase(path.join(tmp, 'test.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist({ status: 'confirmed' });
  const uids = ['94591', '94592'];
  const ids = uids.map((uid) => writeBinding(repo, {
    artistId, platform: 'p', accountUid: uid, origin: 'manual',
  }).account.id);
  const arrived = [Promise.withResolvers(), Promise.withResolvers()];
  const releases = [Promise.withResolvers(), Promise.withResolvers()];
  const platform = http.createServer(async (req, res) => {
    const accountUid = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname.split('/').at(-1));
    const index = uids.indexOf(accountUid);
    arrived[index].resolve();
    await releases[index].promise;
    const reply = profileReply(accountUid);
    res.writeHead(reply.status, {
      'x-page-kind': reply.pageKind,
      'x-account-uid': accountUid,
      'x-homepage': '1',
    });
    res.end(JSON.stringify(reply.body));
  });
  const platformPort = await listenFree(platform);
  const publish = () => {};
  const health = createAccountHealthServices({
    db,
    clock: () => 1_700_000_000_000,
    publish,
    baseUrl: `http://127.0.0.1:${platformPort}`,
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
    archiveConfirmedOf: (id) => repo.listEvents('archive_confirmed').some((event) => event.subject === `account:${id}`),
  });
  const routes = createRoutes({
    repo,
    library: {
      repo: createLibraryRepository(db),
      pathConfig: { root: () => path.join(tmp, 'library') },
      scanner: {}, presence: {}, repairApproval: null,
    },
    health,
    stream: { publish, close() {} },
    publishPanel: publish,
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
  const app = http.createServer(createHandler({
    routes: [...routes, ...createIdentityRoutes({ repo })],
    staticRoot: null,
  }));
  const port = await listenFree(app);
  t.after(() => {
    releases.forEach((release) => release.resolve());
    platform.closeAllConnections();
    platform.close();
    app.closeAllConnections();
    app.close();
    db.close();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const base = `http://127.0.0.1:${port}`;
  for (const id of ids) {
    assert.equal((await request(base, `/api/accounts/${id}/action`, 'POST', { action: 'disable' })).body.applied, true);
    assert.equal((await request(base, `/api/accounts/${id}`, 'PATCH', { status: 'pending_archive' })).status, 200);
  }
  const versionsBefore = ids.map((id) => health.repo.getRecord(id).version);

  const review = request(base, '/api/account-health/archived-review', 'POST');
  review.catch(() => {});
  let timer;
  try {
    await Promise.race([
      arrived[0].promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('first request did not arrive')), 2000);
      }),
    ]);
    releases[0].resolve();
    await Promise.race([
      arrived[1].promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('second request did not arrive')), 2000);
      }),
    ]);
    assert.equal(
      health.repo.getRecord(ids[0]).version,
      versionsBefore[0],
      '首响应放行后，批量统一结算前不得写回健康态',
    );
    assert.equal((await request(base, `/api/accounts/${ids[0]}`, 'PATCH', {
      status: 'archived', confirmArchive: true,
    })).status, 200);
  } finally {
    clearTimeout(timer);
    releases.forEach((release) => release.resolve());
  }

  const observed = await review;
  assert.deepEqual(observed.body, { checked: 2, restored: 1 });
  assert.equal(repo.getAccount(ids[0]).status, 'archived');
  assert.equal(repo.getAccount(ids[1]).status, 'pending_archive');
  assert.equal(health.repo.getRecord(ids[0]).state, 'disabled');
  assert.equal(health.repo.getRecord(ids[0]).version, versionsBefore[0]);
  assert.equal(health.repo.getRecord(ids[1]).state, 'active');
  assert.equal(health.repo.getRecord(ids[1]).version, versionsBefore[1] + 1);
  assert.equal(repo.listEvents('archive_restored').length, 0);
});
