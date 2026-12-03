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

test('945-archive-confirmed after manual disable keeps user-confirmed archive', async (t) => {
  const platform = await fakePlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-945-confirmed-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist({ status: 'confirmed' });
  const accountId = writeBinding(repo, { artistId, platform: 'p', accountUid: '94501', origin: 'manual' }).account.id;
  platform.set('/profile/p/94501', profileReply('94501'));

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

  const disable = await postJson(`${base}/api/accounts/${accountId}/action`, { action: 'disable' });
  assert.equal(disable.body.applied, true);
  const pending = await fetch(`${base}/api/accounts/${accountId}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'pending_archive' }),
  });
  assert.equal(pending.status, 200);
  const notices = await fetch(`${base}/api/notifications/pending-archives`).then((r) => r.json());
  assert.equal(notices.items.some((item) => item.accountId === accountId), true);
  const confirm = await fetch(`${base}/api/accounts/${accountId}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'archived', confirmArchive: true }),
  });
  assert.equal(confirm.status, 200);

  const panel = await fetch(`${base}/api/artist-panel`).then((r) => r.json());
  const row = panel.artists.find((artist) => artist.artistId === artistId).accounts
    .find((account) => account.id === accountId);
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const { tree } = renderSfc(options, { artistId, panel: { artists: [{ artistId, name: 'artist', accounts: [row] }] } });
  const reviewButtons = byTestId(tree, 'source-manager-review').length;
  const individual = await postJson(`${base}/api/accounts/${accountId}/archived-review`);

  assert.deepEqual({
    reviewButtons,
    body: individual.body,
    identity: repo.getAccount(accountId).status,
    health: health.repo.getRecord(accountId).state,
    requests: platform.requests.map((request) => request.path),
  }, {
    reviewButtons: 0,
    body: { checked: 0, restored: 0 },
    identity: 'archived',
    health: 'disabled',
    requests: [],
  });
});
