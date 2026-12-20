import { finishCandidateReview } from '../../../src/server/identity/candidate-review.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { autoAssociate, denyCandidate, registerArtist } from '../../../src/server/identity/binding.js';
import { createPendingRestore } from '../../../src/server/restore/pending.js';
import { notificationEnv } from './_fixture.js';
import { applyCards, markVisibleRead } from '../../../src/web/shell/notification-model.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { loadSfc } from '../../unit/web/_notification-sfc.js';

test('B08-1046/1047 保持同一侧栏，同代际重连保留历史，重启后仅按活动待办重建', async (t) => {
  const env = notificationEnv(t);
  const downloadOf = (db) => ({
    restore: { pending: createPendingRestore({ db, pendingDir: path.join(env.dir, 'pending'), clock: () => 40 }) },
    panel: () => ({ running: [] }),
  });
  const first = await env.boot({ downloadOf });
  let get = first.get;
  const artistId = registerArtist(first.repo);
  const { candidateId: oldCandidate } = autoAssociate(first.repo, { artistId, platform: 'P', accountUid: 'p1' });
  assert.equal(finishCandidateReview(first.repo, artistId), true);
  const workId = Number(first.db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  const addPending = (db, page) => Number(db.prepare(
    "INSERT INTO restore_pending (artist_id, work_id, page_key, target_rel_path, temp_path, reason) VALUES (?, ?, ?, 'a/1.jpg', ?, 'unreadable')",
  ).run(artistId, workId, page, page).lastInsertRowid);
  const oldRestore = addPending(first.db, 'p0');
  const ui = { runId: null, model: { units: [] }, visibleKeys: [], revision: 0 };
  const options = loadSfc('shell/NotificationSidebar.vue', {
    exceptionNewCard: () => null,
    requestPanelLocate: () => 0,
    tokens: { layout: {} },
    NotificationUnit: {}, ArchivePendingDialog: {}, BindingCandidateDialog: {},
    ViewportEdge: {},
    applyCards, markVisibleRead,
    fetchNotifications: () => get('/api/notifications'),
    setNotificationsUi: (patch) => Object.assign(ui, patch),
  });
  // 本用例只验同代际重连的 run 历史：提示批次的收口另有 191-sidebar-batch-resolve 覆盖。
  const sidebar = { ui, requested: 0, applied: 0, checkExceptionBatch() {} };
  sidebar.cancelPick = options.methods.cancelPick.bind(sidebar);
  sidebar.load = options.methods.load.bind(sidebar);
  const handlers = createStreamHandlers({
    session: { flush: async () => {} },
    bumpNotificationsRevision() {},
    onDownload() {},
    bumpNotificationsRevision: () => { ui.revision += 1; },
  });
  async function reconnect() {
    await handlers.open();
    await options.watch['ui.revision'].call(sidebar);
  }
  const entries = () => ui.model.units.flatMap((unit) =>
    unit.entries.map(({ key, solved }) => [key, solved])).sort((a, b) => a[0].localeCompare(b[0]));

  await sidebar.load();
  const firstRun = ui.runId;
  assert.equal(typeof firstRun, 'string');
  denyCandidate(first.repo, oldCandidate);
  downloadOf(first.db).restore.pending.discard(oldRestore);
  await sidebar.load();
  await reconnect();
  assert.equal(ui.runId, firstRun);
  assert.deepEqual(entries(), [[`A04:${oldCandidate}`, true], ['A06:all', true]]);

  let resets = 0;
  sidebar.tracker = { stop: () => { resets += 1; } };
  ui.expanded = true;
  first.db.close();
  const second = await env.boot({ downloadOf });
  get = second.get;
  const { candidateId: activeCandidate } = autoAssociate(second.repo, { artistId, platform: 'P', accountUid: 'p2' });
  assert.equal(finishCandidateReview(second.repo, artistId), true);
  sidebar.pickBatch = [artistId];
  await reconnect();
  assert.equal(sidebar.pickBatch, null);
  assert.notEqual(ui.runId, firstRun);
  assert.equal(resets, 1, '新代际重新观察仍显示的标题');
  assert.deepEqual(entries(), [[`A04:${activeCandidate}`, false]]);
  addPending(second.db, 'p1');
  await sidebar.load();
  assert.deepEqual(entries(), [[`A04:${activeCandidate}`, false], ['A06:all', false]]);
});
