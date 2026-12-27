// B05 M2 布局纯函数（方案 §6.1/§8.1；WW/LAYOUT:columnCount/cardSpan + WW/WM:placeColumns/visibleFlags）。
// 一致性依据＝冻结原件：L64 `.mm-masonry` CSS Grid 比例跨度（`--img-proportional-height:
// calc(var(--h)*var(--_col-width)/var(--w))`，`--_col-width` 即实际列宽）与
// `repeat(auto-fill,minmax(...))`；L2376—2395 columnCount 断点（非 fit 表）；间距唯一权威＝
// tokens.waterfall.cardGapPx=8（[选择] P12：L64 `--gap:24` 不采纳，seq 1065 明文约 8px）。
// w/h 缺失不伪造比例（GM-115），落 L64 同款缺省内容高（tokens.waterfall.placeholderSpanPx，
// 由调用方传值——视觉常量唯一出处 tokens.json，本文件持纯函数、不持常量，且可脱离 UI 直接
// node --test）。

// 列数（seq 697 单一列数设置）：ui_pref waterfall_columns（正整数）优先；未设走
// L2376—2395 非 fit 断点表（键＝宽度阈值，取首个 ≥ 视口宽的键值；无键命中取 default 4）。
// [选择]：原件两表取非 fit 表为默认，fit 表属原件另一模式。
export function columnCount(pref, viewportWidth) {
  const n = Number(pref);
  if (Number.isInteger(n) && n >= 1) return n;
  if (viewportWidth < 300) return 1;
  if (viewportWidth < 1050) return 2;
  if (viewportWidth < 1500) return 3;
  return 4; // L2383 default: 4
}

// 容器内单列宽：宽度取**实测网格宽**（1fr 分配后扣除页面内边距的真实可用宽），列间 n-1 条 gap。
export function columnWidth(gridWidth, columns, gapPx) {
  return (gridWidth - (columns - 1) * gapPx) / columns;
}

// 比例跨度（seq 656，L64 同式）：内容高＝ceil(h × 列宽 / w)，列宽＝**实测卡宽**（网格 1fr
// 分配后的真实列宽，已扣除页面内边距；不用窗口宽——那会把外壳留白算进比例）；
// 跨度＝内容高＋一条卡间距——显示高度在跨度内扣除 gapPx，故
// 实际卡高＝跨度－间距＝ceil(h×列宽/w)，与 h/w 的误差只有 ceil 的 <1px。
// w/h 缺失或非正 → L64 同款缺省跨度（调用方传 tokens.waterfall.placeholderSpanPx 作内容高；
// 不伪造比例、不裁方图——GM-115；占位本体归 B06 740—750）。
export function cardSpan(resolution, colWidthPx, gapPx, placeholderSpanPx) {
  const ratio = aspectRatio(resolution);
  const content = ratio ? Math.max(1, Math.ceil(colWidthPx / ratio)) : placeholderSpanPx;
  return content + gapPx;
}

function aspectRatio(resolution) {
  const match = /^(\d+)x(\d+)$/.exec(String(resolution ?? ''));
  if (!match || Number(match[1]) === 0 || Number(match[2]) === 0) return null;
  return Number(match[1]) / Number(match[2]);
}

// L66 justified：按基准宽度与作品比例换行，填满已折行的行，保留末行基准尺寸。
export function placeJustified(resolutions, containerWidth, baseWidth, gap, placeholderHeight) {
  const boxes = [];
  let row = [];
  let rowWidth = 0;
  let top = 0;

  function appendRow(last) {
    const available = containerWidth - gap * (row.length - 1);
    const height = baseWidth * (last ? Math.min(1, available / rowWidth) : available / rowWidth);
    let left = 0;
    for (const ratio of row) {
      const width = ratio * height;
      boxes.push({ left, width, height, top, bottom: top + height });
      left += width + gap;
    }
    top += height + gap;
    row = [];
    rowWidth = 0;
  }

  for (const resolution of resolutions) {
    const ratio = aspectRatio(resolution) ?? Math.min(baseWidth, containerWidth) / placeholderHeight;
    const width = ratio * baseWidth;
    if (row.length && rowWidth + row.length * gap + width > containerWidth) appendRow(false);
    row.push(ratio);
    rowWidth += width;
  }
  if (row.length) appendRow(true);
  return boxes;
}

// 列内放置（seq 646/664；L1197—1232 getColumnIndex 同口径＝每次放进当前最矮的列）：
// 返回每张卡「所在列＋列内实际累计偏移」——top/bottom 是该卡列内上/下沿（px）。
// 跨度已含卡片间距（显示卡高不含末尾 gapPx），故列顶按 span 累加。
export function placeColumns(spans, columns, starts) {
  const tops = starts ? starts.slice() : new Array(columns).fill(0);
  return spans.map((span) => {
    let column = 0;
    for (let i = 1; i < columns; i += 1) {
      if (tops[i] < tops[column]) column = i; // 并列取靠前列（indexOf(Math.min) 同语义）
    }
    const top = tops[column];
    const bottom = top + span;
    tops[column] = bottom;
    return { column, top, bottom };
  });
}

// 可见判定（seq 664，GM-197：只渲染当前可见附近的卡片）：以各卡实际 top/bottom 与滚动窗口
// 求交，前后各外扩 bufferScreens 屏（L1247—1250 preloadScreenCount 同语义）。
// 不用「平均高度×序号」估算——长图跨越整屏时仍必须渲染（可见即有卡）。
function overlaps(space, min, max) {
  return space.bottom > min && space.top < max;
}

export function visibleFlags(spaces, { viewTop, viewHeight, bufferScreens = 1 } = {}) {
  const buffer = viewHeight * bufferScreens;
  const min = viewTop - buffer;
  const max = viewTop + viewHeight + buffer;
  return spaces.map(space => overlaps(space, min, max));
}

// B06 M3（746/750）：封面排程三组划分——visible（与当前视口相交）> imminent（前后一屏缓冲）> rest（其余）。
export function viewportGroups(items, spaces, { viewTop, viewHeight, renderedFlags, indices = items.keys() }) {
  const visible = [];
  const imminent = [];
  const scheduled = new Set();
  const ref = card => ({ workId: card.workId, pageKey: card.pageKey ?? null });
  for (const i of indices) {
    const card = items[i];
    if (card.localOriginal) continue;
    const box = spaces[i];
    if (overlaps(box, viewTop, viewTop + viewHeight)) {
      visible.push(ref(card));
    } else if (renderedFlags?.[i] || overlaps(box, viewTop - viewHeight, viewTop + 2 * viewHeight)) {
      imminent.push(ref(card));
    } else continue;
    scheduled.add(i);
  }
  return {
    visible, imminent,
    // 只有调度器首次展开 viewId 时才需要余下全部卡片。
    get rest() {
      return items.filter((card, index) => !card.localOriginal && !scheduled.has(index)).map(ref);
    },
  };
}
