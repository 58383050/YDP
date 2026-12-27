// SUP-06（后发裁决）唯一性黑盒集成用例：同一合作作品受理两次仍一条 work_owner_pending。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import {
  call, registerArtist, writeBinding, getItem, listItems, countAccountFaults,
} from './_fixture.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-sup06-' });

test('SUP-06 同一合作作品受理两次仍一条：参与者并入不建第二条，读面计数不含参与画师、account_fault 0 行', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const a = registerArtist(db);
  const b = registerArtist(db);
  writeBinding(db, { artistId: a, platform: 'p', accountUid: 'uid-a', displayName: '甲', origin: 'manual' });
  writeBinding(db, { artistId: b, platform: 'p', accountUid: 'uid-b', displayName: '乙', origin: 'manual' });

  const first = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '83001', participants: [a] },
  });
  assert.equal(first.body.created, true);
  const second = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '83001', participants: [b] },
  });
  assert.equal(second.status, 200);
  assert.equal(second.body.created, false);
  assert.equal(second.body.merged, true);
  assert.equal(second.body.item.id, first.body.item.id);
  const updates = getItem(db, first.body.item.id).evidence.filter((e) => e.type === 'participant_update');
  assert.equal(updates.length, 2);
  assert.equal(listItems(db).filter((i) => i.kind === 'work_owner_pending' && i.subjectKey === '83001').length, 1);

  const panel = await call(srv, '/api/artist-panel');
  assert.equal(panel.body.counts.total, 2);
  assert.equal(countAccountFaults(db), 0);
});

test('SUP-06 写失败路径：SQLite RAISE 注入受理写入失败被如实反馈、零半条记录、解除注入后重试成功', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const ok = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '84001' },
  });
  assert.equal(ok.body.created, true);
  const beforeCount = listItems(db).length;
  db.exec(
    "CREATE TRIGGER sup06_write_failure BEFORE INSERT ON review_item "
    + "BEGIN SELECT RAISE(ABORT, 'sup06_write_failure'); END;",
  );
  let failed;
  try {
    failed = await call(srv, '/api/review/items', {
      method: 'POST',
      body: { kind: 'work_owner_pending', subjectKey: '84002' },
    });
  } finally {
    db.exec('DROP TRIGGER IF EXISTS sup06_write_failure');
  }
  assert.equal(failed.status, 500);
  assert.equal(failed.body.error, 'sup06_write_failure');
  assert.equal(listItems(db).length, beforeCount);
  assert.equal(listItems(db).filter((i) => i.subjectKey === '84002').length, 0);
  assert.equal(getItem(db, ok.body.item.id).subjectKey, '84001');

  const retried = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '84002' },
  });
  assert.equal(retried.status, 200);
  assert.equal(retried.body.created, true);
  assert.equal(listItems(db).length, beforeCount + 1);
});
