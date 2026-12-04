// 补回域前端请求封装（seq 795—809）：失败一律 throw 明示，不排队、不重放。
// fetch 首参为 '/api/…' 字面量（同源出网守卫要求），故每个请求函数直接持字面量。
async function readOk(res) {
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* 非 JSON 响应按错误处理 */
  }
  if (!res.ok) throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
  return payload;
}

const postInit = (body) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body ?? {}),
});

export const fetchMissing = () => fetch('/api/restore/missing').then(readOk);
export const fetchPending = () => fetch('/api/restore/pending').then(readOk);
export const requestRestoreDownload = (body) => fetch('/api/restore/download', postInit(body)).then(readOk);
export const confirmPending = (id) =>
  fetch(`/api/restore/pending/${encodeURIComponent(id)}/confirm`, postInit()).then(readOk);
export const discardPending = (id) =>
  fetch(`/api/restore/pending/${encodeURIComponent(id)}/discard`, postInit()).then(readOk);
export const retryPending = (id) =>
  fetch(`/api/restore/pending/${encodeURIComponent(id)}/retry`, postInit()).then(readOk);

// 798：读取待确认候选内容，供人工在界面查看图像或安全文本摘要后再决定确认/删除。
export async function fetchPendingContent(id) {
  const res = await fetch(`/api/restore/pending/${encodeURIComponent(id)}/content`);
  if (!res.ok) {
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      /* 非 JSON 错误 */
    }
    throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.startsWith('image/')) {
    return { kind: 'image', blob: await res.blob() };
  }
  return { kind: 'text', text: await res.text() };
}
