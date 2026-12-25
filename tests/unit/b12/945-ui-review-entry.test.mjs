import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { loadSfc, renderSfc, byTestId } from '../web/_notification-sfc.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-945-' });

const SourceReminders = { name: 'SourceReminders', render: (h) => h('div') };
const tokens = { colors: { light: {}, dark: {} }, layout: {} };

function modal(accounts) {
  const options = loadSfc('artist-panel/SourceManagerModal.vue', { SourceReminders, tokens });
  options.computed.cssVars = () => ({});
  const panel = { artists: [{ artistId: 7, name: '画师', accounts }] };
  return renderSfc(options, { artistId: 7, panel });
}

function stubFetch() {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, method: init?.method ?? 'GET', body: init?.body ?? null });
    return { ok: true, json: async () => ({ checked: 1, restored: 1 }) };
  };
  return { calls, restore: () => { globalThis.fetch = original; } };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

test('945 已归档账号的恢复入口走复查，不直写 active', async () => {
  const archived = { id: 41, platform: 'P', accountUid: 'u41', displayName: 'n41', status: 'archived', archiveConfirmed: false, health: { state: 'disabled' } };
  const { tree } = modal([archived]);
  const review = byTestId(tree, 'source-manager-review');
  const direct = byTestId(tree, 'source-manager-restore');
  assert.equal(review.length, 1, '归档账号显示复查恢复');
  assert.equal(direct.length, 0, '归档账号不再显示直写恢复');

  const fetchStub = stubFetch();
  try {
    review[0].data.on.click();
    await flush();
    await flush();
  } finally {
    fetchStub.restore();
  }
  assert.deepEqual(fetchStub.calls, [{ url: '/api/accounts/41/archived-review', method: 'POST', body: null }]);
  assert.equal(fetchStub.calls.some((call) => call.method === 'PATCH'), false, '不得直写 active');
});

test('945 待归档确认仍走既有拒绝归档决定，不误用复查入口', async () => {
  const pending = { id: 42, platform: 'P', accountUid: 'u42', displayName: 'n42', status: 'pending_archive', health: { state: 'active' } };
  const { tree } = modal([pending]);
  assert.equal(byTestId(tree, 'source-manager-review').length, 0);
  const direct = byTestId(tree, 'source-manager-restore');
  assert.equal(direct.length, 1);

  const fetchStub = stubFetch();
  try {
    direct[0].data.on.click();
    await flush();
    await flush();
  } finally {
    fetchStub.restore();
  }
  assert.deepEqual(fetchStub.calls, [{
    url: '/api/accounts/42',
    method: 'PATCH',
    body: JSON.stringify({ status: 'active' }),
  }]);
});

test('945 archiveConfirmed account has no review button even when health is disabled', () => {
  const archived = {
    id: 43, platform: 'P', accountUid: 'u43', displayName: 'n43',
    status: 'archived', archiveConfirmed: true, health: { state: 'disabled' },
  };
  const { tree } = modal([archived]);
  assert.equal(byTestId(tree, 'source-manager-review').length, 0);
  assert.equal(byTestId(tree, 'source-manager-restore').length, 0);
});

test('945 归档复查裁决以 archive_confirmed 事实为准：已确认归档账号被排除，未确认账号仍进入复查', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (7, '{}', 'confirmed')").run();
    db.prepare("INSERT INTO account (id, artist_id, platform, account_uid, status) VALUES (41, 7, 'P', 'u41', 'archived')").run();
    db.prepare("INSERT INTO account (id, artist_id, platform, account_uid, status) VALUES (43, 7, 'P', 'u43', 'archived')").run();
    db.prepare("INSERT INTO account_check (account_id, kind, state, version, plan) VALUES (41, 'homepage_probe', 'disabled', 1, '{}')").run();
    db.prepare("INSERT INTO account_check (account_id, kind, state, version, plan) VALUES (43, 'homepage_probe', 'disabled', 1, '{}')").run();
    db.prepare("INSERT INTO identity_event (kind, subject, detail) VALUES ('archive_confirmed', 'account:43', 'artist:7')").run();
  } finally {
    db.close();
  }

  const confirmedRes = await srv.request('POST', '/api/accounts/43/archived-review', {});
  assert.equal(confirmedRes.status, 200);
  assert.deepEqual(confirmedRes.body, { checked: 0, restored: 0 }, '已确认归档账号永久退出复查');

  const unconfirmedRes = await srv.request('POST', '/api/accounts/41/archived-review', {});
  assert.equal(unconfirmedRes.status, 200);
  assert.equal(unconfirmedRes.body.checked, 1, '未确认归档账号仍可进入复查');
});
