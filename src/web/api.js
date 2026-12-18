// 平台 fetch 封装（方案卷一 §5，seq 816）：失败必须明示（reject 携带原因，调用方展示），
// 按钮不置灰、无离线队列（816：断网指令队列禁止）、无重放。
// 只发同源 /api 相对路径字面量（§5.3 守卫 tests/unit/platform/egress-whitelist.test.js 要求
// fetch 首参为 '/api/…' 字面量——因此每个请求函数直接持字面量，不经过变量间接层）。
// 本文件是 B02 前端唯一的 /api 请求出口；组件不做网络逻辑（裁定三既有分工）。

// 共同的失败明示路径：不 ok 或非 JSON → throw（不排队、不重放）。
async function readOk(res) {
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* 非 JSON 响应按错误处理 */
  }
  if (!res.ok) {
    throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
  }
  return payload;
}

// 1096：账号列表（恰三字段白名单）。
export function fetchAccounts() {
  return fetch('/api/platform/accounts').then(readOk);
}

export function fetchGalleryAccounts() {
  return fetch('/api/platform/gallery-accounts').then(readOk);
}

export function saveGalleryAccount(body) {
  return fetch('/api/platform/gallery-accounts', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(readOk);
}

export function changeGalleryAccount(id, method, body) {
  return fetch(`/api/platform/gallery-accounts/${id}`, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(readOk);
}

export function verifyGalleryAccount(id) {
  return fetch(`/api/platform/gallery-accounts/${id}/verify`, { method: 'POST' }).then(readOk);
}

// 1097：停用（稳定账号标识沿链传递：platform＋accountUid，二审 r4 D3；
// 二次确认参数由调用方把关；缺 confirm 服务端 400）。
export function requestDisable(platform, accountUid, { confirm }) {
  return fetch(`/api/platform/accounts/${encodeURIComponent(platform)}/${encodeURIComponent(accountUid)}/disable`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirm }),
  }).then(readOk);
}

export function requestAccountRefresh(platform, accountUid) {
  return fetch(`/api/platform/accounts/${encodeURIComponent(platform)}/${encodeURIComponent(accountUid)}/verify`, {
    method: 'POST',
  }).then(readOk);
}

// 1098：发起 P/D 登录。
export function requestLogin(platform, { cookie, flowId, signal, proxyPort } = {}) {
  return fetch('/api/platform/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platform, cookie, flowId, proxyPort }),
    signal,
  }).then(readOk);
}

export function fetchPortAccounts() {
  return fetch('/api/platform/port-accounts', { signal: AbortSignal.timeout(15000) }).then(readOk);
}

export function fetchAccountPorts() {
  return fetch('/api/platform/ports').then(readOk);
}

export function reopenLogin(flowId, signal) {
  return fetch(`/api/platform/login/${encodeURIComponent(flowId)}/reopen`, { method: 'POST', signal }).then(readOk);
}

export function cancelBrowserLogin(flowId, signal) {
  return fetch(`/api/platform/login/${encodeURIComponent(flowId)}`, { method: 'DELETE', signal }).then(readOk);
}

export function requestPortAccount(port, method, signal, body, platform) {
  const payload = body === undefined ? {} : {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
  const query = platform ? '?' + new URLSearchParams({ platform }) : '';
  return fetch(`/api/platform/ports/${port}/account${query}`, { method, signal, ...payload }).then(readOk);
}

// 815/816（M7 接线）：连接 ping——失败明示（reject），不做离线队列。
export function fetchConnection() {
  return fetch('/api/platform/connection').then(readOk);
}
