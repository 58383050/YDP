// B06 M2（708/REQ-D019-1）：前端显式点击下载的请求与回执格式化（单一消费链：CardActions/PreviewDialog）。
import Vue from 'vue';
import { cardInstanceKey } from './card-identity.js';
import { showOperationNotice } from '../shell/operation-notice.js';

// @state-holder submissions.pages write=submitDownload read=submissionState,submitDownload
// 点击到入库之间尚无 SSE，短回执只占当前图片页，新请求使旧回执失效。
const submissions = Vue.observable({ pages: {} });

export function submissionState(card) {
  return submissions.pages[cardInstanceKey(card)]?.state;
}

function formatNotice(result, tier) {
  const label = tier == null ? '' : `（档位 ${tier}）`;
  if (result?.created) {
    showOperationNotice('downloadStarted');
    return '';
  }
  if (result?.reason === 'local_complete') return `该图片已下载${label}`;
  if (result?.reason === 'task_exists') return `已在下载队列中${label}`;
  if (result?.reason === 'source_deferred') return `来源暂时受限，已保留下载请求并将在恢复后自动重试${label}`;
  return `下载未执行${label}：${result?.reason ?? '未知原因'}`;
}

export async function submitDownload(req) {
  const key = cardInstanceKey(req);
  const entry = { state: 'submitting' };
  submissions.pages = { ...submissions.pages, [key]: entry };
  const clear = () => {
    if (submissions.pages[key] !== entry) return;
    const { [key]: removed, ...remaining } = submissions.pages;
    submissions.pages = remaining;
  };
  try {
    const res = await fetch('/api/download/request', {
      signal: AbortSignal.timeout(10000),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workId: req?.workId,
        ...(req?.force && { force: true }),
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
    if (payload?.reason === 'local_complete') entry.state = 'exists';
    return { notice: formatNotice(payload, req?.tier) };
  } catch (err) {
    entry.state = 'failed';
    const label = req?.tier == null ? '' : `（档位 ${req.tier}）`;
    return { notice: `下载请求失败${label}：${String(err?.message ?? err)}` };
  } finally {
    if (entry.state === 'submitting') clear();
    else setTimeout(clear, 2000);
  }
}

// PF-079/907：已拥有作品的人工重下入口。前端只发同一 /api/library/redownload 语义
// （relPath + force），不新增第二套开关；建任务与落盘路径由下载域判定。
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
