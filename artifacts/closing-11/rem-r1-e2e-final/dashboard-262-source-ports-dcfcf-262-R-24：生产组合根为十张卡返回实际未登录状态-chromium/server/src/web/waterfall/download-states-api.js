// B06 M2（R1/R9）：当前瀑布流已加载卡片的下载状态与角度同步（仅导出同步工厂）。
import { cardInstanceKey } from './card-identity.js';

async function fetchDownloadStates(items) {
  const res = await fetch('/api/waterfall/download-states', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: items.map((c) => ({ artistId: c.artistId, workId: c.workId, pageKey: c.pageKey ?? null })),
    }),
  });
  if (!res.ok) return null;
  const payload = await res.json();
  return payload.states;
}

// R1：nextSeq 随发起递增，appliedSeq 仅在 200 成功状态合入时推进；失败响应（如 503）不推进
// appliedSeq，既丢弃早于已应用事实的旧响应，也不作废已在途的成功响应；同时守住浏览版本。
export function createDownloadStateSync() {
  let nextSeq = 0;
  let appliedSeq = 0;
  return async function syncDownloadStates({ getItems, getVersion, isDestroyed, applyItems }) {
    const items = getItems();
    if (items.length === 0) return;
    const seq = ++nextSeq;
    const version = getVersion();
    try {
      const states = await fetchDownloadStates(items);
      if (!states || isDestroyed() || getVersion() !== version || seq < appliedSeq) return;
      appliedSeq = seq;
      const byKey = new Map(states.map((s) => [cardInstanceKey(s), s]));
      applyItems(
        getItems().map((card) => {
          const next = byKey.get(cardInstanceKey(card));
          return next ? { ...card, ...next } : card;
        }),
      );
    } catch {
      /* 原地状态同步失败不推进 appliedSeq，也不打断浏览 */
    }
  };
}
