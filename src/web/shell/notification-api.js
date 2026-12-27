import { localReadOptions } from './local-read.js';
// F13 通知面请求封装（seq 1045/1046/1055）：读面在通知域；人工决定一律走身份域既有端点。
// 失败一律 throw 明示，不排队、不重放；fetch 首参为 '/api/…' 字面量（同源出网守卫要求）。
export function friendlyNotificationError(code, status) {
  const messages = {
    candidate_not_found: '未找到该候选账号?请刷新后重试?',
    candidate_not_pending: '该候选已处理?请刷新后查看?',
    source_changed: '账号归属已变化?请重新核对后重试?',
    database_locked: '暂时无法保存确认?请稍后重试?',
  };
  if (typeof code === 'string' && /[\u4e00-\u9fff]/.test(code)) return code;
  return messages[code] ?? '操作未生效?请稍后重试?';
}

async function readOk(res) {
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* 非 JSON 响应按错误处理 */
  }
  if (!res.ok) throw new Error(friendlyNotificationError(payload?.error, res.status));
  return payload;
}

const jsonInit = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const fetchNotifications = () => fetch('/api/notifications', localReadOptions()).then(readOk);
export const fetchPendingArchives = () => fetch('/api/notifications/pending-archives').then(readOk);

// seq 1045：归档必须带显式确认；不归档＝既有「恢复」。
export const confirmArchiveAccount = (accountId) =>
  fetch(`/api/accounts/${accountId}`, jsonInit('PATCH', { status: 'archived', confirmArchive: true })).then(readOk);
export const restoreAccountActive = (accountId) =>
  fetch(`/api/accounts/${accountId}`, jsonInit('PATCH', { status: 'active' })).then(readOk);

// seq 1046：弱关联候选的详情与决定。
export const fetchBindingCandidate = (candidateId) =>
  fetch(`/api/notifications/binding-candidates/${candidateId}`).then(readOk);
export const confirmBindingCandidate = (candidateId) =>
  fetch(`/api/binding-candidates/${candidateId}/confirm`, { method: 'POST' }).then(readOk);
export const denyBindingCandidate = (candidateId, createIndependentArtist) =>
  fetch(`/api/binding-candidates/${candidateId}/deny`, jsonInit('POST', { createIndependentArtist })).then(readOk);
