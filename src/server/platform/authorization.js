// 授权/补捞面（存量整改 2-1）：Pixiv 授权身份分辨、端口资格核验与绑定后历史补捞。
// 组合根只注入既有权威依赖；本文件不 import main.js（依赖单向，无反向边）。
import { LIMITS } from './limits.js';
import {
  EMPTY_POOL_REFRESH_MS,
  STEADY_REFRESH_MS,
  createPortStartupRetry,
  isRetryablePortFailure,
} from './port-startup-retry.js';

export function createAuthorization({ db, login, journal, records, backfill, ports, candidates = () => LIMITS.PORT_CANDIDATES }) {
  // 授权身份分辨点（二审 r4 D4，唯一实现）：核验目标＝account 表管理记录；授权＝platform_account
  // 活动行的已存凭据（解密经 login 域单点 cookiesFor）。凭据只用于授权与池账号隔离，不决定目标。
  // 活动授权账号枚举＝唯一 SELECT 表示（B04 M3：隔离比对 uid 与授权分辨共用同一查询）。
  function activePixivAccountUids() {
    return db
      .prepare("SELECT account_uid FROM platform_account WHERE platform = 'P' AND status = 'active' ORDER BY id")
      .all()
      .map((r) => r.account_uid);
  }

  function selectAuthorization(detailAccountUids) {
    let first = null;
    let selected = null;
    for (const accountUid of activePixivAccountUids()) {
      const cookies = login.cookiesFor('P', accountUid);
      if (!cookies) continue;
      const auth = { accountUid, cookies };
      detailAccountUids?.push(accountUid);
      if (!selected && ports.hasQualifiedPort(accountUid)) {
        if (!detailAccountUids) return auth;
        selected = auth;
      }
      // 端口尚未核验时仍需提供登录身份，供绑定补捞触发资格核验。
      first ??= auth;
    }
    return selected ?? first;
  }

  function pixivAuthorization() {
    const detailAccountUids = [];
    const auth = selectAuthorization(detailAccountUids);
    return auth && { ...auth, detailAccountUids };
  }

  function crawlAuthorization() {
    return pixivAuthorization();
  }

  // R09-PORT-01 六项资格逐口实际核验：核验动作在 port-qualification.js——探测＝login 既有权威
  // 会话校验经该口 egress 发起；隔离＝读池内出口登记事实（未登记→isolation=null 未核验，整口
  // 如实不合格并暂停该口请求，G-CAND-251）。
  let notifyAvailable;
  let startupRetry;
  async function qualifyBatch(targets, changedPort) {
    const outcomes = new Map();
    const results = await Promise.all(targets.map(async port => {
      const { accountUid, cookies } = login.portCredentials(port) ?? { accountUid: null, cookies: null };
      const result = await ports.qualifyPort({ port, accountUid, cookies }, port === changedPort);
      outcomes.set(port, result);
      if (result?.qualified) {
        startupRetry?.markQualified(port);
        return true;
      }
      if (result?.failedItems?.length) journal?.append({
        type: 'port_qualification_failed', port, failedItems: result.failedItems, probe: result.probe,
      });
      return false;
    }));
    const available = results.some(Boolean);
    if (available) notifyAvailable?.();
    return { available, outcomes };
  }

  async function qualifyPixivPorts(onlyPort, changedPort = onlyPort) {
    const { available } = await qualifyBatch(
      candidates().filter(port => onlyPort === undefined || onlyPort === port),
      changedPort,
    );
    return available;
  }

  // 594 绑定补捞（二审 r4 D4）：identity 域绑定写入事实 → 该画师账号历史回捞。P 走授权身份
  // 凭据＋端口池链；D/Y 直连取数（与登录 onBound 时代的取数链同型，仅触发源改为绑定写入）。
  // 结果与失败都落事实日志（D5）：不虚报、不静默吞掉。
  function onArtistAccountBound({ platform, accountUid, catalogTag }) {
    const job = (async () => {
      if (platform === 'P') {
        const auth = pixivAuthorization();
        if (!auth) throw new Error('no_credential');
        if (!ports.hasQualifiedPort(auth.accountUid)) await qualifyPixivPorts();
        return records.fetchAccountRecords('P', accountUid, auth.accountUid, {
          detailAccountUids: auth.detailAccountUids,
        });
      }
      return records.fetchAccountRecords(platform, accountUid, undefined, { catalogTag });
    })();
    job
      .then((found) => backfill.runBackfill(platform, async () => found))
      .then((r) => journal.append({ type: 'backfill_completed', platform, accountUid, total: r.total }))
      .catch((err) =>
        journal.append({ type: 'backfill_failed', platform, accountUid, reason: String(err?.message ?? err) }),
      );
  }

  const isolationAccountUid = (port) => {
    const credentials = login.portCredentials(port);
    return credentials?.cookies ? credentials.accountUid : null;
  };
  const hasPixivPortAccount = () => candidates().some(port => login.portCredentials(port));

  let portRefresh;
  async function readyPixivAuthorization() {
    // 扫描期间原口仍可用。重排撤销资格后，等本轮核验完成再选择授权账号。
    if (portRefresh) {
      const current = crawlAuthorization();
      if (current && ports.hasQualifiedPort(current.accountUid)) return current;
      await portRefresh;
    }
    return crawlAuthorization();
  }

  function prepareStartupPorts(observeExits, signal, onAvailable) {
    let timer;
    notifyAvailable = onAvailable;
    const retryController = createPortStartupRetry({
      candidates,
      hasCredentials: (port) => Boolean(login.portCredentials(port)?.cookies),
      observeExits,
      qualifyBatch,
      signal,
    });
    startupRetry = retryController;
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      retryController.cancel();
      if (startupRetry === retryController) startupRetry = undefined;
      notifyAvailable = undefined;
    }, { once: true });
    function refresh() {
      portRefresh = refreshPorts().finally(() => { portRefresh = undefined; });
      return portRefresh;
    }
    async function refreshPorts() {
      if (signal.aborted) return;
      retryController.beginRound();
      let retry = false;
      try {
        if (!hasPixivPortAccount()) return;
        retry = true;
        const exitFaults = new Set();
        await observeExits(undefined, signal, {
          onLineFault: (port) => exitFaults.add(port),
        });
        if (signal.aborted) return;
        const { available, outcomes } = await qualifyBatch(candidates());
        retry = !available;
        if (!signal.aborted) {
          const retryEntries = new Map();
          for (const port of candidates()) {
            if (!login.portCredentials(port)?.cookies) continue;
            const exitLineFault = exitFaults.has(port);
            const qualification = outcomes.get(port);
            if (isRetryablePortFailure({ exitLineFault, qualification })) {
              retryEntries.set(port, { needsExit: exitLineFault });
            }
          }
          retryController.schedule(retryEntries);
        }
      } finally {
        if (!signal.aborted) {
          timer = setTimeout(() => refresh().catch(err =>
            console.error('Pixiv port refresh failed', err.message)), retry ? EMPTY_POOL_REFRESH_MS : STEADY_REFRESH_MS);
          timer.unref();
        }
      }
    }
    return refresh();
  }

  return { pixivAuthorization, readyPixivAuthorization, onArtistAccountBound, qualifyPixivPorts, isolationAccountUid, prepareStartupPorts };
}
