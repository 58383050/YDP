// 492 plan(3)/plan(5) 与 498 导入导出集成用例（经真实 API #8/#9）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

test('492 导出：台账全量（items/decisions/proposals），重复提交刷新不产生无声重复', async (t) => {
  const { routes, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { body } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '81001', evidence: [{ type: 'source', sourceId: 'y:81001' }] } });
  await call(base, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  // 重复提交同一结论（网络故障/刷新场景）：追加新行、不无声去重也不丢证据
  const again = await call(base, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'pause' } });
  assert.equal(again.status, 200);
  const exported = await call(base, '/api/review/records/export');
  assert.equal(exported.status, 200);
  assert.ok(Array.isArray(exported.body.items) && exported.body.items.length >= 1);
  assert.ok(exported.body.decisions.length >= 2);
  assert.ok(Array.isArray(exported.body.proposals));
  const ids = exported.body.decisions.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length); // 无重复行
});

test('498 新记录重新核实；导入刷新不无声覆盖；旧作用域决定不反向撤销', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  // 旧记录 + 旧结论（合法作用域内有效）
  const { body } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '82001', evidence: [{ type: 'source', sourceId: 'y:82001' }] } });
  await call(base, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  assert.equal(attributionRepo.getAttribution(82001).mainArtistId, artist);
  // 新发现同画师同 PID 的另一来源记录：按新记录证据范围重新核实（不标已人工核实）
  const fresh = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'source_link', subjectKey: 'y:82001', evidence: [{ type: 'source', sourceWorkId: 'y-new' }] },
  });
  assert.equal(fresh.body.item.status, 'open'); // 新记录一律 open 待核
  // 导入旧 JSON：文件契约＝导出形状 {items, decisions}（同一事实单一表示）；已存在 subject →
  // 保留现况、旧结论仅作证据引用并入
  const imp = await call(base, '/api/review/records/import', {
    method: 'POST',
    body: {
      items: [{ id: body.item.id, kind: 'work_owner_pending', subjectKey: '82001' }],
      decisions: [{ itemId: body.item.id, verdict: 'confirm', at: '2025-06-01T00:00:00Z' }],
    },
  });
  assert.deepEqual(imp.body, { imported: 0, merged: 1 });
  const existing = attributionRepo.getItem(body.item.id);
  assert.equal(existing.status, 'resolved'); // 新审核状态不被无声覆盖
  const ref = existing.evidence.find((e) => e.type === 'import_reference');
  assert.equal(ref.importedDecisions[0].at, '2025-06-01T00:00:00Z'); // 旧结论作证据引用保存
  // 旧作用域决定不被反向撤销：归属行原样保留
  assert.equal(attributionRepo.getAttribution(82001).mainArtistId, artist);
  // 导入的新记录（无既有 subject）→ open，重新核实
  const imp2 = await call(base, '/api/review/records/import', {
    method: 'POST',
    body: { items: [{ kind: 'artist_label', subjectKey: '82002', evidence: [{ type: 'reception' }] }] },
  });
  assert.deepEqual(imp2.body, { imported: 1, merged: 0 });
  assert.equal(attributionRepo.findItem('artist_label', '82002').status, 'open');
  // 清单外 kind → 400 invalid_records
  const bad = await call(base, '/api/review/records/import', {
    method: 'POST',
    body: { items: [{ kind: 'nope_kind', subjectKey: 'x' }] },
  });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'invalid_records');
});

test('492/498 导入历史决策与来源证据/备注作为追溯参考：再次导出可取回，不伪造成当前结论', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const decisions = Array.from({ length: 7 }, (_, i) => ({
    itemId: 7,
    verdict: 'confirm',
    at: `2025-06-0${i + 1}T00:00:00Z`,
    payload: { operator: 'legacy' },
  }));
  const file = {
    items: [{
      id: 7,
      kind: 'work_owner_pending',
      subjectKey: '84001',
      status: 'resolved',
      note: '导入备注原文',
      evidence: [{ type: 'coop', authorUid: 'u-9' }],
    }],
    decisions,
  };
  const imp = await call(base, '/api/review/records/import', { method: 'POST', body: file });
  assert.deepEqual(imp.body, { imported: 1, merged: 0 });
  const item = attributionRepo.findItem('work_owner_pending', '84001');
  assert.equal(item.status, 'open'); // 新记录一律 open 重新核实（498）
  // 历史证据只进参考条目（同一表示），不进入当前证据流
  assert.equal(item.evidence.some((e) => e.type === 'coop'), false);
  const ref = item.evidence.find((e) => e.type === 'import_reference');
  assert.deepEqual(ref.sourceEvidence, [{ type: 'coop', authorUid: 'u-9' }]); // 原始来源证据在参考内可取回
  assert.equal(ref.importedDecisions.length, 7); // 7 条历史决策逐条保留作追溯参考
  assert.equal(ref.importedDecisions[6].at, '2025-06-07T00:00:00Z');
  assert.equal(ref.sourceNote, '导入备注原文'); // 来源备注原文保留
  // 再次导出：历史参考随记录可取回；历史不是当前结论（decisions 不被伪造）
  const exported = await call(base, '/api/review/records/export');
  const exportedItem = exported.body.items.find((r) => r.subjectKey === '84001');
  assert.equal(exportedItem.evidence.find((e) => e.type === 'import_reference').importedDecisions.length, 7);
  assert.equal(exported.body.decisions.length, 0);
  // 导出文件导入另一个空库：同一份历史参考仍可取回（二次导入按同一规则——上一轮参考
  // 属来源证据原文，进本轮参考的 sourceEvidence，历史决策链条不丢失、不提升为当前结论）
  const fresh = attributionServerFixture(t);
  const freshBase = await startServer(t, fresh.routes);
  const imp2 = await call(freshBase, '/api/review/records/import', { method: 'POST', body: exported.body });
  assert.deepEqual(imp2.body, { imported: 1, merged: 0 });
  const freshItem = fresh.attributionRepo.findItem('work_owner_pending', '84001');
  const freshRef = freshItem.evidence.find((e) => e.type === 'import_reference');
  assert.equal(freshRef.sourceEvidence.some((e) => e.type === 'import_reference' && e.importedDecisions.length === 7), true);
  assert.equal(freshItem.evidence.some((e) => e.type === 'coop'), false); // 历史证据仍不入当前证据流
});

test('492/498 同键合并保留被导入来源的原始证据与备注原文，不覆盖当前状态', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { body } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '85001', evidence: [{ type: 'source', sourceId: 'y:85001' }] } });
  await call(base, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  const noteBefore = attributionRepo.getItem(body.item.id).note;
  const imp = await call(base, '/api/review/records/import', {
    method: 'POST',
    body: {
      items: [{
        id: body.item.id,
        kind: 'work_owner_pending',
        subjectKey: '85001',
        note: '导入备注原文',
        evidence: [{ type: 'reception', detail: '历史来源' }],
      }],
      decisions: [{ itemId: body.item.id, verdict: 'confirm', at: '2025-06-01T00:00:00Z', payload: { note: '历史结论' } }],
    },
  });
  assert.deepEqual(imp.body, { imported: 0, merged: 1 });
  const item = attributionRepo.getItem(body.item.id);
  assert.equal(item.status, 'resolved'); // 当前审核状态不被覆盖
  assert.equal(item.note, noteBefore); // 当前备注不被覆盖
  const ref = item.evidence.find((e) => e.type === 'import_reference');
  assert.equal(ref.sourceNote, '导入备注原文'); // 来源备注原文保留
  assert.deepEqual(ref.sourceEvidence, [{ type: 'reception', detail: '历史来源' }]); // 来源证据原文保留
  assert.equal(ref.importedDecisions.length, 1);
  // 再次导出取回同一份历史参考（含来源证据与备注）
  const exported = await call(base, '/api/review/records/export');
  const exportedRef = exported.body.items
    .find((r) => r.id === body.item.id)
    .evidence.find((e) => e.type === 'import_reference');
  assert.equal(exportedRef.importedDecisions[0].payload.note, '历史结论');
  assert.deepEqual(exportedRef.sourceEvidence, [{ type: 'reception', detail: '历史来源' }]);
  assert.equal(exportedRef.sourceNote, '导入备注原文');
});

test('492/493 真实导出再导入：导出文件可由导入控件原样导回（round-trip）', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { body } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '83001', evidence: [{ type: 'source', sourceId: 'y:83001' }] } });
  await call(base, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'confirm', payload: { mainArtistId: artist } } });
  // 导出（#8 只读面）→ 同一文件对象提交导入端点（#9）：契约一致，不得 invalid_records
  const exported = await call(base, '/api/review/records/export');
  assert.equal(exported.status, 200);
  const imp = await call(base, '/api/review/records/import', { method: 'POST', body: exported.body });
  assert.equal(imp.status, 200);
  assert.deepEqual(imp.body, { imported: 0, merged: 1 }); // 已存在 subject 并入，不无声覆盖
  assert.equal(attributionRepo.getItem(body.item.id).status, 'resolved'); // 现况不被导入覆盖
  // 导出文件导入到无既有记录的库：新记录一律 open 重新核实（498）
  const fresh = attributionServerFixture(t);
  const freshBase = await startServer(t, fresh.routes);
  const imp2 = await call(freshBase, '/api/review/records/import', { method: 'POST', body: exported.body });
  assert.equal(imp2.status, 200);
  assert.equal(imp2.body.imported, 1);
  assert.equal(fresh.attributionRepo.findItem('work_owner_pending', '83001').status, 'open');
});

test('492/497 导入历史回执不进当前证据流：新批准可读、撤销不受历史 repair_execution 串用', async (t) => {
  const { routes, attributionRepo, review } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  // 历史文件：file_repair 记录带旧清单与已执行回执（decisionId=1），另有历史结论
  const file = {
    items: [{
      id: 7,
      kind: 'file_repair',
      subjectKey: 'plan-legacy',
      status: 'resolved',
      evidence: [
        { type: 'repair_plan', plan: { count: 1, items: [{ sourceRelPath: 'legacy.jpg', targetRelPath: 'old/legacy.jpg' }] } },
        { type: 'repair_execution', decisionId: 1, applied: 1 },
      ],
    }],
    decisions: [{ itemId: 7, verdict: 'confirm', at: '2025-06-01T00:00:00Z', payload: { operator: 'legacy' } }],
  };
  const imp = await call(base, '/api/review/records/import', { method: 'POST', body: file });
  assert.deepEqual(imp.body, { imported: 1, merged: 0 });
  const item = attributionRepo.findItem('file_repair', 'plan-legacy');
  assert.equal(item.status, 'open'); // 历史状态不复活
  // 当前证据流不含历史清单/历史回执（只在参考条目内）→ 不参与当前判定
  assert.equal(item.evidence.some((e) => e.type === 'repair_plan' || e.type === 'repair_execution'), false);
  assert.equal(item.evidence.find((e) => e.type === 'import_reference').sourceEvidence.length, 2);
  assert.equal(review.listView({ subject: 'plan-legacy' }).items[0].item.repairPlan, null);
  // 对导入事项追加新清单并批准：新库新决定 ID 恰为 1，与历史回执 ID 碰撞（前提构造）
  await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'file_repair', subjectKey: 'plan-legacy', evidence: [{ type: 'repair_plan', plan: { count: 1, items: [{ sourceRelPath: 'legacy.jpg', targetRelPath: 'new/legacy.jpg' }] } }] },
  });
  const digest = review.listView({ subject: 'plan-legacy' }).items[0].item.repairPlan.digest;
  const ap = await call(base, `/api/review/items/${item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { planDigest: digest } },
  });
  assert.equal(ap.status, 200);
  assert.equal(ap.body.decision.id, 1); // 与历史回执 decisionId=1 同号（碰撞前提成立）
  // 消费点（repairApproval.read）不得把新批准误判为 repair_already_executed
  assert.equal(review.repairApproval.read(1).decisionId, 1);
  // 撤销判定不受历史回执影响：未执行过的新批准可真实撤销
  const undo = await call(base, '/api/review/decisions/1/undo', { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
});
