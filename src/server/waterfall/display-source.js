// B06 M1 整改 J-2（R4-2 共灭划界）：展示来源选择（哪一条 work_source 是展示来源）。
// 问题＝按 009 image 维优先序与行有效性选出展示来源及其来源行事实；排序只消费本模块输出，
// 不在别处复写优先级／有效性判定。消费方＝order（排序键入料）、repository（展示来源日期）、
// download/card-resolver 与 preview/hd（取件版本选择）。移走该问题，四处来源事实同时失效。

// 行可用＝该 work 下该 source 的 work_source 行未永久失效，且该行不是 486 争议 P 关联。
// 展示选行、下载取件、预览取图、封面取图四处共用本谓词（同一事实只判一次）。
export function isUsableSource(row) {
  return row.status !== 'unavailable_confirmed' && row.disputed !== true;
}

// 展示来源（GM-019 / B05-R6）：消费 B02 priority.pick（image 维）。
export function displaySourceOf(sources, pick) {
  return pick('image', (source) => sources.some((row) => row.source === source && isUsableSource(row)));
}

export function imagePicker(order) {
  return (_, valid) => order.find(valid) ?? null;
}

// 已选平台下的可用来源行（单一选择，R02）：同一作品可经回链归同拥有同平台多行，失效旧行
// 不得再被取用；日期、平台 ID 与前端取行必须消费同一行。
function selectedRowOf(sources, displaySource) {
  if (displaySource == null) return null;
  return sources.find((row) => row.source === displaySource && isUsableSource(row)) ?? null;
}

// 该行在来源数组中的下标（GM-217）：随卡片出料给前端，前端只按下标取行，
// 不再按平台重选——选行判定面全仓只此一处。
export function displayRowIndex(sources, displaySource) {
  const row = selectedRowOf(sources, displaySource);
  return row == null ? null : sources.indexOf(row);
}

// 上传日期（GM-018 seq 642）：只取展示来源那一条可用 work_source 的 posted_at（原站实际上传
// 日期，016 新事实，与 created_at 是两个不同事实）；缺失返回 null，绝不回退 created_at／本地时间。
export function postedAtOf(sources, displaySource) {
  return selectedRowOf(sources, displaySource)?.postedAt ?? null;
}

export function displayDate(sources, displaySource, order) {
  const primary = postedAtOf(sources, displaySource);
  if (primary != null) return primary;
  for (const source of order) {
    const date = postedAtOf(sources, source);
    if (date != null) return date;
  }
  return null;
}

// 并列打破键（GM-199 seq 666）：展示来源那条 work_source 的平台作品 ID（source_pid）。
// 不是本地自增 work.id——补扫/跨账号合并/乱序入库下两者会分叉。
export function sourcePidOf(sources, displaySource) {
  return selectedRowOf(sources, displaySource)?.sourcePid ?? null;
}
