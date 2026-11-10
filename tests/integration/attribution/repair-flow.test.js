// 497 批准/执行闭合集成用例（SR-B02）：批准快照+digest 封印 → 注入 reader 按批准执行 →
// 撤销/重复拒绝 → 执行期内容变化 409 → 成败回执关联 decisionId。全部只在自建临时图库目录验。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attributionFixture, startServer, call } from './_fixture.js';
import { createLibraryServices, createLibraryRoutes } from '../../../src/server/library/routes.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createAttributionRoutes } from '../../../src/server/attribution/routes.js';

const IMG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

// 独立装配：attribution 域与 library 域共享同一临时图库根（与 main.js 的注入同型）。
function m4LibraryFixture(t) {
  let libraryRoot;
  const fixture = attributionFixture(t, { getLibraryRoot: () => libraryRoot });
  libraryRoot = path.join(fixture.dir, 'library');
  fs.mkdirSync(libraryRoot);
  const library = createLibraryServices({
    db: fixture.db,
    identityRepo: fixture.identityRepo,
    config: { libraryRoot },
    attributionRepo: fixture.attributionRepo,
    repairApproval: fixture.review.repairApproval,
  });
  const routes = [
    ...createIdentityRoutes({ repo: fixture.identityRepo }),
    ...createLibraryRoutes({ services: library }),
    ...createAttributionRoutes({ review: fixture.review, ai: fixture.ai, societies: fixture.societies }),
  ];
  return { ...fixture, libraryRoot, library, routes };
}

// 批准载荷携带界面所见清单摘要（G518）：测试经同一读面取摘要，不另算哈希。
function planDigestOf(fixture, itemId) {
  const entry = fixture.review.listView({}).items.find((e) => e.item.id === itemId);
  return entry.item.repairPlan.digest;
}

async function approvePlan(fixture, corrections) {
  const { item } = fixture.review.receiveItem({ kind: 'file_repair', subjectKey: `plan-${Math.random()}`, payload: { corrections } });
  const { decision } = fixture.review.applyDecision(item.id, {
    verdict: 'confirm',
    payload: { planDigest: planDigestOf(fixture, item.id) },
  });
  return decision;
}

function lastReceipt(fixture, decision) {
  return fixture.attributionRepo
    .getItem(fixture.attributionRepo.getDecision(decision.id).itemId)
    .evidence.filter((e) => e.type === 'repair_execution' && e.decisionId === decision.id)
    .pop();
}

test('497 清单字段（含预期大小）：原真实路径、唯一目标、作品身份、依据、摘要、预期大小、冲突风险', (t) => {
  const fixture = m4LibraryFixture(t);
  fs.writeFileSync(path.join(fixture.libraryRoot, 'a.jpg'), IMG);
  const { item } = fixture.review.receiveItem({
    kind: 'file_repair',
    subjectKey: 'plan-fields',
    payload: {
      corrections: [{
        sourceRelPath: 'a.jpg',
        targetRelPath: '画师乙/b.jpg',
        workIdentity: '144510338',
        originalBasis: '旧目录名',
        correctBasis: '核实结论#1',
      }],
    },
  });
  const plan = item.evidence.find((e) => e.type === 'repair_plan').plan;
  const field = plan.items[0];
  assert.equal(field.sourceRelPath, 'a.jpg');
  assert.equal(field.targetRelPath, '画师乙/b.jpg'); // 拟定唯一目标路径
  assert.equal(field.workIdentity, '144510338');     // 作品/文件身份
  assert.equal(field.originalBasis, '旧目录名');      // 原归属依据
  assert.equal(field.correctBasis, '核实结论#1');     // 正确归属依据
  assert.equal(field.expectedDigest.length, 64);     // 摘要
  assert.equal(field.expectedSize, IMG.length);      // 预期大小（SR-B02）
  assert.equal(field.sourceExists, true);
  assert.equal(field.targetConflict, false);         // 目标冲突风险（可核）
});

test('497 批准前操作计数 0：受理+批准动作不产生任何文件操作', (t) => {
  const fixture = m4LibraryFixture(t);
  fs.writeFileSync(path.join(fixture.libraryRoot, 'a.jpg'), IMG);
  const before = fs.readdirSync(fixture.libraryRoot).sort();
  const { item } = fixture.review.receiveItem({
    kind: 'file_repair',
    subjectKey: 'plan-w0',
    payload: { corrections: [{ sourceRelPath: 'a.jpg', targetRelPath: 'b.jpg' }] },
  });
  assert.deepEqual(fs.readdirSync(fixture.libraryRoot).sort(), before); // 受理 0 操作
  fixture.review.applyDecision(item.id, { verdict: 'confirm', payload: { planDigest: planDigestOf(fixture, item.id) } });
  assert.deepEqual(fs.readdirSync(fixture.libraryRoot).sort(), before); // 批准 0 操作（批准只是封印确认）
});

test('497 批准后执行校验与回滚：目标冲突→回滚原状；按批准清单执行成功并同步登记', async (t) => {
  const fixture = m4LibraryFixture(t);
  fs.writeFileSync(path.join(fixture.libraryRoot, 'src.jpg'), IMG);
  const server = await startServer(t, fixture.routes);
  // 目标冲突（目标已存在）→ 409 target_unsafe、回滚原状、失败回执含 decisionId
  fs.mkdirSync(path.join(fixture.libraryRoot, 'dst'));
  fs.writeFileSync(path.join(fixture.libraryRoot, 'dst', 'x.jpg'), Buffer.from([1]));
  let decision = await approvePlan(fixture, [{ sourceRelPath: 'src.jpg', targetRelPath: 'dst/x.jpg' }]);
  let res = await call(server, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'target_unsafe');
  assert.equal(fs.existsSync(path.join(fixture.libraryRoot, 'src.jpg')), true); // 回滚原状
  let receipt = lastReceipt(fixture, decision);
  assert.equal(receipt.decisionId, decision.id);
  assert.equal(receipt.applied, 0);
  // 成功路径：目标安全 → 移动 + 登记路径同步
  decision = await approvePlan(fixture, [{ sourceRelPath: 'src.jpg', targetRelPath: 'dst/y.jpg', workIdentity: 'w1' }]);
  fixture.library.repo.upsertFile({ artistId: 1, relPath: 'src.jpg', present: 1, owned: 1 });
  res = await call(server, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 200);
  assert.equal(res.body.applied, 1);
  assert.equal(res.body.decisionId, decision.id);
  assert.equal(fs.existsSync(path.join(fixture.libraryRoot, 'dst', 'y.jpg')), true);
  assert.equal(fs.existsSync(path.join(fixture.libraryRoot, 'src.jpg')), false);
  assert.equal(fixture.library.repo.getFile(1, 'dst/y.jpg') !== null, true); // 登记指向新路径
  receipt = lastReceipt(fixture, decision);
  assert.equal(receipt.decisionId, decision.id);
  assert.equal(receipt.applied, 1);
});

test('497 执行闭合：按批准清单执行、撤销拒绝、重复拒绝、回执含 decisionId', async (t) => {
  const fixture = m4LibraryFixture(t);
  fs.writeFileSync(path.join(fixture.libraryRoot, 'a.jpg'), IMG);
  const server = await startServer(t, fixture.routes);
  const decision = await approvePlan(fixture, [{ sourceRelPath: 'a.jpg', targetRelPath: 'b/b.jpg' }]);
  // 撤销后执行 → 409 plan_not_approved（真实拒绝，不执行）
  await fixture.review.undoDecision(decision.id);
  let res = await call(server, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'plan_not_approved');
  assert.equal(fs.existsSync(path.join(fixture.libraryRoot, 'a.jpg')), true);
  // 重新批准 → 成功 → 重复执行 → 409 repair_already_executed
  const decision2 = await approvePlan(fixture, [{ sourceRelPath: 'a.jpg', targetRelPath: 'b/b.jpg' }]);
  res = await call(server, `/api/library/repair/${decision2.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 200);
  res = await call(server, `/api/library/repair/${decision2.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'repair_already_executed');
  const receipts = fixture.attributionRepo
    .getItem(fixture.attributionRepo.getDecision(decision2.id).itemId)
    .evidence.filter((e) => e.type === 'repair_execution' && e.decisionId === decision2.id);
  assert.equal(receipts.length, 1); // 成功回执恰一条、含 decisionId
  assert.equal(receipts[0].applied, 1);
});

test('492/497 已执行文件修复不可普通撤销：真实拒绝并给出安全纠错路径，不假报恢复', async (t) => {
  const fixture = m4LibraryFixture(t);
  fs.writeFileSync(path.join(fixture.libraryRoot, 'a.jpg'), IMG);
  await startServer(t, fixture.routes);
  const decision = await approvePlan(fixture, [{ sourceRelPath: 'a.jpg', targetRelPath: 'd/a.jpg' }]);
  const server = await startServer(t, fixture.routes);
  const apply = await call(server, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(apply.status, 200);
  assert.equal(apply.body.applied, 1); // 文件已真实迁移
  // 执行后撤销：文件操作不可逆恢复 → 明确拒绝普通撤销（合法纠错路径＝新受理+新批准，G518）
  const undo = await call(server, `/api/review/decisions/${decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'repair_executed_not_undoable');
  assert.equal(fs.existsSync(path.join(fixture.libraryRoot, 'd', 'a.jpg')), true); // 文件保持迁移后状态
  // 未执行的批准撤销不受影响：批准撤销 → 执行面 409 plan_not_approved
  const decision2 = await approvePlan(fixture, [{ sourceRelPath: 'missing.jpg', targetRelPath: 'e/x.jpg' }]);
  const undo2 = await call(server, `/api/review/decisions/${decision2.id}/undo`, { method: 'POST' });
  assert.equal(undo2.status, 200);
});

test('497/G518 批准绑定用户所见清单摘要：清单更新后旧摘要批准 → 409 plan_mismatch，按刷新后摘要批准成功', (t) => {
  const fixture = m4LibraryFixture(t);
  fs.writeFileSync(path.join(fixture.libraryRoot, 'a.jpg'), IMG);
  const subjectKey = 'plan-digest';
  const { item } = fixture.review.receiveItem({
    kind: 'file_repair',
    subjectKey,
    payload: { corrections: [{ sourceRelPath: 'a.jpg', targetRelPath: 'b/a.jpg' }] },
  });
  // 用户页面所见清单 A（摘要随读面派生，界面展示同一值）
  const seen = fixture.review.listView({ subject: subjectKey }).items[0].item.repairPlan;
  assert.equal(typeof seen.digest, 'string');
  assert.equal(seen.digest.length, 64);
  assert.equal(seen.plan.items[0].targetRelPath, 'b/a.jpg');
  // 同一事项随后收到清单 B（用户页面仍停在 A）
  fixture.review.receiveItem({
    kind: 'file_repair',
    subjectKey,
    evidence: [{ type: 'repair_plan', plan: { count: 1, items: [{ sourceRelPath: 'c.jpg', targetRelPath: 'd/a.jpg' }] } }],
  });
  // 按所见 A 摘要批准：服务端不得静默改按 B 执行
  assert.throws(
    () => fixture.review.applyDecision(item.id, { verdict: 'confirm', payload: { planDigest: seen.digest } }),
    (e) => e.status === 409 && e.message === 'plan_mismatch',
  );
  assert.equal(fixture.attributionRepo.getItem(item.id).status, 'open');
  assert.equal(fixture.attributionRepo.listDecisions(item.id).length, 0);
  // 刷新后按当前清单 B 摘要批准 → 成功，决策封印即 B
  const current = fixture.review.listView({ subject: subjectKey }).items[0].item.repairPlan;
  assert.notEqual(current.digest, seen.digest);
  const { decision } = fixture.review.applyDecision(item.id, { verdict: 'confirm', payload: { planDigest: current.digest } });
  assert.equal(decision.payload.planDigest, current.digest);
  assert.equal(decision.payload.plan.items[0].targetRelPath, 'd/a.jpg');
});

test('497 批准后源内容变化（同字节数改 SHA256）→ 409 且不执行原批准、无成功回执', async (t) => {
  const fixture = m4LibraryFixture(t);
  const file = path.join(fixture.libraryRoot, 'a.jpg');
  fs.writeFileSync(file, IMG);
  const server = await startServer(t, fixture.routes);
  const decision = await approvePlan(fixture, [{ sourceRelPath: 'a.jpg', targetRelPath: 'c/a.jpg' }]);
  // 同字节数改写源文件（SHA256 变、字节数不变）
  fs.writeFileSync(file, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0b]));
  const res = await call(server, `/api/library/repair/${decision.id}/apply`, { method: 'POST' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'plan_changed'); // 内容变化（source_digest_mismatch → plan_changed）
  assert.equal(fs.existsSync(path.join(fixture.libraryRoot, 'c', 'a.jpg')), false); // 未执行原批准
  assert.equal(fs.readFileSync(file).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0b])), true); // 文件/登记不变
  const receipts = fixture.attributionRepo
    .getItem(fixture.attributionRepo.getDecision(decision.id).itemId)
    .evidence.filter((e) => e.type === 'repair_execution' && e.decisionId === decision.id);
  assert.equal(receipts.length, 1);
  assert.equal(receipts[0].applied, 0); // 无成功回执
  assert.equal(receipts[0].decisionId, decision.id); // 回执含 decisionId
  // 失败不封锁重试：reader 仍可读取批准清单
  assert.equal(fixture.review.repairApproval.read(decision.id).decisionId, decision.id);
});

test('497 不真实文件操作：执行面只信批准记录，请求体清单不作依据（静态断言）', () => {
  const routesText = fs.readFileSync(path.join(ROOT, 'src', 'server', 'library', 'routes.js'), 'utf8');
  assert.equal(/body\?\.plan/.test(routesText), false, '请求体清单不作执行依据');
  // 批准前零文件操作与回滚语义由上方运行用例取证；本断言固化「只信批准记录」的结构事实
});
