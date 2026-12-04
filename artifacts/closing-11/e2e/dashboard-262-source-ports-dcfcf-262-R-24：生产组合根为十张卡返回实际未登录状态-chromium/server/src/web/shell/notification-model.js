// F13 通知会话模型（seq 1055—1058）：卡片位次、分组、未读、已解决与复发。纯函数、无 IO。
// 移走本问题：未读数、卡片位次、分组开合、已解决标记与清理一起失效。
// 模型＝{ units }；unit 是一张展示卡（同一通知码的对象折叠为一组，N10），
// 未读按 unit 记（N12/N15/N18），已解决按对象记（N10 具体对象状态独立）。

const NORMAL_PLACE = Number.MAX_SAFE_INTEGER;
// 重要区位次由服务端随卡给出（G29 唯一来源在 zone-registry）；普通区保持会话内既有顺序。
const placeOf = (unit) => unit.rank ?? NORMAL_PLACE;

const present = (card) => ({ ...card, solved: card.solved ?? false });

// 返回对象的新状态与「是否构成需要重新未读的变化」。次数、时间等进度类刷新不算（N07/N13）。
function mergeEntry(entry, card) {
  if (!card) {
    if (entry.solved) return { entry, changed: false };
    return { entry: { ...entry, solved: true }, changed: true };
  }
  // B04 的自动回队、开跑与让位是重试进度；再次进失败态才重新提醒。
  const changed =
    entry.solved !== (card.solved ?? false) || // N19：未清理的已解决对象复发
    (card.state !== entry.state && (card.code !== 'B04' || card.state === 'failed_retryable')) ||
    (card.aggregate && card.count > entry.count);
  return { entry: present(card), changed };
}

function mergeUnit(unit, cards, visible, ownsEntry) {
  const incoming = new Map(cards.map((card) => [card.key, card]));
  const merged = unit.entries.map((entry) => ownsEntry(entry)
    ? mergeEntry(entry, incoming.get(entry.key))
    : { entry, changed: false });
  const known = new Set(unit.entries.map((entry) => entry.key));
  const added = cards.filter((card) => !known.has(card.key)).map(present);
  const changed = added.length > 0 || merged.some((item) => item.changed);
  return {
    ...unit,
    entries: [...added, ...merged.map((item) => item.entry)],
    // N17：可见区域内的更新直接已读。
    unread: !visible.has(unit.key) && (unit.unread || changed),
  };
}

// 每个事实源只更新其负责的条目，缺失条目的已解决判定也限于该来源。
export function applyCards(prevModel, nextCards, { visibleKeys, ownsEntry = () => true }) {
  const visible = new Set(visibleKeys);
  const byCode = new Map();
  for (const card of nextCards) {
    if (!byCode.has(card.code)) byCode.set(card.code, []);
    byCode.get(card.code).push(card);
  }
  const kept = prevModel.units.map((unit) => mergeUnit(unit, byCode.get(unit.key) ?? [], visible, ownsEntry));
  const known = new Set(prevModel.units.map((unit) => unit.key));
  // N09：新卡置顶，旧卡原位。
  const fresh = [...byCode]
    .filter(([code]) => !known.has(code))
    .map(([code, cards]) => ({
      key: code,
      zone: cards[0].zone,
      rank: cards[0].rank,
      label: cards[0].label,
      entries: cards.map(present),
      unread: true,
      open: false,
    }));
  return { units: [...fresh, ...kept].sort((a, b) => placeOf(a) - placeOf(b)) };
}

// N06/N18：卡片标题真正可见即整张（整组）已读。没有可变的内容时返回原模型。
export function markVisibleRead(model, visibleKeys) {
  const visible = new Set(visibleKeys);
  if (!model.units.some((unit) => unit.unread && visible.has(unit.key))) return model;
  return { units: model.units.map((unit) => (visible.has(unit.key) ? { ...unit, unread: false } : unit)) };
}

// N07/N08：只有已解决对象可清理（逐个按键，或 'all'）；只动会话显示，不动业务数据。
export function clearSolved(model, keysOrAll) {
  const wanted = keysOrAll === 'all' ? null : new Set(keysOrAll);
  const keep = (entry) => !entry.solved || (wanted !== null && !wanted.has(entry.key));
  return {
    units: model.units
      .map((unit) => ({ ...unit, entries: unit.entries.filter(keep) }))
      .filter((unit) => unit.entries.length > 0),
  };
}

export function toggleGroup(model, key) {
  return { units: model.units.map((unit) => (unit.key === key ? { ...unit, open: !unit.open } : unit)) };
}

export function unreadCardCount(model) {
  return model.units.filter((unit) => unit.unread).length;
}
