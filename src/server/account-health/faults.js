// 账号故障归并、主待办与事件历史的唯一实现点（方案 §3.2 纪律 2 / §11）。纯函数，
// 以共享故障 ID 为键，operate on { faults, events }；不触库、不发请求。
// 172：画师列表错误文字入口与 F13 处理区通过同一 sharedIssueId 指向同一处理对象，
// 不建两套独立待办/归档状态；一侧成功处理后 state 更新，两侧读同一份即同步。

export function sharedIssueId({ accountId, kind }) {
  return `acct:${accountId}:${kind}`;
}

// 账号健康域自身负责的故障种类。人工「正常」与后台恢复都只处理这一个共享故障对象
// （163/172）；同账号其它故障种类与尚未解决的 F13 事项继续保留。
export const HOMEPAGE_FAULT_KIND = 'homepage_404';

export function homepageIssue(accountId) {
  return sharedIssueId({ accountId, kind: HOMEPAGE_FAULT_KIND });
}

function entry(issue, eventType, at, voided, detail) {
  return { issue, eventType, at, voided, detail };
}

// 166 T04=B / 144 / 173 / 152：一次可信账号主页 404 归并到同一主待办，并作为时间顺序事件附在其历史；
// 不可信（作品 404、过期探活结果、不确定网络故障、未达可信条件的暂态异常）不建主待办、不混入历史。
export function recordTrusted404(state, { accountId, kind, at, trusted }) {
  if (!trusted) return { state, issue: null, created: false };
  const issue = sharedIssueId({ accountId, kind });
  const hasOpen = state.faults.some((f) => f.issue === issue && f.state === 'open');
  const event = entry(issue, '404', at, 0, '可信主页 404/410，本轮仍未恢复');
  if (hasOpen) {
    return { state: { ...state, events: [...state.events, event] }, issue, created: false };
  }
  const fault = { issue, accountId, kind, state: 'open' };
  return {
    state: { faults: [...state.faults, fault], events: [...state.events, event] },
    issue,
    created: true,
  };
}

// 165 T03/A / 163 / 172 / 170：只关闭被证明确已解决的这一条主页故障；
// 其它账号、其它来源、同账号不同故障与尚未解决的 F13 事项继续保留，不能一键清空画师全部异常；
// 不写永久白名单（日后新可信 404 仍经 recordTrusted404 重新进入处理区）。
export function resolveIssue(state, { issue, at }) {
  const faults = state.faults.map((f) =>
    f.issue === issue && f.state === 'open' ? { ...f, state: 'resolved' } : f,
  );
  const event = entry(issue, 'resolved', at, 0, '同一已解决故障，两处未处理提醒同步撤销');
  return { ...state, faults, events: [...state.events, event] };
}

// 160 M02=A / 168 K01=A：旧轮次/旧状态迟到结果只追加「结果已作废」审计，
// 不作为当前状态或新异常证据，不改按钮/隐藏/轮询/人工待办，不因旧 404 重新触发处理。
export function appendVoidedAudit(state, audit) {
  // 审计字段由调用方完整给出（产品路径 applyProbeResult 恒传 accountId/kind/at/版本/返回类别，SR-M3-B10）；
  // 共享 ID 仍只经 sharedIssueId 一处计算，不设缺字段回退。
  const issue = sharedIssueId({ accountId: audit.accountId, kind: audit.kind });
  // 160/168 验(2)：006 的 detail 列登记为「账号关联与作废原因，可核查」。作废审计不依赖
  // 主待办外键即可核查（可能没有 open 故障、account_fault_id 为 0），故账号关联随 detail 落盘。
  // 168：detail 承载可区分的旧请求身份（发出时/当前状态版本）与返回类别；事件 at 列承载旧请求时间。
  // 审计字段由调用方完整给出（产品路径 applyProbeResult 恒传版本与返回类别），版本身份无条件落账，
  // 不为缺字段旧夹具保留另一格式分支（SR-M3-B10）。
  const identity = `｜reqVersion=${audit.fromVersion}｜curVersion=${audit.currentVersion}`
    + `｜result=${audit.result}`;
  const detail = `${issue}｜${audit.reason}${identity}`;
  const event = entry(issue, 'voided_audit', audit.at, 1, detail);
  return { ...state, events: [...state.events, event] };
}

// 166：同账号同故障类型未解决时只有一个主待办（按 open 去重）。
export function openIssuesFor(state, accountId) {
  return state.faults.filter((f) => f.accountId === accountId && f.state === 'open').map((f) => f.issue);
}

// 172／S10-2 只读面：持久故障状态（带行 id）→ 单个主待办及其事件史；两处入口读同一份。
function withHistory(state, fault) {
  return {
    issue: fault.issue,
    accountId: fault.accountId,
    state: fault.state,
    events: state.events.filter((event) => event.faultId === fault.id),
  };
}

export function openFaultNotices(state) {
  const notices = [];
  for (const fault of state.faults) {
    if (fault.state !== 'open') continue;
    const hits = withHistory(state, fault).events.filter((event) => event.eventType === '404' && !event.voided);
    if (hits.length === 0) continue;
    notices.push({ issue: fault.issue, accountId: fault.accountId, count: hits.length, lastAt: hits.at(-1).at });
  }
  return notices;
}

export function faultByIssue(state, issue) {
  const fault = state.faults.find((item) => item.issue === issue);
  return fault ? withHistory(state, fault) : null;
}

// 144：故障归属具体账号，不染同画师其它账号。
export function faultsForAccount(state, accountId) {
  return state.faults.filter((f) => f.accountId === accountId);
}
