// B05 M5 整改 r11-b04f（seq 650/651）：位置锚点求取——两函数都只回答「当前位置由哪个作品代表」：
// 视口顶部（跨过顶边的卡；顶边落在卡间隙取下方最近一张）与页首（持久化回写）。空页＝null。
// 从 WaterfallPage.vue 整体移出（单文件 20 KB 上限，按功能边界拆分）；组件只 import＋转调。
// B06 M1 整改 J-2：页首锚点并入同一失效单元（移走锚点问题，两处锚点事实同时失效）。

// 页首锚点（seq 651 服务端契约：重启优先回到上次浏览作品附近）：取当前页首张卡的作品 ID 并回写 ui_pref。
// 页粒度＝「附近」语义（GM-052：不新增强制定位的过强约束）；空页不写锚点（空页＝[]，
// 是真实结果，不是「数组缺失」）。
function anchorWorkOf(items) {
  const first = items.find((c) => c.workId != null);
  return first ? first.workId : null;
}

export async function persistAnchor(items) {
  const workId = anchorWorkOf(items);
  if (workId == null) return;
  try {
    await fetch('/api/ui-prefs/waterfall_anchor', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: String(workId) }),
    });
  } catch {
    /* 锚点回写失败不打断浏览（会话内仍连续；下次浏览从上次成功锚点恢复） */
  }
}

export function visibleAnchorWorkId(rootEl) {
  let nearest = null;
  for (const el of rootEl?.querySelectorAll('[data-work-id]') ?? []) {
    const { top, bottom } = el.getBoundingClientRect();
    if (bottom <= 0) continue;
    if (top <= 0) return Number(el.dataset.workId);
    if (!nearest || top < nearest.top) nearest = { top, el };
  }
  return nearest && Number(nearest.el.dataset.workId);
}
