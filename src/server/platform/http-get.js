// 服务端唯一出网点（方案卷一 §1.4，SR-B01）：程序内一切业务出网都经本文件本函数，
// 不并排另起 fetch/代理实现；受控浏览器窗口内页面请求由浏览器进程发出、不经本通道。
// B02 通道扩展（同一函数内新增可选参数；既有调用面零改动）：
// 1. options.headers：调用方传入 Cookie/认证头（值由调用方从 sessions/accounts 组装；
//    通道本身不读凭据存储——凭据事实单点在 sessions/accounts）。
// 2. options.egress：出口选择——{kind:'direct'}｜{kind:'port', port}（Pixiv 端口池选定口，
//    本地转发代理）｜{kind:'proxy', url}（network-health 验证过的线路）。通道只按指示出网；
//    缺省使用环境代理设置。显式选口/换线分别归 port-pool.js 与 network-health.js。
// 3. 返回值新增 body（文本体）：业务 JSON/图像由调用方解析，通道不做业务解析；
//    图像中途断开仍走 read_failed/timeout 分类（errorKind 语义不变）。
// 3a. B05 M4：options.binary 为真时以 arrayBuffer 读正文并返回 Uint8Array（图像字节不得按
//    UTF-8 解成文本）；缺省路径仍 text()、body:string——既有调用面零改动。headers 采集增
//    contentType（预览端点按实际响应头出 Content-Type）。
// 4. 调用面不变；增采 cf-mitigated
// 5. 受控浏览器边界：登录窗口内页面请求不经本通道（§1.4 第 5 点）。
// 调用方白名单见 tests/unit/platform/egress-whitelist.test.js（每批登记）。
// egress 的隧道实现用 undici ProxyAgent（HTTP CONNECT，支持 https 目标）——传输层选型属
// 方案 §9.2 工程实现细节，不含业务判定；direct 路径维持全局 fetch（行为不变）。
import { LIMITS } from './limits.js';
import { schedulePixivAjax } from './pixiv-ajax.js';
import { requestClock } from './request-lanes.js';
import { galleryResponse, retireGalleryProxy } from './gallery-process.js';
import { environmentEgress, proxyUrlOf } from './proxy-egress.js';

const NATIVE_FETCH = globalThis.fetch;
let undiciPromise = null;
function loadUndici() {
  return (undiciPromise ??= import('undici'));
}

// 4-1：LRU 上限＝候选端口数＋4 个 proxy 余量 [选择]。
const K_CAP = LIMITS.PORT_CANDIDATES.length + 4;
// @state-holder proxy-agents — 共享代理连接池与 LRU 顺序。
const proxyAgents = new Map(); // egress 标识 -> ProxyAgent（同一出口复用同一 Agent，避免每次建连开销）

function createProxyClient(Pool) {
  // Capture the status in the CONNECT dispatcher before ProxyAgent turns refusals into aborts.
  return (origin, options) => new Pool(origin, options).compose((dispatch) => (request, handler) => dispatch(request, {
    onRequestStart: handler.onRequestStart.bind(handler),
    onResponseStart: handler.onResponseStart.bind(handler),
    onResponseError: handler.onResponseError.bind(handler),
    onRequestUpgrade(controller, statusCode, headers, socket) {
      if (statusCode === 200) return handler.onRequestUpgrade(controller, statusCode, headers, socket);
      socket.destroy();
      const error = Object.assign(new Error('HTTP CONNECT rejected'), { proxyConnectStatus: statusCode });
      handler.onResponseError(controller, error);
    },
  }));
}

export function retirePortAgent(port) {
  retireGalleryProxy(proxyUrlOf({ kind: 'port', port }));
  const key = `port:${port}`;
  const agent = proxyAgents.get(key);
  proxyAgents.delete(key);
  agent?.close();
}

async function agentFor(egress) {
  const key = egress.kind === 'proxy' ? `p:${egress.url}` : `port:${egress.port}`;
  const hit = proxyAgents.get(key);
  if (hit) {
    // 命中即续期：Map 插入序即最近使用序。
    proxyAgents.delete(key);
    proxyAgents.set(key, hit);
    return hit;
  }
  const { Pool, ProxyAgent } = await loadUndici();
  const uri = proxyUrlOf(egress);
  const agent = new ProxyAgent({ uri, clientFactory: createProxyClient(Pool) });
  proxyAgents.set(key, agent);
  if (proxyAgents.size > K_CAP) {
    // 淘汰最早键；close() 等在途请求完成后再释放连接（不是 destroy）。
    const oldest = proxyAgents.keys().next().value;
    const evicted = proxyAgents.get(oldest);
    proxyAgents.delete(oldest);
    evicted.close?.();
  }
  return agent;
}

async function dispatcherFor(url, egress) {
  const route = egress == null ? environmentEgress(new URL(url)) : { egress };
  if (route?.configurationError) throw Object.assign(new Error('invalid proxy'), { code: 'INVALID_PROXY' });
  const selected = route?.egress;
  return selected && selected.kind !== 'direct' ? agentFor(selected) : undefined;
}

function gallerySite(url) {
  const target = URL.parse(url);
  if (target?.protocol !== 'https:') return null;
  if (target.origin === 'https://www.pixiv.net' && (target.pathname === '/' || target.pathname.startsWith('/ajax/'))) return 'P';
  if (target.origin === 'https://danbooru.donmai.us') return 'D';
  if (target.origin === 'https://yande.re') return 'Y';
  return null;
}

export function galleryGet(url, options) {
  return httpGet(url, { gallerySource: gallerySite(url), ...options });
}

export function httpGet(url, options) {
  return schedulePixivAjax(url, options?.egress, () => observedGet(url, options));
}

function nativeClock(route, binary) {
  if (!route?.source) return null;
  const proxy = route.kind === 'direct' ? null : proxyUrlOf(route);
  return requestClock({ platform: route.source, proxy, binary });
}

async function observedGet(url, options) {
  const route = options?.egress;
  if (options?.gallerySource) return request(url, options);
  const clock = nativeClock(route, options?.binary);
  if (clock) {
    try {
      await clock.worker(route).permit();
    } catch (error) {
      return { ok: false, status: 429, headers: { retryAfter: error.retryAfter } };
    }
  }
  const recorder = route?.recorder;
  const token = recorder?.attempt(route.port ?? 0);
  let response;
  try {
    response = await request(url, options);
    if (response.status === 429) clock?.cool(response.headers.retryAfter);
    return response;
  } finally {
    recorder?.done(token, response);
  }
}

export function httpPostForm(url, fields, { timeoutMs }) {
  return request(url, { timeoutMs }, fields);
}

async function request(url, {
  freshProxy = false, timeoutMs = 5000, headers, egress, binary = false, onChunk, signal: externalSignal,
  includeSessionAccountUid = false, readErrorBody = true, gallerySource, auth, idleTimeoutMs,
} = {}, fields) {
  const controller = new AbortController();
  const abortSignals = [externalSignal, egress?.signal].filter(Boolean);
  const onAbort = () => controller.abort();
  for (const sig of abortSignals) {
    if (sig.aborted) controller.abort();
    else sig.addEventListener('abort', onAbort, { once: true });
  }
  // 149/151（SR-M3-B19）：计时覆盖到正文读取完成/失败——响应头先到、正文停滞时仍按 timeoutMs
  // 收口；完成后统一在 finally 清理，不在响应头返回处提前取消。
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let idle, lastProgress = Date.now();
  function checkIdle() {
    const left = idleTimeoutMs - (Date.now() - lastProgress);
    if (left <= 0) controller.abort();
    else idle = setTimeout(checkIdle, left);
  }
  if (idleTimeoutMs) idle = setTimeout(checkIdle, idleTimeoutMs);
  let isolated = null;
  let res;
  try {
    try {
      if (freshProxy) {
        const { Pool, ProxyAgent } = await loadUndici();
        isolated = new ProxyAgent({ uri: proxyUrlOf(egress), clientFactory: createProxyClient(Pool) });
      }
      const dispatcher = !gallerySource && (isolated ?? await dispatcherFor(url, egress));
      const options = { signal: controller.signal, headers, redirect: 'follow' };
      if (fields) {
        // Each fetch implementation recognizes only its own FormData objects.
        const form = dispatcher ? new (await loadUndici()).FormData() : new FormData();
        for (const field of fields) form.append(...field);
        Object.assign(options, { method: 'POST', body: form, redirect: 'error' });
      }
      if (gallerySource) {
        const route = egress ? { egress } : environmentEgress(new URL(url));
        if (route?.configurationError) throw Object.assign(new Error('invalid proxy'), { code: 'INVALID_PROXY' });
        const proxy = route?.egress && route.egress.kind !== 'direct' ? proxyUrlOf(route.egress) : undefined;
        res = await galleryResponse(gallerySource, url, { proxy, headers, binary, timeoutMs, includeSessionAccountUid, auth }, egress);
      } else if (dispatcher) {
        const { fetch: undiciFetch } = await loadUndici();
        res = await undiciFetch(url, { ...options, dispatcher });
      } else {
        res = await fetch(url, options);
      }
    } catch (err) {
      const connectionCode = err?.cause?.code ?? err?.cause?.errors?.[0]?.code ?? err?.code;
      const proxyConnectStatus = err?.cause?.proxyConnectStatus;
      return {
        ok: false,
        status: 0,
        finalUrl: url,
        redirectedOffDomain: false,
        wrongEndpoint: false,
        errorKind: ['http_429', 'gallery_unavailable', 'read_failed', 'auth_invalid'].includes(err?.outcome) ? err.outcome
          : err?.name === 'AbortError' || err?.outcome === 'timeout' ? 'timeout' : 'connection',
        ...(/^[A-Z][A-Z_0-9]+$/.test(connectionCode ?? '') ? { connectionCode } : {}),
        ...(proxyConnectStatus === undefined ? {} : { proxyConnectStatus }),
        headers: { accountUid: '', pageKind: '', requiresLogin: false, retryAfter: err?.retryAfter ?? '', contentType: '' },
        body: '',
      };
    }
    let body = '';
    try {
      // binary 路径按原始字节读（图像）；仅 2xx 成功响应传 onChunk 上报字节进度，非 2xx 错误正文不计入进度（R2）。
      if (!res.ok && !readErrorBody) {
        await res.body?.cancel();
      } else if (binary && (onChunk || idle) && res.ok && res.body) {
        const declared = res.headers.get('content-length');
        const expected = declared == null || declared === '' ? null : Number(declared);
        const total = Number.isFinite(expected) && expected >= 0 ? expected : null;
        const reader = res.body.getReader();
        const chunks = [];
        for (;;) {
          const part = await reader.read();
          if (part.done) break;
          if (idle && part.value.byteLength) lastProgress = Date.now();
          chunks.push(part.value);
          if (onChunk) await onChunk(part.value, total);
        }
        body = Buffer.concat(chunks);
      } else {
        body = binary ? new Uint8Array(await res.arrayBuffer()) : await res.text();
      }
    } catch (err) {
      return {
        ok: false,
        status: res.status,
        finalUrl: res.url,
        redirectedOffDomain: false,
        wrongEndpoint: !sameEndpoint(url, res.url),
        // abort 打断正文读取同属超时路径（timeout），不降级为 read_failed；其余读错误保持 read_failed。
        errorKind: err?.name === 'AbortError' ? 'timeout' : 'read_failed',
        headers: collectHeaders(res.headers),
        body: '',
      };
    }
    const responseHeaders = collectHeaders(res.headers);
    if (includeSessionAccountUid) {
      responseHeaders.sessionAccountUid = gallerySource ? res.sessionAccountUid : res.headers.getSetCookie()
        .map((header) => /^user_id=([1-9]\d*)(?:;|$)/.exec(header)?.[1]).find(Boolean);
    }
    return {
      ok: true,
      status: res.status,
      finalUrl: res.url,
      redirectedOffDomain: !sameOrigin(url, res.url),
      wrongEndpoint: !sameEndpoint(url, res.url),
      errorKind: null,
      headers: responseHeaders,
      body,
    };
  } finally {
    for (const sig of abortSignals) sig.removeEventListener('abort', onAbort);
    clearTimeout(timer);
    clearTimeout(idle);
    await isolated?.destroy();
  }
}

// DL-01/1066：大文件流式取件——逐块交给调用方落盘；块间停滞立即失败；总时限另计。
export async function httpStream(
  url,
  { timeoutMs = 30000, idleTimeoutMs = 30000, headers, egress, onChunk, fetchImpl = fetch } = {},
) {
  const controller = new AbortController();
  const clock = nativeClock(egress, true);
  if (clock) {
    try {
      await clock.worker(egress).permit();
    } catch (error) {
      throw Object.assign(new Error('download_http_429'), { retryAfter: error.retryAfter });
    }
  }
  const token = egress?.recorder?.attempt(egress.port ?? 0);
  let observed;
  let totalExpired = false;
  const timer = setTimeout(() => {
    totalExpired = true;
    controller.abort();
  }, timeoutMs);
  try {
    let res;
    try {
      const dispatcher = await dispatcherFor(url, egress);
      if (fetchImpl !== NATIVE_FETCH) {
        res = await fetchImpl(url, { signal: controller.signal, redirect: 'follow', headers });
      } else if (dispatcher) {
        const { fetch: undiciFetch } = await loadUndici();
        res = await undiciFetch(url, { signal: controller.signal, redirect: 'follow', headers, dispatcher });
      } else {
        res = await fetchImpl(url, { signal: controller.signal, redirect: 'follow', headers });
      }
    } catch (err) {
      throw new Error(totalExpired ? 'download_timeout' : 'download_connection');
    }
    if (!res.ok || res.status < 200 || res.status >= 300) {
      observed = { status: res.status, headers: collectHeaders(res.headers) };
      if (res.status === 429) clock?.cool(observed.headers.retryAfter);
      const error = new Error(`download_http_${res.status}`);
      const retryAfter = res.headers.get('retry-after');
      if (retryAfter != null && retryAfter !== '') error.retryAfter = retryAfter;
      await res.body?.cancel();
      throw error;
    }
    if (!res.body) throw new Error('download_read_failed');
    // 缺声明或声明不可解析＝无依据；不得把缺失折算成 0 再判尺寸不符（1066）。
    const declared = res.headers.get('content-length');
    const expected = declared == null || declared === '' ? null : Number(declared);
    const expectedBytes = Number.isFinite(expected) && expected >= 0 ? expected : null;
    const reader = res.body.getReader();
    let received = 0;
    for (;;) {
      let part;
      try {
        part = await readWithIdle(reader, idleTimeoutMs, () => controller.abort());
      } catch (err) {
        if (err.message === 'download_idle_timeout') throw err;
        throw new Error(totalExpired ? 'download_timeout' : 'download_read_failed');
      }
      if (part.done) break;
      received += part.value.length;
      await onChunk?.(part.value, expectedBytes);
    }
    if (expectedBytes !== null && received !== expectedBytes) {
      throw new Error('download_size_mismatch');
    }
    observed = { status: res.status, headers: collectHeaders(res.headers) };
    return {
      ok: true,
      ...observed,
      finalUrl: res.url,
      bytes: received,
      contentLength: expectedBytes,
    };
  } finally {
    clearTimeout(timer);
    egress?.recorder?.done(token, observed);
  }
}

// 块间停滞与总时限分开计时：停滞以竞速方式判负，不等下一次字节。
function readWithIdle(reader, idleTimeoutMs, onIdle) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      onIdle();
      reader.cancel().catch(() => {});
      reject(new Error('download_idle_timeout'));
    }, idleTimeoutMs);
    reader.read().then(
      (part) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(part);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function collectHeaders(headers) {
  return {
    accountUid: headers.get('x-account-uid') ?? '',
    pageKind: headers.get('x-page-kind') ?? '',
    requiresLogin: headers.get('x-requires-login') === '1',
    cfMitigated: headers.get('cf-mitigated') ?? '',
    // 151：保留平台明确 Retry-After，随观察记录传到探活排期；不做产品判定，只采集。
    retryAfter: headers.get('retry-after') ?? '',
    // B05 M4：响应声明的正文类型（预览端点出 Content-Type 的唯一采集点）。
    contentType: headers.get('content-type') ?? '',
  };
}

// 调用前提由上游保证：仅在本文件 fetch 成功、正文读取成功后执行，两参均已是
// 可解析的绝对 URL（请求 URL 或 Response.url），解析不可达失败，不保留回退（SR-M3-B21）。
function sameOrigin(a, b) {
  return new URL(a).origin === new URL(b).origin;
}

// R-07：身份观测只认调用方请求的那个端点。同 origin 跳到别的 pathname 不是该端点的正文；
// 查询串里承载身份语义的参数（P 的 full、Y/D 的名字、Y 作品的 tags／分类开关）被改写，
// 同样不是该端点的正文。其余查询参数不参与身份判定。
const IDENTITY_QUERY_PARAMS = ['full', 'name', 'search[name]', 'tags', 'api_version', 'include_tags'];

function sameEndpoint(a, b) {
  if (!sameOrigin(a, b)) return false;
  const left = new URL(a);
  const right = new URL(b);
  if (left.pathname !== right.pathname) return false;
  return IDENTITY_QUERY_PARAMS.every(
    (param) => left.searchParams.get(param) === right.searchParams.get(param),
  );
}
