import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { applyAccountChange, writeBinding } from '../../../src/server/identity/binding.js';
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

for (const surface of ['single', 'bulk']) {
  test(`945 ${surface} 在途复查期间确认归档后不得写回 active`, async (t) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-945-inflight-'));
    const db = openDatabase(path.join(tmp, 'test.db'));
    migrate(db);
    const repo = createIdentityRepository(db);
    const artistId = repo.createArtist({ status: 'confirmed' });
    const accountId = writeBinding(repo, { artistId, platform: 'p', accountUid: '94577', origin: 'manual' }).account.id;
    const entered = Promise.withResolvers();
    const release = Promise.withResolvers();
    const platform = http.createServer(async (req, res) => {
      entered.resolve();
      await release.promise;
      const reply = profileReply('94577');
      res.writeHead(reply.status, {
        'x-page-kind': reply.pageKind,
        'x-account-uid': reply.accountUid,
        'x-homepage': '1',
      });
      res.end(JSON.stringify(reply.body));
    });
    const platformPort = await listenFree(platform);
    const clock = () => 1_700_000_000_000;
    const publish = () => {};
    const health = createAccountHealthServices({
      db,
      clock,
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
        scanner: {},
        presence: {},
        repairApproval: null,
      },
      health,
      stream: { publish, close() {} },
      publishPanel: publish,
      logJournal: {}, logQuery: {}, logDiagnostics: {},
      crawlQueue: {}, portObserver: null,
      crawlRepo: {}, crawlVersions: { listByWork: () => [] },
      db, clock,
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
      release.resolve();
      platform.closeAllConnections();
      platform.close();
      app.closeAllConnections();
      app.close();
      db.close();
      fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    });
    const base = `http://127.0.0.1:${port}`;
    const account = `/api/accounts/${accountId}`;

    assert.equal((await request(base, `${account}/action`, 'POST', { action: 'disable' })).body.applied, true);
    assert.equal(health.repo.getRecord(accountId).state, 'disabled', 'PATCH 前健康状态为停用');
    assert.equal((await request(base, account, 'PATCH', { status: 'pending_archive' })).status, 200);
    const beforeConfirm = repo.listEvents('archive_confirmed').length;
    assert.equal(beforeConfirm, 0);
    const review = request(
      base,
      surface === 'bulk' ? '/api/account-health/archived-review' : `${account}/archived-review`,
      'POST',
    );
    review.catch(() => {});
    let timer;
    try {
      await Promise.race([
        entered.promise,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('review did not enter provider')), 2000);
        }),
      ]);
      assert.equal((await request(base, account, 'PATCH', { status: 'archived', confirmArchive: true })).status, 200);
    } finally {
      clearTimeout(timer);
      release.resolve();
    }

    const observed = await review;
    assert.deepEqual(observed.body, { checked: 1, restored: 0 });
    assert.equal(repo.getAccount(accountId).status, 'archived');
    assert.equal(health.repo.getRecord(accountId).state, 'disabled', '健康状态保持停用待复查');
    assert.equal(repo.listEvents('archive_restored').length, 0);
  });
}
