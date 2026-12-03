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
import { listenFree } from '../_listen.js';
import { fakePlatform, profileReply } from '../account-health/_fixture.js';
import { loadSfc, renderSfc, byTestId } from '../../unit/web/_notification-sfc.js';

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test('945 pending_archive + disabled 同时显示恢复与复查入口，永久注销不显示复查', async (t) => {
  const platform = await fakePlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-945-pending-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist({ status: 'confirmed' });
  const manual = writeBinding(repo, { artistId, platform: 'p', accountUid: '94501', origin: 'manual' }).account.id;
  const permanent = writeBinding(repo, { artistId, platform: 'p', accountUid: '94502', origin: 'manual' }).account.id;
  platform.set('/profile/p/94501', profileReply('94501'));
  platform.set('/profile/p/94502', profileReply('94502'));

  const health = createAccountHealthServices({
    db,
    clock: () => 1_700_000_000_000,
    baseUrl: platform.baseUrl,
    publish: () => {},
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
    archiveConfirmedOf: (id) => repo.listEvents("archive_confirmed").some((event) => event.subject === `account:${id}`),
  });
  const routes = createRoutes({
    repo,
    library: { repo: createLibraryRepository(db), pathConfig: { root: () => path.join(dir, 'library') }, scanner: {}, presence: {}, repairApproval: null },
    health,
    stream: { publish() {}, close() {} },
    publishPanel() {},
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

  const disable = await postJson(`${base}/api/accounts/${manual}/action`, { action: 'disable' });
  assert.equal(disable.body.applied, true);
  const pendingResponse = await fetch(`${base}/api/accounts/${manual}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'pending_archive' }),
  });
  assert.equal(pendingResponse.status, 200);

  const panel = await fetch(`${base}/api/artist-panel`).then((response) => response.json());
  const realArtist = panel.artists.find((artist) => artist.artistId === artistId);
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const rows = Object.fromEntries(realArtist.accounts.map((account) => {
    const { tree } = renderSfc(options, {
      artistId,
      panel: { artists: [{ ...realArtist, accounts: [account] }] },
    });
    return [account.accountUid, {
      identity: account.status,
      health: account.health.state,
      restore: byTestId(tree, 'source-manager-restore').length,
      review: byTestId(tree, 'source-manager-review').length,
    }];
  }));
  console.log(JSON.stringify(rows));
  assert.deepEqual(rows['94501'], {
    identity: 'pending_archive', health: 'disabled', restore: 1, review: 1,
  });
  assert.deepEqual(rows['94502'], {
    identity: 'active', health: 'active', restore: 0, review: 0,
  });

  const review = await postJson(`${base}/api/accounts/${manual}/archived-review`);
  assert.equal(review.body.checked, 1);
  assert.equal(review.body.restored, 1);
  assert.equal(repo.getAccount(manual).status, 'pending_archive');
});
