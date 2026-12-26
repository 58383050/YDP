// 492 plan(3)/plan(5) 与 498 导入导出黑盒集成用例（经真实 API #8/#9）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer, startServer } from '../../helpers/server-contract.mjs';
import { call, registerArtist, getItem, findItem, getAttribution } from './_fixture.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-io-' });

test('492 导出：台账全量（items/decisions/proposals），重复提交刷新不产生无声重复', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { body } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '81001', evidence: [{ type: 'source', sourceId: 'y:81001' }] } });
  await call(srv, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  const again = await call(srv, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'pause' } });
  assert.equal(again.status, 200);
  const exported = await call(srv, '/api/review/records/export');
  assert.equal(exported.status, 200);
  assert.ok(Array.isArray(exported.body.items) && exported.body.items.length >= 1);
  assert.ok(exported.body.decisions.length >= 2);
  assert.ok(Array.isArray(exported.body.proposals));
  const ids = exported.body.decisions.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('498 新记录重新核实；导入刷新不无声覆盖；旧作用域决定不反向撤销', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { body } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '82001', evidence: [{ type: 'source', sourceId: 'y:82001' }] } });
  await call(srv, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  assert.equal(getAttribution(db, 82001).mainArtistId, artist);
  const fresh = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'source_link', subjectKey: 'y:82001', evidence: [{ type: 'source', sourceWorkId: 'y-new' }] },
  });
  assert.equal(fresh.body.item.status, 'open');
  const imp = await call(srv, '/api/review/records/import', {
    method: 'POST',
    body: {
      items: [{ id: body.item.id, kind: 'work_owner_pending', subjectKey: '82001' }],
      decisions: [{ itemId: body.item.id, verdict: 'confirm', at: '2025-06-01T00:00:00Z' }],
    },
  });
  assert.deepEqual(imp.body, { imported: 0, merged: 1 });
  const existing = getItem(db, body.item.id);
  assert.equal(existing.status, 'resolved');
  const ref = existing.evidence.find((e) => e.type === 'import_reference');
  assert.equal(ref.importedDecisions[0].at, '2025-06-01T00:00:00Z');
  assert.equal(getAttribution(db, 82001).mainArtistId, artist);

  const imp2 = await call(srv, '/api/review/records/import', {
    method: 'POST',
    body: { items: [{ kind: 'artist_label', subjectKey: '82002', evidence: [{ type: 'reception' }] }] },
  });
  assert.deepEqual(imp2.body, { imported: 1, merged: 0 });
  assert.equal(findItem(db, 'artist_label', '82002').status, 'open');

  const bad = await call(srv, '/api/review/records/import', {
    method: 'POST',
    body: { items: [{ kind: 'nope_kind', subjectKey: 'x' }] },
  });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'invalid_records');
});

test('492/498 导入历史决策与来源证据/备注作为追溯参考：再次导出可取回，不伪造成当前结论', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-m4-io-hist-' });
  const db = srv.openDb();
  const decisions = Array.from({ length: 7 }, (_, i) => ({
    itemId: 7, verdict: 'confirm', at: `2025-06-0${i + 1}T00:00:00Z`, payload: { operator: 'legacy' },
  }));
  const file = {
    items: [{
      id: 7, kind: 'work_owner_pending', subjectKey: '84001', status: 'resolved',
      note: '导入备注原文', evidence: [{ type: 'coop', authorUid: 'u-9' }],
    }],
    decisions,
  };
  const imp = await call(srv, '/api/review/records/import', { method: 'POST', body: file });
  assert.deepEqual(imp.body, { imported: 1, merged: 0 });
  const item = findItem(db, 'work_owner_pending', '84001');
  assert.equal(item.status, 'open');
  assert.equal(item.evidence.some((e) => e.type === 'coop'), false);
  const ref = item.evidence.find((e) => e.type === 'import_reference');
  assert.deepEqual(ref.sourceEvidence, [{ type: 'coop', authorUid: 'u-9' }]);
  assert.equal(ref.importedDecisions.length, 7);
  assert.equal(ref.importedDecisions[6].at, '2025-06-07T00:00:00Z');
  assert.equal(ref.sourceNote, '导入备注原文');

  const exported = await call(srv, '/api/review/records/export');
  const exportedItem = exported.body.items.find((r) => r.subjectKey === '84001');
  assert.equal(exportedItem.evidence.find((e) => e.type === 'import_reference').importedDecisions.length, 7);
  assert.equal(exported.body.decisions.length, 0);

  const fresh = await startServer(t, { prefix: 'r275-m4-io-fresh-' });
  const freshDb = fresh.openDb();
  const imp2 = await call(fresh, '/api/review/records/import', { method: 'POST', body: exported.body });
  assert.deepEqual(imp2.body, { imported: 1, merged: 0 });
  const freshItem = findItem(freshDb, 'work_owner_pending', '84001');
  const freshRef = freshItem.evidence.find((e) => e.type === 'import_reference');
  assert.equal(freshRef.sourceEvidence.some((e) => e.type === 'import_reference' && e.importedDecisions.length === 7), true);
  assert.equal(freshItem.evidence.some((e) => e.type === 'coop'), false);
});

test('492/498 同键合并保留被导入来源的原始证据与备注原文，不覆盖当前状态', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { body } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '85001', evidence: [{ type: 'source', sourceId: 'y:85001' }] } });
  await call(srv, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  const noteBefore = getItem(db, body.item.id).note;
  const imp = await call(srv, '/api/review/records/import', {
    method: 'POST',
    body: {
      items: [{
        id: body.item.id, kind: 'work_owner_pending', subjectKey: '85001',
        note: '导入备注原文', evidence: [{ type: 'reception', detail: '历史来源' }],
      }],
      decisions: [{ itemId: body.item.id, verdict: 'confirm', at: '2025-06-01T00:00:00Z', payload: { note: '历史结论' } }],
    },
  });
  assert.deepEqual(imp.body, { imported: 0, merged: 1 });
  const item = getItem(db, body.item.id);
  assert.equal(item.status, 'resolved');
  assert.equal(item.note, noteBefore);
  const ref = item.evidence.find((e) => e.type === 'import_reference');
  assert.equal(ref.sourceNote, '导入备注原文');
  assert.deepEqual(ref.sourceEvidence, [{ type: 'reception', detail: '历史来源' }]);
  assert.equal(ref.importedDecisions.length, 1);

  const exported = await call(srv, '/api/review/records/export');
  const exportedRef = exported.body.items
    .find((r) => r.id === body.item.id)
    .evidence.find((e) => e.type === 'import_reference');
  assert.equal(exportedRef.importedDecisions[0].payload.note, '历史结论');
  assert.deepEqual(exportedRef.sourceEvidence, [{ type: 'reception', detail: '历史来源' }]);
  assert.equal(exportedRef.sourceNote, '导入备注原文');
});

test('492/493 真实导出再导入：导出文件可由导入控件原样导回（round-trip）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-m4-io-rt1-' });
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { body } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '83001', evidence: [{ type: 'source', sourceId: 'y:83001' }] } });
  await call(srv, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  const exported = await call(srv, '/api/review/records/export');
  assert.equal(exported.status, 200);
  const imp = await call(srv, '/api/review/records/import', { method: 'POST', body: exported.body });
  assert.equal(imp.status, 200);
  assert.deepEqual(imp.body, { imported: 0, merged: 1 });
  assert.equal(getItem(db, body.item.id).status, 'resolved');

  const fresh = await startServer(t, { prefix: 'r275-m4-io-rt2-' });
  const freshDb = fresh.openDb();
  const imp2 = await call(fresh, '/api/review/records/import', { method: 'POST', body: exported.body });
  assert.equal(imp2.status, 200);
  assert.equal(imp2.body.imported, 1);
  assert.equal(findItem(freshDb, 'work_owner_pending', '83001').status, 'open');
});

test('492/497 导入历史回执不进当前证据流：新批准可读、撤销不受历史 repair_execution 串用', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-m4-io-rep-' });
  const db = srv.openDb();
  const file = {
    items: [{
      id: 7, kind: 'file_repair', subjectKey: 'plan-legacy', status: 'resolved',
      evidence: [
        { type: 'repair_plan', plan: { count: 1, items: [{ sourceRelPath: 'legacy.jpg', targetRelPath: 'old/legacy.jpg' }] } },
        { type: 'repair_execution', decisionId: 1, applied: 1 },
      ],
    }],
    decisions: [{ itemId: 7, verdict: 'confirm', at: '2025-06-01T00:00:00Z', payload: { operator: 'legacy' } }],
  };
  const imp = await call(srv, '/api/review/records/import', { method: 'POST', body: file });
  assert.deepEqual(imp.body, { imported: 1, merged: 0 });
  const item = findItem(db, 'file_repair', 'plan-legacy');
  assert.equal(item.status, 'open');
  assert.equal(item.evidence.some((e) => e.type === 'repair_plan' || e.type === 'repair_execution'), false);
  assert.equal(item.evidence.find((e) => e.type === 'import_reference').sourceEvidence.length, 2);
  assert.equal((await call(srv, '/api/review/items?subject=plan-legacy')).body.items[0].item.repairPlan, null);

  await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'file_repair', subjectKey: 'plan-legacy', evidence: [{ type: 'repair_plan', plan: { count: 1, items: [{ sourceRelPath: 'legacy.jpg', targetRelPath: 'new/legacy.jpg' }] } }] },
  });
  const digest = (await call(srv, '/api/review/items?subject=plan-legacy')).body.items[0].item.repairPlan.digest;
  const ap = await call(srv, `/api/review/items/${item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { planDigest: digest } },
  });
  assert.equal(ap.status, 200);
  assert.equal(ap.body.decision.id, 1);

  const undo = await call(srv, '/api/review/decisions/1/undo', { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
});
