// B06 M2（708/REQ-D019-1）：前端显式点击下载的请求与回执格式化（单一消费链：CardActions/PreviewDialog）。
function formatNotice(result, tier) {
  const label = tier == null ? '' : `（档位 ${tier}）`;
  if (result?.created) return `已加入下载队列${label}`;
  if (result?.reason === 'local_complete') return `该图片已下载${label}`;
  if (result?.reason === 'task_exists') return `已在下载队列中${label}`;
  if (result?.reason === 'source_deferred') return `来源暂时受限，已保留下载请求并将在恢复后自动重试${label}`;
  return `下载未执行${label}：${result?.reason ?? '未知原因'}`;
}

export async function submitDownload(req) {
  try {
    const res = await fetch('/api/download/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workId: req?.workId,
        pageKey: req?.pageKey ?? null,
        tier: req?.tier ?? null,
        angle: req?.angle ?? 0,
      }),
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      /* 非 JSON 响应按错误处理 */
    }
    if (!res.ok) throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
    return { notice: formatNotice(payload, req?.tier) };
  } catch (err) {
    const label = req?.tier == null ? '' : `（档位 ${req.tier}）`;
    return { notice: `下载请求失败${label}：${String(err?.message ?? err)}` };
  }
}

// PF-079/907：已拥有作品的人工重下入口。前端只发同一 /api/library/redownload 语义
// （relPath + force），不新增第二套开关；是否建任务、替代名与原件保护由下载域判定。
function formatRedownload(result) {
  if (result?.created) return '已加入下载队列（人工重下）';
  if (result?.deferred) return '来源暂时受限，已保留人工重下请求并将在恢复后自动重试';
  if (result?.pending) return '已在下载队列中（人工重下）';
  if (result?.reason === 'task_exists') return '已在下载队列中（人工重下）';
  return `重下未执行：${result?.reason ?? '未知原因'}`;
}

export async function submitRedownload(relPath) {
  if (typeof relPath !== 'string' || relPath === '') return { notice: '该作品暂无本地文件记录，无法重下' };
  try {
    const res = await fetch('/api/library/redownload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ relPath, force: true }),
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      /* 非 JSON 响应按错误处理 */
    }
    if (!res.ok) throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
    return { notice: formatRedownload(payload) };
  } catch (err) {
    return { notice: `重下请求失败：${String(err?.message ?? err)}` };
  }
}
