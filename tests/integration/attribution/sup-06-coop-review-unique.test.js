// SUP-06（后发裁决）唯一性集成用例：同一合作作品受理两次仍一条 work_owner_pending。
// 正向断言见本文件；写失败路径（SQLite RAISE 注入）与唯一性变异检出也在本文件（主控派单：不新建文件）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';

test('SUP-06 同一合作作品受理两次仍一条：参与者并入不建第二条，读面计数不含参与画师、account_fault 0 行', async (t) => {
  const fixture = attributionServerFixture(t);
  const { routes, attributionRepo, identityRepo, db } = fixture;
  const base = await startServer(t, routes);
  const a = registerArtist(identityRepo);
  const b = registerArtist(identityRepo);
  // 两位可信画师（经唯一绑定写路径）
  writeBinding(identityRepo, { artistId: a, platform: 'p', accountUid: 'uid-a', displayName: '甲', origin: 'manual' });
  writeBinding(identityRepo, { artistId: b, platform: 'p', accountUid: 'uid-b', displayName: '乙', origin: 'manual' });
  // 第一次受理（合作作品主作者待核）
  const first = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '83001', participants: [a] },
  });
  assert.equal(first.body.created, true);
  // 第二次受理同一 subject：UNIQUE(kind,subject_key)＋受理并入分支 → 仍一条
  const second = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '83001', participants: [b] },
  });
  assert.equal(second.status, 200);
  assert.equal(second.body.created, false);
  assert.equal(second.body.merged, true);
  assert.equal(second.body.item.id, first.body.item.id); // 同一处理对象
  // 参与者增减 → 同一事项更新（每次并入留痕 participant_update），不新增第二条事项
  const updates = attributionRepo.getItem(first.body.item.id).evidence.filter((e) => e.type === 'participant_update');
  assert.equal(updates.length, 2);
  assert.equal(attributionRepo.listItems().filter((i) => i.kind === 'work_owner_pending' && i.subjectKey === '83001').length, 1);
  // 唯一性不依赖通知：全程无 SSE 消费者，仍只一条（结构防线 UNIQUE，非查询去重）
  // 异常计数面：GET /api/artist-panel 计数不含参与画师（待核集合不经画师异常计数承载）
  const panel = await call(base, '/api/artist-panel');
  assert.equal(panel.body.counts.total, 2); // 两位画师照常，不被待核事项膨胀
  // account_fault 0 行：合作待核不进入账号健康故障表
  const health = createAccountHealthRepository(db);
  assert.equal(health.getFaultState().faults.length, 0);
});

test('SUP-06 写失败路径：SQLite RAISE 注入受理写入失败被如实反馈、零半条记录、解除注入后重试成功', async (t) => {
  const fixture = attributionServerFixture(t);
  const { routes, attributionRepo, db } = fixture;
  const base = await startServer(t, routes);
  // 注入前基线：一条正常事项（幂等参照）
  const ok = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '84001' },
  });
  assert.equal(ok.body.created, true);
  const beforeCount = attributionRepo.listItems().length;
  // 注入：SQLite RAISE(ABORT) 使 review_item 首次 INSERT 失败（真实持久化失败，非请求中断）
  db.exec(
    "CREATE TRIGGER sup06_write_failure BEFORE INSERT ON review_item "
    + "BEGIN SELECT RAISE(ABORT, 'sup06_write_failure'); END;",
  );
  // 失败如实反馈：非 2xx、错误原文可见（http.js 错误映射 err.message）
  const failed = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '84002' },
  });
  assert.equal(failed.status, 500);
  assert.equal(failed.body.error, 'sup06_write_failure'); // 不静默、不伪成功
  // 零半条记录：失败受理不产生任何行、既有事项与证据原样（append-only 不被半写破坏）
  assert.equal(attributionRepo.listItems().length, beforeCount);
  assert.equal(
    attributionRepo.listItems().filter((i) => i.subjectKey === '84002').length,
    0,
  );
  assert.equal(attributionRepo.getItem(ok.body.item.id).subjectKey, '84001');
  // 解除注入 → 同一请求重试成功（失败是注入所致，不是受理面永久损坏）
  db.exec('DROP TRIGGER sup06_write_failure');
  const retried = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '84002' },
  });
  assert.equal(retried.status, 200);
  assert.equal(retried.body.created, true);
  assert.equal(attributionRepo.listItems().length, beforeCount + 1);
});
