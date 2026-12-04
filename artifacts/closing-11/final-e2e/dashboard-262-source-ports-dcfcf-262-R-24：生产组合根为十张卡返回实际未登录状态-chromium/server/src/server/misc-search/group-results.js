// B09 seq 524（G-CAND-545）：搜图结果按已核实画师分组。纯函数，只重排视图。
// 只有 verified 且带核实画师的图进画师组；冲突、证据不足、服务失败各占独立区，
// 三者互斥且不冒充画师归属。组内数量＝images.length，不另存计数字段。

// 分组键＝「来源 + 画师稳定 ID」：不同来源的 ID 各自编号，数值相同不代表同一人（525 禁止跨来源合并）。
// 同一来源同一 ID 才是同一画师；组内仍逐图保留各自证据。
function groupKeyOf(record) {
  return `${record.verifiedSourceId ?? ''}|${record.verifiedArtist.id}`;
}

function groupOf(records) {
  const byArtist = new Map();
  for (const record of records) {
    if (record.status !== 'verified') continue;
    const { id, name } = record.verifiedArtist;
    const key = groupKeyOf(record);
    // 组键随组一起交出：来源限定标识是「渲染 key / 展开状态」的唯一依据，
    // 不要求消费方再从 artist.id 拼一次（否则裸 ID 相同即塌缩）。
    if (!byArtist.has(key)) byArtist.set(key, { key, artist: { id, name }, images: [] });
    byArtist.get(key).images.push(record);
  }
  return [...byArtist.values()];
}

export function groupByArtist(records) {
  const pick = (status) => records.filter((record) => record.status === status);
  return {
    groups: groupOf(records),
    pending: pick('pending'),
    unknown: pick('no_match'),
    conflict: pick('conflict'),
    failed: pick('failed'),
  };
}
