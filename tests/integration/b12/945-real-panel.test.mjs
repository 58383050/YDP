import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { requestArchive, writeBinding } from '../../../src/server/identity/binding.js';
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

test('945 复查只处理人工停用账号：健康域恢复，身份状态不被复查改写，UI 入口经复查', async (t) => {
  const platform = await fakePlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-945-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const created = [];
  const artistId = repo.createArtist({ status: 'confirmed' });
  const manual = writeBinding(repo, { artistId, platform: 'p', accountUid: '94501', origin: 'manual' }).account.id;
  const permanent = writeBinding(repo, { artistId, platform: 'p', accountUid: '94502', origin: 'manual' }).account.id;
  const pendingAccount = writeBinding(repo, { artistId, platform: 'p', accountUid: '94503', origin: 'manual' }).account.id;
  const manualArchived = writeBinding(repo, { artistId, platform: 'p', accountUid: '94504', origin: 'manual' }).account.id;
  requestArchive(repo, pendingAccount);
  platform.set('/profile/p/94501', profileReply('94501'));
  platform.set('/profile/p/94502', profileReply('94502'));
  platform.set('/profile/p/94503', profileReply('94503'));
  platform.set('/profile/p/94504', profileReply('94504'));

  const health = createAccountHealthServices({
    db,
    clock: () => 1_700_000_000_000,
    baseUrl: platform.baseUrl,
    publish: (detail) => created.push(detail),
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
    archiveConfirmedOf: (id) => repo.listEvents("archive_confirmed").some((event) => event.subject === `account:${id}`),
  });
  const routes = createRoutes({
    repo,
    library: { repo: createLibraryRepository(db), pathConfig: { root: () => path.join(dir, 'library') }, scanner: {}, presence: {}, repairApproval: null },
    health,
    stream: { publish() {}, close() {} },
    publishPanel: (detail) => created.push(detail),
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
  assert.equal(disable.status, 200);
  assert.equal(disable.body.applied, true);
  const disableArchived = await postJson(`${base}/api/accounts/${manualArchived}/action`, { action: 'disable' });
  assert.equal(disableArchived.body.applied, true);
  assert.equal(repo.getAccount(manualArchived).status, 'active', '复查对象只能来自健康停用，身份仍为 active');

  const panel = await fetch(base + '/api/artist-panel').then((res) => res.json());
  const options = loadSfc('artist-panel/SourceManagerModal.vue', {
    SourceReminders: { name: 'SourceReminders', render: (h) => h('div') },
    tokens: { colors: { light: {}, dark: {} }, layout: {} },
  });
  options.computed.cssVars = () => ({});
  const realArtist = panel.artists.find((artist) => artist.artistId === artistId);
  const uiRows = Object.fromEntries(realArtist.accounts.map((account) => {
    const { tree } = renderSfc(options, { artistId, panel: { artists: [{ ...realArtist, accounts: [account] }] } });
    return [account.accountUid, {
      identity: account.status, health: account.health.state,
      review: byTestId(tree, 'source-manager-review').length,
      displayed: byTestId(tree, 'source-manager-status')[0].children[0].text.trim(),
    }];
  }));
  console.log(JSON.stringify(uiRows));
  assert.deepEqual(uiRows['94501'], { identity: 'active', health: 'disabled', review: 1, displayed: '已归档' },
    '真实手动停用必须在来源管理显示归档及复查入口');
  const review = await postJson(`${base}/api/account-health/archived-review`);
  assert.deepEqual(review.body, { checked: 2, restored: 2 }, '只复查两名人工停用账号');
  assert.equal(health.repo.getRecord(manual).state, 'active', '人工停用账号经健康域恢复');
  assert.equal(health.repo.getRecord(manualArchived).state, 'active');
  assert.equal(repo.getAccount(manualArchived).status, 'active', '复查只恢复健康状态，不改写身份状态');
  assert.equal(repo.getAccount(permanent).status, 'active', '非健康停用账号不进入复查');
  assert.equal(repo.getAccount(pendingAccount).status, 'pending_archive', '待归档确认保持');
  assert.deepEqual(
    platform.requests.map((request) => request.path).sort(),
    ['/profile/p/94501', '/profile/p/94504'],
    '只探测人工停用账号，不探测永久注销归档',
  );
  assert.equal(created.some((entry) => entry.kind === 'archived-review'), true);

  const pending = await fetch(`${base}/api/notifications/pending-archives`).then((response) => response.json());
  assert.deepEqual(pending.items.map((item) => item.accountId), [pendingAccount], '通知清单与同一 SQLite 状态同步');
  const again = await postJson(`${base}/api/account-health/archived-review`);
  assert.equal(again.body.checked, 0, '低频复查周期未到不重复检查');

  // 界面「复查恢复」入口：单账号即时复查，不直写 active；非健康停用账号返回 0。
  const redisable = await postJson(`${base}/api/accounts/${manual}/action`, { action: 'disable' });
  assert.equal(redisable.body.applied, true);
  const uiReview = await postJson(`${base}/api/accounts/${manual}/archived-review`);
  assert.deepEqual(uiReview.body, { checked: 1, restored: 1 });
  assert.equal(health.repo.getRecord(manual).state, 'active');
  const permanentReview = await postJson(`${base}/api/accounts/${permanent}/archived-review`);
  assert.deepEqual(permanentReview.body, { checked: 0, restored: 0 }, '非健康停用账号不进入复查');
  assert.equal(repo.getAccount(permanent).status, 'active');
});
