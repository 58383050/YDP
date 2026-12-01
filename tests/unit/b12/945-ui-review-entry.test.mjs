import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSfc, renderSfc, byTestId } from '../web/_notification-sfc.js';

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

test('945 归档复查裁决只由 isArchiveConfirmed 提供', () => {
  const servicesSource = readFileSync(
    new URL('../../../src/server/account-health/routes.js', import.meta.url),
    'utf8',
  );
  const mainSource = readFileSync(
    new URL('../../../src/server/main.js', import.meta.url),
    'utf8',
  );
  const settle = servicesSource.match(/const isSettledDuringReview = [^\n]+/);
  assert.ok(settle, 'isSettledDuringReview 应保留单一裁决入口');
  assert.match(settle[0], /isArchiveConfirmed\(accountId\)/);
  const spell = (codes) => String.fromCodePoint(...codes);
  const deadNames = new RegExp([
    spell([97, 114, 99, 104, 105, 118, 101, 67, 111, 110, 102, 105, 114, 109, 101, 100, 83, 105, 110, 99, 101]),
    spell([99, 117, 114, 114, 101, 110, 116, 69, 118, 101, 110, 116, 73, 100]),
    spell([115, 116, 97, 114, 116, 101, 100, 69, 118, 101, 110, 116, 73, 100]),
    spell([97, 114, 99, 104, 105, 118, 101, 69, 118, 101, 110, 116, 115]),
  ].join('|'));
  const deadInjection = new RegExp(spell([97, 114, 99, 104, 105, 118, 101, 69, 118, 101, 110, 116, 115]));
  assert.doesNotMatch(servicesSource, deadNames);
  assert.doesNotMatch(mainSource, deadInjection);
});
