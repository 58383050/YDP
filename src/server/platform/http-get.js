// 服务端唯一出网点（方案 §5.3）：调用方固定白名单＝account-health/probe-runner.js（本批）、
// identity/identify.js（M5，未建）。除白名单外任何文件不得 import 本文件。
// 裁定三：前端不驱动抓取；本文件只由后台探活调用，且测试时 url 指向本地假平台服务（真实 socket，不 mock），
// 不连真实平台、不用生产凭据。
export async function httpGet(url, { timeoutMs = 5000 } = {}) {
  const controller = new AbortController();
  // 149/151（SR-M3-B19）：计时覆盖到正文读取完成/失败——响应头先到、正文停滞时仍按 timeoutMs
  // 收口；完成后统一在 finally 清理，不在响应头返回处提前取消。
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res;
    try {
      res = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    } catch (err) {
      return {
        ok: false,
        status: 0,
        finalUrl: url,
        redirectedOffDomain: false,
        errorKind: err?.name === 'AbortError' ? 'timeout' : 'connection',
        headers: { accountUid: '', pageKind: '', isHomepage: false, requiresLogin: false, retryAfter: '' },
      };
    }
    try {
      await res.text();
    } catch (err) {
      return {
        ok: false,
        status: res.status,
        finalUrl: res.url,
        redirectedOffDomain: false,
        // abort 打断正文读取同属超时路径（timeout），不降级为 read_failed；其余读错误保持 read_failed。
        errorKind: err?.name === 'AbortError' ? 'timeout' : 'read_failed',
        headers: collectHeaders(res.headers),
      };
    }
    return {
      ok: true,
      status: res.status,
      finalUrl: res.url,
      redirectedOffDomain: !sameOrigin(url, res.url),
      errorKind: null,
      headers: collectHeaders(res.headers),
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
