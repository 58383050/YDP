import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCards, markVisibleRead } from '../../../src/web/shell/notification-model.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { loadSfc } from '../../unit/web/_notification-sfc.js';
import {
  startNotificationServer, insertArtist, insertCandidate, finishCandidateReview, getNotifications,
} from './_blackbox.js';

test('B08-1046/1047 保持同一侧栏，同代际重连保留历史，重启后仅按活动待办重建', async (t) => {
  const srv = await startNotificationServer(t);
  const db1 = srv.openDb();
  const artistId = insertArtist(db1);
  const oldCandidate = insertCandidate(db1, { artistId, platform: 'P', accountUid: 'p1' });
  finishCandidateReview(db1, artistId);
  const workId = Number(db1.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  const addPending = (db, page) => Number(db.prepare(
    "INSERT INTO restore_pending (artist_id, work_id, page_key, target_rel_path, temp_path, reason) VALUES (?, ?, ?, 'a/1.jpg', ?, 'unreadable')",
  ).run(artistId, workId, page, page).lastInsertRowid);
  const oldRestore = addPending(db1, 'p0');

  const ui = { runId: null, model: { units: [] }, visibleKeys: [], revision: 0 };
  const options = loadSfc('shell/NotificationSidebar.vue', {
    exceptionNewCard: () => null,
    requestPanelLocate: () => 0,
    tokens: { layout: {} },
    NotificationUnit: {}, ArchivePendingDialog: {}, BindingCandidateDialog: {},
    ViewportEdge: {},
    applyCards, markVisibleRead,
    fetchNotifications: () => getNotifications(srv),
    setNotificationsUi: (patch) => Object.assign(ui, patch),
  });
  const sidebar = { ui, requested: 0, applied: 0, checkExceptionBatch() {} };
  sidebar.cancelPick = options.methods.cancelPick.bind(sidebar);
  sidebar.load = options.methods.load.bind(sidebar);
  const handlers = createStreamHandlers({
    session: { flush: async () => {} },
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

  const denyRes = await srv.request('POST', `/api/binding-candidates/${oldCandidate}/deny`, {});
  assert.equal(denyRes.status, 200);
  db1.prepare("UPDATE restore_pending SET status = 'discarded' WHERE id = ?").run(oldRestore);
  await sidebar.load();
  await reconnect();
  assert.equal(ui.runId, firstRun);
  assert.deepEqual(entries(), [[`A04:${oldCandidate}`, true], ['A06:all', true]]);

  let resets = 0;
  sidebar.tracker = { stop: () => { resets += 1; } };
  ui.expanded = true;
  db1.close();

  await srv.restart();
  const db2 = srv.openDb();
  const activeCandidate = insertCandidate(db2, { artistId, platform: 'P', accountUid: 'p2' });
  finishCandidateReview(db2, artistId);
  sidebar.pickBatch = [artistId];
  await reconnect();
  assert.equal(sidebar.pickBatch, null);
  assert.notEqual(ui.runId, firstRun);
  assert.equal(resets, 1, '新代际重新观察仍显示的标题');
  assert.deepEqual(entries(), [[`A04:${activeCandidate}`, false]]);
  addPending(db2, 'p1');
  await sidebar.load();
  assert.deepEqual(entries(), [[`A04:${activeCandidate}`, false], ['A06:all', false]]);
});
