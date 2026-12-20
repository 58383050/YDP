// 账号完成位属于身份域。抓取提交时核对归属和 UID，避免给已转移或重建的账号记账。
export function createFirstFullState(db) {
  return {
    setAccountFirstFullDone(id, done, account) {
      const guard = account ? ' AND artist_id = ? AND platform = ? AND account_uid = ? AND status <> ?' : '';
      const keys = account ? [account.artist_id, account.platform, account.accountUid, 'archived'] : [];
      db.prepare('UPDATE account SET first_full_done = ? WHERE id = ?' + guard).run(done ? 1 : 0, id, ...keys);
    },
  };
}
