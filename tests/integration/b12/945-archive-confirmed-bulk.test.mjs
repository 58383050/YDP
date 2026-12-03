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

test('945-archive-confirmed bulk review keeps user-confirmed archive', async (t) => {
  const platform = await fakePlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-945-confirmed-bulk-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist({ status: 'confirmed' });
  const confirmed = writeBinding(repo, { artistId, platform: 'p', accountUid: '94501', origin: 'manual' }).account.id;
  const pending = writeBinding(repo, { artistId, platform: 'p', accountUid: '94502', origin: 'manual' }).account.id;
  for (const uid of ['94501', '94502']) platform.set(`/profile/p/${uid}`, profileReply(uid));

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

  for (const accountId of [confirmed, pending]) {
    const disable = await postJson(`${base}/api/accounts/${accountId}/action`, { action: 'disable' });
    assert.equal(disable.body.applied, true);
    const request = await fetch(`${base}/api/accounts/${accountId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'pending_archive' }),
    });
    assert.equal(request.status, 200);
  }
  const confirm = await fetch(`${base}/api/accounts/${confirmed}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'archived', confirmArchive: true }),
  });
  assert.equal(confirm.status, 200);

  const panel = await fetch(`${base}/api/artist-panel`).then((r) => r.json());
  const row = panel.artists.find((artist) => artist.artistId === artistId).accounts
    .find((account) => account.id === confirmed);
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const { tree } = renderSfc(options, { artistId, panel: { artists: [{ artistId, name: 'artist', accounts: [row] }] } });
  const reviewButtons = byTestId(tree, 'source-manager-review').length;
  const bulk = await postJson(`${base}/api/account-health/archived-review`);

  assert.deepEqual({
    reviewButtons,
    body: bulk.body,
    confirmedIdentity: repo.getAccount(confirmed).status,
    confirmedHealth: health.repo.getRecord(confirmed).state,
    pendingHealth: health.repo.getRecord(pending).state,
    requests: platform.requests.map((request) => request.path).sort(),
  }, {
    reviewButtons: 0,
    body: { checked: 1, restored: 1 },
    confirmedIdentity: 'archived',
    confirmedHealth: 'disabled',
    pendingHealth: 'active',
    requests: ['/profile/p/94502'],
  });
});
