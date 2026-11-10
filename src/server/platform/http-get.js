// 服务端唯一出网点（方案卷一 §1.4，SR-B01）：程序内一切业务出网都经本文件本函数，
// 不并排另起 fetch/代理实现；受控浏览器窗口内页面请求由浏览器进程发出、不经本通道。
// B02 通道扩展（同一函数内新增可选参数；既有调用面零改动）：
// 1. options.headers：调用方传入 Cookie/认证头（值由调用方从 sessions/accounts 组装；
//    通道本身不读凭据存储——凭据事实单点在 sessions/accounts）。
// 2. options.egress：出口选择——{kind:'direct'}（缺省）｜{kind:'port', port}（Pixiv 端口池选定口，
//    本地转发代理）｜{kind:'proxy', url}（network-health 验证过的线路）。通道只按指示出网；
//    选口/换线判定分别归 port-pool.js 与 network-health.js，不进通道。
// 3. 返回值新增 body（文本体）：业务 JSON/图像由调用方解析，通道不做业务解析；
//    图像中途断开仍走 read_failed/timeout 分类（errorKind 语义不变）。
// 4. B03 消费者契约保持：既有签名形态（url＋timeoutMs）与既有返回字段不变——probe-runner 零改动。
// 5. 受控浏览器边界：登录窗口内页面请求不经本通道（§1.4 第 5 点）。
// 调用方白名单见 tests/unit/platform/egress-whitelist.test.js（每批登记）。
// egress 的隧道实现用 undici ProxyAgent（HTTP CONNECT，支持 https 目标）——传输层选型属
// 方案 §9.2 工程实现细节，不含业务判定；direct 路径维持全局 fetch（行为不变）。
import { ProxyAgent, fetch as undiciFetch } from 'undici';

const proxyAgents = new Map(); // egress 标识 -> ProxyAgent（同一出口复用同一 Agent，避免每次建连开销）
function agentFor(egress) {
  const key = egress.kind === 'proxy' ? `p:${egress.url}` : `port:${egress.port}`;
  let agent = proxyAgents.get(key);
  if (!agent) {
    const uri = egress.kind === 'proxy' ? egress.url : `http://127.0.0.1:${egress.port}`;
    agent = new ProxyAgent(uri);
    proxyAgents.set(key, agent);
  }
  return agent;
}

export async function httpGet(url, { timeoutMs = 5000, headers, egress } = {}) {
  const controller = new AbortController();
  // 149/151（SR-M3-B19）：计时覆盖到正文读取完成/失败——响应头先到、正文停滞时仍按 timeoutMs
  // 收口；完成后统一在 finally 清理，不在响应头返回处提前取消。
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const dispatcher = egress && egress.kind !== 'direct' ? agentFor(egress) : undefined;
  try {
    let res;
    try {
      if (dispatcher) {
        res = await undiciFetch(url, { signal: controller.signal, redirect: 'follow', headers, dispatcher });
      } else {
        res = await fetch(url, { signal: controller.signal, redirect: 'follow', headers });
      }
    } catch (err) {
      return {
        ok: false,
        status: 0,
        finalUrl: url,
        redirectedOffDomain: false,
        errorKind: err?.name === 'AbortError' ? 'timeout' : 'connection',
        headers: { accountUid: '', pageKind: '', isHomepage: false, requiresLogin: false, retryAfter: '' },
        body: '',
      };
    }
    let body = '';
    try {
      body = await res.text();
    } catch (err) {
      return {
        ok: false,
        status: res.status,
        finalUrl: res.url,
        redirectedOffDomain: false,
        // abort 打断正文读取同属超时路径（timeout），不降级为 read_failed；其余读错误保持 read_failed。
        errorKind: err?.name === 'AbortError' ? 'timeout' : 'read_failed',
        headers: collectHeaders(res.headers),
        body: '',
      };
    }
    return {
      ok: true,
      status: res.status,
      finalUrl: res.url,
      redirectedOffDomain: !sameOrigin(url, res.url),
      errorKind: null,
      headers: collectHeaders(res.headers),
      body,
    };
  } finally {
    clearTimeout(timer);
  }
}

function collectHeaders(headers) {
  return {
    accountUid: headers.get('x-account-uid') ?? '',
    pageKind: headers.get('x-page-kind') ?? '',
    isHomepage: headers.get('x-homepage') === '1',
    requiresLogin: headers.get('x-requires-login') === '1',
    // 151：保留平台明确 Retry-After，随观察记录传到探活排期；不做产品判定，只采集。
    retryAfter: headers.get('retry-after') ?? '',
  };
}

// 调用前提由上游保证：仅在本文件 fetch 成功、正文读取成功后执行，两参均已是
// 可解析的绝对 URL（请求 URL 或 Response.url），解析不可达失败，不保留回退（SR-M3-B21）。
function sameOrigin(a, b) {
  return new URL(a).origin === new URL(b).origin;
}
