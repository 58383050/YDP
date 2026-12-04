// B09 第三段：杂图反查四端点的唯一前端 HTTP 出口（组件只认这里的函数签名）。
// 只发同源 /api 相对路径字面量（§5.3 守卫）；失败如实抛出，不排队、不重试。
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

export function createBatch(root) {
  return fetch('/api/misc-search/batches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ root }),
  }).then(readOk);
}

// 批次发现（seq 526）：重开后先取列表，再由页面选择未完成批次回读；不依赖用户记住 id。
export function listBatches() {
  return fetch('/api/misc-search/batches').then(readOk);
}

export function advanceBatch(batchId, limit) {
  return fetch(`/api/misc-search/batches/${encodeURIComponent(String(batchId))}/advance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ limit }),
  }).then(readOk);
}

// restore=true 走跨会话恢复读面（只有未决待办与未完任务）；scope 是本次恢复会话的范围
// （首帧由服务端下发，续跑并入本会话推进过的图）。默认是当前会话的完整结果页。
export function readBatch(batchId, { restore = false, scope = null } = {}) {
  const params = [];
  if (restore) {
    params.push('restore=1');
    if (scope !== null) params.push(`scope=${encodeURIComponent(scope.join(','))}`);
  }
  const suffix = params.length === 0 ? '' : `?${params.join('&')}`;
  return fetch(`/api/misc-search/batches/${encodeURIComponent(String(batchId))}${suffix}`).then(readOk);
}

// 逐图缩略图地址（seq 524）：同源相对路径，只按 batch + image 定位单文件。
// 唯一的地址构造点——页面与用例都从这里取，不在模板里手拼。
export function thumbUrlOf(batchId, imageId) {
  return `/api/misc-search/batches/${encodeURIComponent(String(batchId))}/images/${encodeURIComponent(String(imageId))}/thumb`;
}

export function closeBatch(batchId) {
  return fetch(`/api/misc-search/batches/${encodeURIComponent(String(batchId))}/close`, {
    method: 'POST',
  }).then(readOk);
}
