// 已授权会话存储（B02 真实现，方案卷一 §1.1 / 卷三 §7）。
// 唯一读取路径 usableSession(platform) 签名不变：B03 调用点 probe-verdict.js:36 零改动——
// 无合法会话仍返回 null（探活「不确定」分支照旧）；有合法会话返回会话对象。
// 激活/失效由 accounts/login.js 驱动（1098/812）；恢复事件消费位由 main.js 注入（813，
// 消费方 B06 RUN-04 未建成，本批只接事件位）。
// 会话有效事实只在这里存一份（§2.3 不落盘运行态）；凭据密文落 platform_credential（§2.4）。

// @state-holder platform-sessions — 进程内已核验会话、平台会话失效事实及恢复订阅。
const sessions = new Map(); // platform-wide login or numeric port -> verified session
const lapsed = new Set(); // 曾激活后被失效的平台：再激活即恢复事件（813）的判据
let recoveryConsumer = null;

export function usableSession(platform) {
  const session = sessions.get(platform);
  return session ?? null;
}

// 当前会话所属账号 uid（无会话→null）。1097 停用的账号作用域判定（二审 r4 D3）：
// 停用账号 ≠ 当前会话账号时不得牵连失效——唯一调用方 login.sessionDisabled。
export function sessionAccountUid(platform) {
  return sessions.get(platform)?.accountUid ?? null;
}

// 登录验证通过后的激活（accounts/login.js 唯一调用方）。
// 返回 'activated' | 'recovered'：失效后重新登录成功触发恢复事件（813），交组合根注入的消费位。
export function activateSession(session) {
  const scope = session.port ?? session.platform;
  const wasLapsed = lapsed.delete(scope);
  sessions.set(scope, {
    platform: session.platform,
    accountUid: session.accountUid,
    username: session.username,
    ...(session.port != null ? { email: session.email } : {}),
    cookies: session.cookies,
    activatedAt: session.activatedAt,
  });
  if (wasLapsed && recoveryConsumer) {
    recoveryConsumer({ type: 'session_recovered', platform: session.platform });
  }
  return wasLapsed ? 'recovered' : 'activated';
}

// 登录失效事实（812）：会话状态清除；失效事实的对外发布由持有 publish 回调的 login.js 执行，
// 本文件只保管「曾失效」状态（恢复事件判据），不持有第二事实。
export function invalidateSession(platform) {
  if (sessions.delete(platform) && typeof platform === 'string') {
    lapsed.add(platform);
  }
}

// 813 恢复事件消费位：组合根（main.js）注入；消费方 B06 RUN-04。
export function setRecoveryConsumer(consumer) {
  recoveryConsumer = consumer;
}
