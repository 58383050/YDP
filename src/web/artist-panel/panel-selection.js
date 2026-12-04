// B05 M3 侧栏多选（seq 85；方案 §5.5）：可选集合、锚点范围、批量写入的唯一实现。
// 纯函数负责「选哪些」，写入逐条走既有 POST /api/artists/{id}/selection（不新增批量端点）。
// 选择集合本身由服务端记录驱动（row.selected），本模块不持有第二份选中状态。

// entries＝PanelList 的当前筛选结果（非视口内已渲染行）；只取画师行，顺序即列表顺序。
export function selectableIds(entries) {
  return entries.filter((row) => row.type === 'artist').map((row) => row.artistId);
}

// 闭区间连选；锚点不在当前可选集合内时退化为只选目标项（不猜锚点位置）。
export function rangeIds(ids, anchorId, targetId) {
  const target = ids.indexOf(targetId);
  if (target < 0) return [];
  const anchor = ids.indexOf(anchorId);
  if (anchor < 0) return [targetId];
  const [start, end] = anchor < target ? [anchor, target] : [target, anchor];
  return ids.slice(start, end + 1);
}

// 顺序执行、单项失败不中断其余；全部成功才 ok:true，失败项 ID 与提示文案一并回传（由调用方就地展示）。
export async function writeSelection(artistIds, selected, exclusive) {
  const failed = [];
  for (const artistId of artistIds) {
    try {
      const res = await fetch(`/api/artists/${artistId}/selection`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ selected, exclusive }),
      });
      if (!res.ok) failed.push(artistId);
    } catch {
      failed.push(artistId);
    }
  }
  return { ok: failed.length === 0, failed };
}
