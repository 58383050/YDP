import { progressFactKey, fetchedFact, failedFact } from './source-progress.js';

// 135—142/203：逐账号取数阶段的真实事实写入（取到多少、处理到哪、是否走完、结果与观测时刻）。
// 输入是取数结果（候选 ID / 记录数组 / 失败），输出是随任务进度持久化的逐账号事实；
// 不发起请求、不判统计口径、不推算数值。
export function createFetchFacts({ clock, persist, state }) {
  const write = (factKey, fact) => {
    state.facts[factKey] = fact;
    return persist();
  };
  return {
    keyOf: (account) => progressFactKey(account.platform, account.accountUid),
    // 137：候选 ID 列表一取得即写入，详情在途时也能如实显示候选总数与已处理 0。
    catalog: (factKey, illustIds) => write(factKey, fetchedFact({
      platform: 'P',
      records: illustIds.map((id) => ({ sourcePid: String(id) })),
      checkedAt: clock(),
      previous: state.facts[factKey],
    })),
    // 135：同轮续跑沿用已冻结边界/游标/已处理位置，不因重新取数改写本轮事实。
    fetched: (factKey, platform, records) => write(factKey, fetchedFact({
      platform,
      records,
      checkedAt: clock(),
      previous: state.facts[factKey],
    })),
    // 失败也是本轮真实事实：证据只认本次真的到达列表接口——候选列表已回报，或取数层
    // 明确记录本次确有出口尝试（listReached）；端口分配失败等出网前失败不标 profile_all。
    failed: (factKey, platform, err, { catalogSeen }) => write(factKey, failedFact(state.facts[factKey], {
      outcome: err?.outcome ?? err?.reason ?? 'error',
      checkedAt: clock(),
      evidence: platform === 'P' && (catalogSeen || err?.listReached === true) ? 'profile_all' : null,
    })),
  };
}
