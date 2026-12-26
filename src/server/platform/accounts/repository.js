// 平台账号存储（S08-1/S08-2，seq 1096/1097；方案卷一 §1.1）。
// 1096：展示恰三字段白名单（登录平台、稳定身份标识、平台当前用户名）；无备注/别名可写字段。
// 1097：停用＝本地凭据与会话移除＋status=disabled；不触远端、不删作品/画师/下载记录（调用方边界外）。

import { createStatements } from '../../db/statements.js';
import { withTransaction } from '../../db.js';
import { accountSourceAtPort } from '../egress-ports.js';

export function createAccountRepository(db, sourceOf = accountSourceAtPort) {
  // 展示白名单恰三项（1096 (2)）：SELECT 列面即白名单，无第四列出口。
  function listAccounts() {
    return db
      .prepare(
        `SELECT platform, account_uid AS accountUid, platform_username AS platformUsername
           FROM platform_account
          WHERE status = 'active'
            AND id NOT IN (SELECT account_id FROM gallery_account_health)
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

  function findActiveAccount(platform, accountUid) {
    return db.prepare(
      `SELECT id, account_uid AS accountUid FROM platform_account
       WHERE platform = ? AND account_uid = ? AND status = 'active'
         AND id NOT IN (SELECT account_id FROM gallery_account_health)`,
    ).get(platform, accountUid);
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

  function listStoredAccounts(platform) {
    return db.prepare(
      `SELECT a.id, a.account_uid AS accountUid
       FROM platform_account a JOIN platform_credential c ON c.account_id = a.id
       WHERE a.platform = ? AND a.status = 'active'
       ORDER BY c.updated_at DESC, a.id DESC`,
    ).all(platform);
  }

  // 1097：停用动作序列。二次确认由调用方（routes）把关；这里只做本地事实：
  // status=disabled ＋ 凭据行移除（1097 (2)），一个事务；不产生任何远端请求（1097 (3)）。
  function disableAccount(accountId) {
    return withTransaction(db, () => {
      const ports = db.prepare('DELETE FROM port_account WHERE saved_account_id = ? RETURNING port').all(accountId);
      db.prepare("UPDATE platform_account SET status = 'disabled' WHERE id = ?").run(accountId);
      db.prepare('DELETE FROM platform_credential WHERE account_id = ?').run(accountId);
      return ports.map(({ port }) => port);
    });
  }

  const { one } = createStatements(db);
  function readPortAccount(port) {
    if (sourceOf(port) === 'Y') {
      return one(
        'SELECT account_uid AS accountUid, username AS name, email, note, cipher, iv FROM port_account WHERE port = ? AND saved_account_id IS NULL',
        port,
      );
    }
    return one(
      `SELECT a.account_uid AS accountUid, a.platform_username AS name, p.email, p.note,
              a.id AS savedAccountId, c.cipher, c.iv
         FROM port_account p
         JOIN platform_account a ON a.id = p.saved_account_id
         LEFT JOIN platform_credential c ON c.account_id = a.id
        WHERE p.port = ?`,
      port,
    );
  }

  function writePortAccount(port, { accountUid = null, username = null, email = null, note = null,
    cipher = null, iv = null, savedAccountId = null }) {
    db.prepare(
      `INSERT INTO port_account (port, account_uid, username, email, note, cipher, iv, saved_account_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (port) DO UPDATE SET
         account_uid = excluded.account_uid, username = excluded.username,
         email = excluded.email, note = excluded.note, cipher = excluded.cipher, iv = excluded.iv,
         saved_account_id = excluded.saved_account_id`,
    ).run(port, accountUid, username, email, note, cipher, iv, savedAccountId);
  }

  function saveYandereSession({ port, accountUid, username, cipher, iv }) {
    withTransaction(db, () => {
      const previous = readPortAccount(port);
      const same = previous?.accountUid === accountUid;
      writePortAccount(port, {
        accountUid, username,
        note: same ? previous.note : null, cipher, iv,
      });
    });
  }

  function bindPortAccount(port, { id }, email = null) {
    const previous = readPortAccount(port);
    if (previous) return previous.savedAccountId === id;
    writePortAccount(port, { savedAccountId: id, email });
    return true;
  }

  function savePortNote(port, accountUid, note) {
    return withTransaction(db, () => {
      if (readPortAccount(port)?.accountUid !== accountUid) return false;
      return db.prepare('UPDATE port_account SET note = ? WHERE port = ?').run(note, port).changes > 0;
    });
  }

  function deletePortAccount(port, savedAccountId) {
    const result = savedAccountId === undefined
      ? db.prepare('DELETE FROM port_account WHERE port = ?').run(port)
      : db.prepare('DELETE FROM port_account WHERE port = ? AND saved_account_id = ?').run(port, savedAccountId);
    return result.changes > 0;
  }

  return {
    listAccounts, getAccount, findActiveAccount, upsertAccount, saveCredential, loadCredential, listStoredAccounts,
    disableAccount, readPortAccount, saveYandereSession, bindPortAccount, savePortNote, deletePortAccount,
  };
}
