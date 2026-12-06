// Pixiv 端口资格生产核验（seq 92 (3)/1083 R09-PORT-01 六项资格；二审 r4 D1 去常量化、r5 B1 真实证据）。
// 职责：组合根每口调用一次 qualifyPort，逐项取得真实证据后经 pool.setQualification 登记；
// 池只消费登记结果（「按核验且当前可用」中的核验动作在本模块，不在池内）。
// 六项证据来源（r5 B1 判定口径：不能核验的项如实置 null/false，不得置 true；失败结果不得转合格）：
// - 监听：127.0.0.1:port TCP 探测（§9.2 工程细节）；
// - 有效 Cookie＋目标资源访问授权＋出口健康＋冷却：一次探测＝login 域既有权威会话校验
//   （PROTOCOLS.P.verify：带 Cookie 取其验证路径，requires-login 头与身份头核对）经该口
//   egress 发起——探测目标就是既有校验的目标资源路径（robots.txt 不构成授权证据，r5 B1-4），
//   Cookie 有效性由既有权威实现判定，不以「存在」冒充「有效」（r5 B1-2）。判读：
//   ok → cookieAccountUid=uid、exitHealth=true、resourceAccess=true、cooldownClear=true；
//   requires_login／identity_mismatch → 响应已抵达（exitHealth=true）但 Cookie 无效/身份不符
//   （cookieAccountUid=null）、resourceAccess=false、cooldownClear=true；
//   status_429 → 已授权但限流：resourceAccess=true、cooldownClear=false；
//   status_NNN（其余 ≥400）→ 未授权：resourceAccess=false、cookieAccountUid=null；
//   status 0／负数／非整数／errorKind／异常＝未取得响应（r5 B1-1）→ exitHealth=false、
//   resourceAccess=false、cooldownClear=null，整口不合格；
// - 独立 IP/账号隔离：读池内出口登记事实（唯一持有者；r6 R3-B01 生产读链）——
//   exitSharedWithOtherAccount 三态：null（出口未登记）→ isolation=null 未核验，整口如实
//   不合格并暂停该口请求（G-CAND-251 seq 239 原文：可验证出口不足时端口标为不可用/待确认
//   并暂停相关请求，不能假装满足 8 口）；已登记且与他账号合格口共享 → isolation=false；
//   已登记且无跨账号共享 → isolation=true。出口观测登记的生产供给方＝B04 seq 239 承接
//  （登记点 pool.setExitMapping），本批不造出口事实、不以端口号冒充（r5 B1-3）。
// 探测仅在监听成立且凭据解密可得时发起——明显不合格的口不产生出网流量；探测异常＝不能核验，
// 该口不合格（不是回退，是核验结果）。
// 节点互异（seq 239）：节点身份唯一事实源＝port_observation.node_ref（去敏别名）；注入
// nodeRefs() 取「每口最近一条带别名的观测」。无别名＝节点身份未核验（null）→ 整口不合格并
// 暂停（239「节点数不足须待确认并暂停」）；有别名且与他口同名＝共享上游节点（false）→ 同样
// 不合格。不同出口 IP 不能证明节点不同，故 IP 互异不能替代本项。
import net from 'node:net';

// status_NNN 形态（login PROTOCOLS.verify 对非 200 整数状态响应的归因）。
const STATUS_REASON_RE = /^status_(\d+)$/;

export function nodeIsolationOf(port, refs) {
  const nodeRef = refs.get(port);
  return nodeRef == null ? null : ![...refs].some(([other, ref]) => other !== port && ref === nodeRef);
}

export function createPortQualifier({
  pool, verifySession, observeExit, nodeRefs = () => new Map(), now = () => Date.now(),
}) {
  // @state-holder port-qualification-probes — newest in-flight verification per port.
  const pending = new Map();
  function tcpListener(port) {
    return new Promise((resolve) => {
      const s = net.connect({ port, host: '127.0.0.1', timeout: 1000 });
      s.once('connect', () => {
        s.destroy();
        resolve(true);
      });
      const fail = () => resolve(false);
      s.once('timeout', fail);
      s.once('error', fail);
    });
  }

  async function qualifyPort({ port, accountUid, cookies }, accountChanged) {
    const probeId = Symbol();
    pending.set(port, probeId);
    pool.setQualification(port, {});
    if (accountChanged && cookies) await observeExit(port);
    const listener = await tcpListener(port);
    // 初值＝未探测：Cookie 无、资源/健康不成立、冷却与隔离未核验（null 不是 true）
    let cookieAccountUid = null;
    let resourceAccess = false;
    let exitHealth = false;
    let cooldownClear = null;
    let probe = null; // null＝未探测；否则 ok | requires_login | status_NNN | errorKind
    if (listener && cookies && accountUid) {
      try {
        const v = await verifySession({ accountUid, cookies, egress: { kind: 'port', port } });
        probe = v.ok ? 'ok' : (v.reason ?? 'unknown');
        const m = STATUS_REASON_RE.exec(probe);
        const status = m ? Number(m[1]) : null;
        if (v.ok) {
          cookieAccountUid = accountUid; // 既有权威校验通过＝Cookie 有效（不以存在冒充有效）
          exitHealth = true;
          resourceAccess = true;
          cooldownClear = true;
        } else if (probe === 'requires_login' || probe === 'identity_mismatch') {
          exitHealth = true; // 响应已抵达——通路健康、Cookie 无效/身份不符
          cooldownClear = true;
        } else if (status != null) {
          // r5 B1-1 防护：status 0/负数（regex \d+ 不含负号，0 在此拦下）＝未取得响应，
          // 不得转为健康/合格；非整数形态不会以 status_NNN 到达（\d+ 仅整数）
          if (status > 0) {
            exitHealth = true;
            resourceAccess = status === 429; // 429＝已授权但限流（归冷却）；其余 ≥400＝未授权
            cooldownClear = status !== 429;
          }
        }
        // else：probe＝errorKind（connection/timeout…）＝未取得响应，保持初值
      } catch {
        probe = 'threw'; // 探测异常＝不能核验：保持未取得响应初值（不是回退）
      }
    }
    // 隔离（r6 R3-B01）：判读＝池内出口登记事实的唯一读点，不在本模块另建出口登记。
    // null（未登记）＝未核验 → 整口不合格（暂停），与 G-CAND-251 的待确认处置一致。
    const exitShared = pool.exitSharedWithOtherAccount(port, accountUid);
    const isolation = exitShared == null ? null : !exitShared;
    // 节点互异（239）：有别名才可判；与他口同名＝共享节点；无别名＝未核验。
    const nodeIsolation = nodeIsolationOf(port, nodeRefs());
    const evidence = {
      listener,
      cookieAccountUid,
      cookies,
      resourceAccess,
      exitHealth,
      isolation,
      cooldownClear,
      nodeIsolation,
    };
    if (pending.get(port) !== probeId) return { qualified: false, failedItems: [], probe: 'superseded', at: now() };
    pending.delete(port);
    const result = pool.setQualification(port, evidence);
    return { ...result, probe, at: now() };
  }

  return { qualifyPort, hasQualifiedPort: pool.hasQualifiedPort };
}
