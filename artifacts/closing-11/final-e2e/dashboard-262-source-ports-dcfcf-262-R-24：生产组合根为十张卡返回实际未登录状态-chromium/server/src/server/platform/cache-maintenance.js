// 91：Pixiv 响应缓存安全整理与数据库压缩后台维护（无定时器）。
export function startCacheMaintenance({ db, cacheGovernor, startupRefresh }) {
  const managedUids = db
    .prepare("SELECT account_uid FROM account WHERE platform = 'P' AND status = 'active'")
    .all()
    .map((r) => r.account_uid);
  Promise.resolve()
    .then(() => cacheGovernor.sweep({ managedUids, inFlightKeys: () => startupRefresh.inFlightCacheKeys() }))
    .then(() => cacheGovernor.compress())
    .catch((err) => console.error('cache sweep failed', err));
}
