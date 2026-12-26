// 497 批准/执行闭合黑盒集成用例：批准快照+digest 封印 → 经真实 HTTP 执行 →
// 撤销/重复拒绝 → 执行期内容变化 409 → 成败回执关联 decisionId。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { call, getItem, getDecision, listDecisions } from './_fixture.js';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
const getServer = createSharedServer(before, after, { prefix: 'r275-m4-repair-' });

async function planDigestOf(srv, itemId) {
  const list = await call(srv, '/api/review/items');
  const entry = list.body.items.find((e) => e.item.id === itemId);
  return entry.item.repairPlan.digest;
}

async function approvePlan(srv, corrections) {
  const rec = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'file_repair', subjectKey: `plan-${Math.random()}`, payload: { corrections } },
  });
  assert.equal(rec.status, 200);
  const digest = await planDigestOf(srv, rec.body.item.id);
  const dec = await call(srv, `/api/review/items/${rec.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { planDigest: digest } },
  });
  assert.equal(dec.status, 200);
  return dec.body.decision;
}

function lastReceipt(db, decision) {
  return getItem(db, getDecision(db, decision.id).itemId)
    .evidence.filter((e) => e.type === 'repair_execution' && e.decisionId === decision.id)
    .pop();
}

test('497 清单字段（含预期大小）：原真实路径、唯一目标、作品身份、依据、摘要、预期大小、冲突风险', async () => {
  const srv = getServer();
  fs.writeFileSync(path.join(srv.libraryRoot, 'fields-a.jpg'), IMG);
  const res = await call(srv, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'file_repair',
      subjectKey: 'plan-fields',
      payload: {
        corrections: [{
          sourceRelPath: 'fields-a.jpg',
          targetRelPath: '画师乙/fields-b.jpg',
          workIdentity: '144510338',
          originalBasis: '旧目录名',
          correctBasis: '核实结论#1',
        }],
      },
    },
  });
  assert.equal(res.status, 200);
  const plan = res.body.item.evidence.find((e) => e.type === 'repair_plan').plan;
  const field = plan.items[0];
  assert.equal(field.sourceRelPath, 'fields-a.jpg');
  assert.equal(field.targetRelPath, '画师乙/fields-b.jpg');
  assert.equal(field.workIdentity, '144510338');
  assert.equal(field.originalBasis, '旧目录名');
  assert.equal(field.correctBasis, '核实结论#1');
  assert.equal(field.expectedDigest.length, 64);
  assert.equal(field.expectedSize, IMG.length);
  assert.equal(field.sourceExists, true);
  assert.equal(field.targetConflict, false);
});

test('497 批准前操作计数 0：受理+批准动作不产生任何文件操作', async () => {
  const srv = getServer();
  fs.writeFileSync(path.join(srv.libraryRoot, 'w0-a.jpg'), IMG);
  const beforeFiles = fs.readdirSync(srv.libraryRoot).sort();
  const rec = await call(srv, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'file_repair',
      subjectKey: 'plan-w0',
      payload: { corrections: [{ sourceRelPath: 'w0-a.jpg', targetRelPath: 'w0-b.jpg' }] },
    },
  });
  assert.deepEqual(fs.readdirSync(srv.libraryRoot).sort(), beforeFiles);
  const digest = await planDigestOf(srv, rec.body.item.id);
  await call(srv, `/api/review/items/${rec.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { planDigest: digest } },
  });
  assert.deepEqual(fs.readdirSync(srv.libraryRoot).sort(), beforeFiles);
});

test('497 批准后执行校验与回滚：目标冲突→回滚原状；按批准清单执行成功并同步登记', async () => {
  const srv = getServer();
  const db = srv.openDb();
  fs.writeFileSync(path.join(srv.libraryRoot, 'src.jpg'), IMG);
  fs.mkdirSync(path.join(srv.libraryRoot, 'dst'), { recursive: true });
  fs.writeFileSync(path.join(srv.libraryRoot, 'dst', 'x.jpg'), Buffer.from([1]));
  let decision = await approvePlan(srv, [{ sourceRelPath: 'src.jpg', targetRelPath: 'dst/x.jpg' }]);
  let res = await call(srv, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'target_unsafe');
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'src.jpg')), true);
  let receipt = lastReceipt(db, decision);
  assert.equal(receipt.decisionId, decision.id);
  assert.equal(receipt.applied, 0);

  decision = await approvePlan(srv, [{ sourceRelPath: 'src.jpg', targetRelPath: 'dst/y.jpg', workIdentity: 'w1' }]);
  db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (1, ?, 1, 1)').run('src.jpg');
  res = await call(srv, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 200);
  assert.equal(res.body.applied, 1);
  assert.equal(res.body.decisionId, decision.id);
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'dst', 'y.jpg')), true);
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'src.jpg')), false);
  assert.ok(db.prepare('SELECT * FROM local_file WHERE artist_id = 1 AND rel_path = ?').get('dst/y.jpg'));
  receipt = lastReceipt(db, decision);
  assert.equal(receipt.decisionId, decision.id);
  assert.equal(receipt.applied, 1);
});

test('497 执行闭合：按批准清单执行、撤销拒绝、重复拒绝、回执含 decisionId', async () => {
  const srv = getServer();
  const db = srv.openDb();
  fs.writeFileSync(path.join(srv.libraryRoot, 'exec-a.jpg'), IMG);
  const decision = await approvePlan(srv, [{ sourceRelPath: 'exec-a.jpg', targetRelPath: 'exec-b/b.jpg' }]);
  await call(srv, `/api/review/decisions/${decision.id}/undo`, { method: 'POST' });
  let res = await call(srv, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'plan_not_approved');
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'exec-a.jpg')), true);

  const decision2 = await approvePlan(srv, [{ sourceRelPath: 'exec-a.jpg', targetRelPath: 'exec-b/b.jpg' }]);
  res = await call(srv, `/api/library/repair/${decision2.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 200);
  res = await call(srv, `/api/library/repair/${decision2.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'repair_already_executed');
  const receipts = getItem(db, getDecision(db, decision2.id).itemId)
    .evidence.filter((e) => e.type === 'repair_execution' && e.decisionId === decision2.id);
  assert.equal(receipts.length, 1);
  assert.equal(receipts[0].applied, 1);
});

test('492/497 已执行文件修复不可普通撤销：真实拒绝并给出安全纠错路径，不假报恢复', async () => {
  const srv = getServer();
  fs.writeFileSync(path.join(srv.libraryRoot, 'undo-a.jpg'), IMG);
  const decision = await approvePlan(srv, [{ sourceRelPath: 'undo-a.jpg', targetRelPath: 'undo-d/a.jpg' }]);
  const apply = await call(srv, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(apply.status, 200);
  assert.equal(apply.body.applied, 1);
  const undo = await call(srv, `/api/review/decisions/${decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'repair_executed_not_undoable');
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'undo-d', 'a.jpg')), true);

  const decision2 = await approvePlan(srv, [{ sourceRelPath: 'missing.jpg', targetRelPath: 'e/x.jpg' }]);
  const undo2 = await call(srv, `/api/review/decisions/${decision2.id}/undo`, { method: 'POST' });
  assert.equal(undo2.status, 200);
});

test('497/G518 批准绑定用户所见清单摘要：清单更新后旧摘要批准 → 409 plan_mismatch，按刷新后摘要批准成功', async () => {
  const srv = getServer();
  const db = srv.openDb();
  fs.writeFileSync(path.join(srv.libraryRoot, 'dig-a.jpg'), IMG);
  const subjectKey = 'plan-digest';
  const rec = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'file_repair', subjectKey, payload: { corrections: [{ sourceRelPath: 'dig-a.jpg', targetRelPath: 'b/a.jpg' }] } },
  });
  const seen = (await call(srv, `/api/review/items?subject=${subjectKey}`)).body.items[0].item.repairPlan;
  assert.equal(seen.digest.length, 64);
  assert.equal(seen.plan.items[0].targetRelPath, 'b/a.jpg');

  await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'file_repair', subjectKey, evidence: [{ type: 'repair_plan', plan: { count: 1, items: [{ sourceRelPath: 'c.jpg', targetRelPath: 'd/a.jpg' }] } }] },
  });
  const mismatch = await call(srv, `/api/review/items/${rec.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { planDigest: seen.digest } },
  });
  assert.equal(mismatch.status, 409);
  assert.equal(mismatch.body.error, 'plan_mismatch');
  assert.equal(getItem(db, rec.body.item.id).status, 'open');
  assert.equal(listDecisions(db, rec.body.item.id).length, 0);

  const current = (await call(srv, `/api/review/items?subject=${subjectKey}`)).body.items[0].item.repairPlan;
  assert.notEqual(current.digest, seen.digest);
  const ok = await call(srv, `/api/review/items/${rec.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { planDigest: current.digest } },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.decision.payload.planDigest, current.digest);
  assert.equal(ok.body.decision.payload.plan.items[0].targetRelPath, 'd/a.jpg');
});

test('497 批准后源内容变化（同字节数改 SHA256）→ 409 且不执行原批准、无成功回执', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const file = path.join(srv.libraryRoot, 'chg-a.jpg');
  fs.writeFileSync(file, IMG);
  const decision = await approvePlan(srv, [{ sourceRelPath: 'chg-a.jpg', targetRelPath: 'c/a.jpg' }]);
  const mutated = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0b]);
  fs.writeFileSync(file, mutated);
  const res = await call(srv, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'plan_changed');
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'c', 'a.jpg')), false);
  assert.equal(fs.readFileSync(file).equals(mutated), true);
  const receipts = getItem(db, getDecision(db, decision.id).itemId)
    .evidence.filter((e) => e.type === 'repair_execution' && e.decisionId === decision.id);
  assert.equal(receipts.length, 1);
  assert.equal(receipts[0].applied, 0);
  assert.equal(receipts[0].decisionId, decision.id);
});

test('497 执行面只信批准记录：请求体携带未批准 plan 不被执行', async () => {
  const srv = getServer();
  const src = path.join(srv.libraryRoot, 'spoof-src.jpg');
  const dst = path.join(srv.libraryRoot, 'spoof-dst.jpg');
  fs.writeFileSync(src, IMG);
  const res = await call(srv, '/api/library/repair/99999/apply', {
    method: 'POST',
    body: { plan: { count: 1, items: [{ sourceRelPath: 'spoof-src.jpg', targetRelPath: 'spoof-dst.jpg' }] } },
  });
  assert.ok(res.status === 404 || res.status === 409, `未批准计划应被拒绝，实际 ${res.status}`);
  assert.equal(fs.existsSync(src), true);
  assert.equal(fs.existsSync(dst), false);
});
