// seq 1046 (G19/A04): 点击弱关联待办进人工确认入口；打开只读取，接受／否认才写入，
// 否认后是否独立建档由用户决定；不得与 A03 归档入口互相冒充。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import {
  confirmBindingCandidate, denyBindingCandidate, fetchBindingCandidate,
} from '../../../src/web/shell/notification-api.js';
import { loadSfc, readWeb } from './_notification-sfc.js';

const [archive] = buildCards({ pendingArchives: [{ id: 1 }] });
const [candidate] = buildCards({ bindingCandidates: [{ id: 8 }] });
const action = (card) => entryActionOf({ ...card, solved: false });

function context(calls, emitted) {
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { name: 'NotificationDialog', render: (h) => h('div') },
    fetchBindingCandidate: async (id) => { calls.push(['read', id]); return { status: 'pending', evidence: [] }; },
    confirmBindingCandidate: async (id) => { calls.push(['confirm', id]); },
    denyBindingCandidate: async (id, independent) => { calls.push(['deny', id, independent]); },
  });
  const ctx = { ...options.data(), candidateId: 8, $emit: (name) => emitted.push(name) };
  for (const [name, method] of Object.entries(options.methods)) ctx[name] = method.bind(ctx);
  return ctx;
}

test('B08-1046 A03 与 A04 入口标识互不冒充', () => {
  assert.deepEqual(action(archive), { kind: 'pending-archives' });
  assert.deepEqual(action(candidate), { kind: 'binding-candidate', id: 8 });
  const archives = readWeb('shell/ArchivePendingDialog.vue');
  const binding = readWeb('shell/BindingCandidateDialog.vue');
  assert.doesNotMatch(archives, /BindingCandidate|binding-candidate/);
  assert.doesNotMatch(binding, /ArchiveAccount|PendingArchive|archive-pending/);
});

test('B08-1046 打开入口只读取；接受与否认各经既有决定端点', async () => {
  const calls = [];
  const emitted = [];
  const ctx = context(calls, emitted);
  await ctx.load();
  assert.deepEqual(calls, [['read', 8]]);
  await ctx.accept();
  ctx.independent = true;
  await ctx.deny();
  assert.deepEqual(calls.slice(1), [['confirm', 8], ['deny', 8, true]]);
  assert.deepEqual(emitted, ['changed', 'close', 'changed', 'close']);
});

test('B08-1046 请求路径：读取走通知域，决定走身份域既有端点', async (t) => {
  const sent = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent.push([url, init?.method ?? 'GET', init?.body ? JSON.parse(init.body) : null]);
    return { ok: true, json: async () => ({}) };
  };
  t.after(() => { globalThis.fetch = original; });
  await fetchBindingCandidate(8);
  await confirmBindingCandidate(8);
  await denyBindingCandidate(8, false);
  assert.deepEqual(sent, [
    ['/api/notifications/binding-candidates/8', 'GET', null],
    ['/api/binding-candidates/8/confirm', 'POST', null],
    ['/api/binding-candidates/8/deny', 'POST', { createIndependentArtist: false }],
  ]);
});
