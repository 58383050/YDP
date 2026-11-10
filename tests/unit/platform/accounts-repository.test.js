// M1 单元：平台账号存储（seq 1096/1097 存储面；方案卷一 §1.1 accounts/repository.js）。
// 1096：展示恰三字段白名单、无备注/别名可写字段；(3) 人工改名禁令不外延到平台用户名（展示值直存）。
// 1097：停用＝status=disabled＋凭据行移除（本地事实；远端边界在集成用例以请求日志断言）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-repo-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('1096 账号列表恰三字段白名单（平台/稳定身份标识/平台当前用户名），无备注别名出口', (t) => {
  const db = freshDb(t);
  const repo = createAccountRepository(db);
  repo.upsertAccount({ platform: 'P', accountUid: '777', platformUsername: '画师甲', now: 1 });
  const rows = repo.listAccounts();
  assert.equal(rows.length, 1);
  assert.deepEqual(Object.keys(rows[0]).sort(), ['accountUid', 'platform', 'platformUsername']);
  assert.equal(rows[0].platform, 'P');
  assert.equal(rows[0].accountUid, '777');
  assert.equal(rows[0].platformUsername, '画师甲');
  // (3) 平台当前用户名是展示值不是本地可编辑字段：更新只发生在登录（upsert），无改名接口。
  assert.equal(typeof repo.renameAccount, 'undefined', '不提供改名入口');
});

test('1096 数据模式无备注/别名类可写字段（表列枚举）', (t) => {
  const db = freshDb(t);
  const cols = db.prepare("PRAGMA table_info('platform_account')").all().map((c) => c.name);
  assert.deepEqual(cols.sort(), ['account_uid', 'created_at', 'id', 'platform', 'platform_username', 'status']);
});

test('1097 停用后本地凭据被移除、状态停用；不产生删除作品等动作（存储面只动两表）', (t) => {
  const db = freshDb(t);
  const repo = createAccountRepository(db);
  const id = repo.upsertAccount({ platform: 'D', accountUid: 'd1', platformUsername: 'dan', now: 1 });
  repo.saveCredential(id, { cipher: 'CIPHER', iv: 'IV', now: 2 });
  assert.ok(repo.loadCredential(id));
  repo.disableAccount(id, { now: 3 });
  assert.equal(repo.loadCredential(id), undefined, '凭据行已移除（1097 (2)）');
  assert.equal(repo.listAccounts().length, 0, '停用账号不再出现在活跃列表');
  const row = db.prepare('SELECT status FROM platform_account WHERE id = ?').get(id);
  assert.equal(row.status, 'disabled');
});

test('upsert 同 (platform, uid) 复登更新用户名并回到 active；credential 单行覆盖', (t) => {
  const db = freshDb(t);
  const repo = createAccountRepository(db);
  const id = repo.upsertAccount({ platform: 'P', accountUid: '777', platformUsername: 'a', now: 1 });
  repo.saveCredential(id, { cipher: 'C1', iv: 'IV1', now: 2 });
  const id2 = repo.upsertAccount({ platform: 'P', accountUid: '777', platformUsername: 'b', now: 3 });
  assert.equal(id2, id, '同身份同账号行，不重复建档');
  repo.saveCredential(id, { cipher: 'C2', iv: 'IV2', now: 4 });
  const creds = db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get();
  assert.equal(creds.n, 1, '凭据单行（覆盖，不累积）');
  assert.equal(repo.listAccounts()[0].platformUsername, 'b');
});
