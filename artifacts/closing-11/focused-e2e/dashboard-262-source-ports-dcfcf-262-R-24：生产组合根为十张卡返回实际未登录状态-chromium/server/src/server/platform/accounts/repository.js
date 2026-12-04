// 平台账号存储（S08-1/S08-2，seq 1096/1097；方案卷一 §1.1）。
// 1096：展示恰三字段白名单（登录平台、稳定身份标识、平台当前用户名）；无备注/别名可写字段。
// 1097：停用＝本地凭据与会话移除＋status=disabled；不触远端、不删作品/画师/下载记录（调用方边界外）。

import { withTransaction } from '../../db.js';

export function createAccountRepository(db) {
  // 展示白名单恰三项（1096 (2)）：SELECT 列面即白名单，无第四列出口。
  function listAccounts() {
    return db
      .prepare(
        `SELECT platform, account_uid AS accountUid, platform_username AS platformUsername
           FROM platform_account
          WHERE status = 'active'
          ORDER BY id`,
      )
      .all();
  }

  function getAccount(accountId) {
    return db
      .prepare(
        `SELECT id, platform, account_uid AS accountUid, platform_username AS platformUsername, status
           FROM platform_account WHERE id = ?`,
      )
      .get(accountId);
  }

  function upsertAccount({ platform, accountUid, platformUsername, now }) {
    withTransaction(db, () => {
      db.prepare(
        `INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at)
         VALUES (?, ?, ?, 'active', ?)
         ON CONFLICT (platform, account_uid)
         DO UPDATE SET platform_username = excluded.platform_username, status = 'active'`,
      ).run(platform, accountUid, platformUsername, now);
    });
    const row = db
      .prepare('SELECT id FROM platform_account WHERE platform = ? AND account_uid = ?')
      .get(platform, accountUid);
    return row.id;
  }

  function saveCredential(accountId, { cipher, iv, now }) {
    withTransaction(db, () => {
      db.prepare(
        `INSERT INTO platform_credential (account_id, cipher, iv, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (account_id) DO UPDATE SET cipher = excluded.cipher, iv = excluded.iv, updated_at = excluded.updated_at`,
      ).run(accountId, cipher, iv, now);
    });
  }

  function loadCredential(accountId) {
    return db
      .prepare('SELECT cipher, iv FROM platform_credential WHERE account_id = ?')
      .get(accountId);
  }

  // 1097：停用动作序列。二次确认由调用方（routes）把关；这里只做本地事实：
  // status=disabled ＋ 凭据行移除（1097 (2)），一个事务；不产生任何远端请求（1097 (3)）。
  function disableAccount(accountId, { now }) {
    withTransaction(db, () => {
      db.prepare("UPDATE platform_account SET status = 'disabled' WHERE id = ?").run(accountId);
      db.prepare('DELETE FROM platform_credential WHERE account_id = ?').run(accountId);
    });
  }

  return { listAccounts, getAccount, upsertAccount, saveCredential, loadCredential, disableAccount };
}
