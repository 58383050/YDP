// seq 24/696：卡片「定位」动作 → 既有 reveal 端点（服务端 spawn 数组参数，本壳不拼路径）。
// 页级唯一身份随请求下发（seq 646 一页一卡）：同作品的 p1 卡必须定位到 p1 的文件。
export async function revealWork(card) {
  try {
    await fetch('/api/waterfall/reveal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workId: card.workId, pageKey: card.pageKey ?? null }),
    });
  } catch {
    /* 定位失败不打断浏览（404 未下载等由端点如实报，不猜路径） */
  }
}
