// 通知卡内对象的展示文字（seq 1045/1047/1048/1051）：对象是谁、现在什么情况。纯函数。
// 卡片标题文案不在此（唯一源＝服务端 zone-registry）。移走本问题：卡内对象与数量说明一起失效。

const split = (objectKey, mark) => objectKey.split(mark);

// 对象键的格式由服务端 cards.js 给出；汇总卡（A03/A06）与此外的码没有单独对象说明。
const artistLabel = (id, name) => name ?? `画师 #${id}`;
const SUBJECTS = {
  A01: (id, _entry, artists) => artistLabel(id, artists?.find((row) => row.artistId === Number(id))?.name),
  A02: (objectKey) => `${objectKey} 平台`,
  A04: (objectKey, entry) => {
    const name = entry.target.preview?.artistName;
    return name ? `${name} · 候选 #${objectKey}` : `候选 #${objectKey}`;
  },
  A15: (objectKey, entry) => {
    const [artistId, platform] = split(objectKey, '|');
    return `${artistLabel(artistId, entry.artistName)} · ${platform}`;
  },
  B04: (objectKey, entry) => {
    const [artistId, ...type] = split(objectKey, ':');
    return `${artistLabel(artistId, entry.artistName)} · ${type.join(':')}`;
  },
  C04: (objectKey) => {
    const [workId, page] = split(objectKey, '#');
    return `作品 #${workId} · 页 ${page}`;
  },
};

const STATES = {
  queued: '排队中',
  running: '执行中',
  yielding: '让位等待中',
  failed_retryable: '失败待重试',
  failed: '失败',
  partial: '部分失败',
  waiting: '等待网络恢复',
};

export function subjectOf(entry, artists) {
  if (entry.target?.kind === 'review') return `审核记录 #${entry.target.id}`;
  if (entry.target?.kind === 'account-fault') return entry.target.issue;
  const describe = SUBJECTS[entry.code];
  return describe ? describe(entry.key.slice(entry.code.length + 1), entry, artists) : '';
}

export function detailOf(entry) {
  if (entry.code === 'A01') {
    if (entry.solved) return entry.reordered ? '相似度检索完成，瀑布流顺序已重排' : '相似度检索完成';
    return entry.groups > 0 ? `相似度检索中 · 已发布 ${entry.groups} 组` : '相似度检索中';
  }
  if (entry.solved) return '已解决';
  // seq 191/195：新增提示卡只给「本次新进入的不同画师数」，不等于筛选内总人数或未读数。
  if (entry.code === 'G199') return `${entry.count} 位`;
  const parts = [];
  if (entry.aggregate) parts.push(`待处理 ${entry.count} 项`);
  else if (entry.count > 1) parts.push(`${entry.count} 次`);
  if (entry.state) parts.push(STATES[entry.state]);
  if (entry.lastAt) parts.push(new Date(entry.lastAt).toLocaleString('zh-CN'));
  return parts.join(' · ');
}
