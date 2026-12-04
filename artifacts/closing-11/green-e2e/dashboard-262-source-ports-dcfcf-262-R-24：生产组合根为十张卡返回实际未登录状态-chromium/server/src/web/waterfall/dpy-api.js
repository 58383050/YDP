// B05 M5 前端人工 DPY 提交客户端（GM-040/046）：确认标志由本动作显式给出，
// 服务端路由是唯一确认门槛。相似事实读取不在此文件（归 similarity-api.js）。

export async function markDpy({ anchorWorkId, retryOf = null, confirmed = true }) {
  const res = await fetch('/api/waterfall/dpy/mark', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ anchorWorkId, retryOf, confirmed }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error('http_error'), { status: res.status, body });
  if (body?.computationId == null || !Number.isInteger(body.computationId)) {
    throw Object.assign(new Error('dpy_computation_id_missing'), { status: body?.status ?? 500 });
  }
  return body;
}
