// 同批／同运行真实成功请求事实（946/R-05 第 1 点）：只记「经池完整请求链成功」的口与账号；
// 有界保留最近事实，读面按 since/accountUid 过滤（不做时间窗推断，调用方给运行起点）。
export function createSuccessLog({ max = 64 } = {}) {
  // @state-holder pixiv-port-success-log — bounded recent success facts (port, account, at).
  const entries = [];

  function record(port, accountUid, at) {
    entries.push({ port, accountUid: accountUid ?? null, at });
    if (entries.length > max) entries.shift();
  }

  // since 由调用方给出「同一运行」起点；accountUid 非空时只认该账号的成功事实。
  function hasSince(since, { accountUid = null } = {}) {
    return entries.some(
      (entry) => entry.at >= since && (accountUid == null || entry.accountUid === accountUid),
    );
  }

  return { record, hasSince };
}
