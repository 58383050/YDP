// seq 837：账号面板字段面只公开昵称与 UID，不暴露敏感凭据/密文/浏览器配置（进程/HTTP 黑盒契约测试）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, {
  env: { R275_CREDENTIAL_KEY: 'test-only-837-key' },
});

test('837 账号面板字段面只公开昵称与 UID，不展示敏感配置与凭据', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const now = Date.now();
  const accountId = Number(
    db.prepare(
      `INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at)
       VALUES ('P', 'u-837', '昵称837', 'active', ?)`,
    ).run(now).lastInsertRowid,
  );
  db.prepare(
    `INSERT INTO platform_credential (account_id, cipher, iv, updated_at)
     VALUES (?, 'PHPSESSID=secret-value', 'never-displayed', ?)`,
  ).run(accountId, now);
  db.close();

  const res = await srv.request('GET', '/api/platform/accounts');
  assert.equal(res.status, 200);
  const body = res.body;
  const hit = body.find((row) => row.accountUid === 'u-837');
  assert.ok(hit, '应返回已登记的平台账号');
  assert.deepEqual(
    { platform: hit.platform, accountUid: hit.accountUid, platformUsername: hit.platformUsername },
    { platform: 'P', accountUid: 'u-837', platformUsername: '昵称837' },
  );

  // HTTP 响应不得泄露任何凭据密文、IV、cookie 或浏览器字段。
  const serialized = JSON.stringify(body);
  assert.equal(/secret-value|PHPSESSID|never-displayed|cipher|\biv\b|browser/i.test(serialized), false, serialized);
  // 也不把 Y 源作为平台登录账号公开。
  assert.equal(body.some((row) => String(row.platform).toUpperCase() === 'Y'), false);
});
