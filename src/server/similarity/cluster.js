// B05 M5 簇构建与放置（GM-015/031/032/033/034/070/136/319）。纯函数，不触 DB。
// 簇身份＝页（同一 workId 不同页不同簇）；只有 match 事实把页并成簇，未匹配单页不是簇；
// 锚点＝簇内首个成员（按配对落账序，只作簇身份）；
// 定位时间＝仅合格新图的最大 postedAt（旧图不把簇拖走）；放置＝全部簇作连续块，有定位时间的
// 块落到该时间在非簇序列中的位置，无定位时间的块整体放回锚点原位；顺序变化只判可见序列差异。

export function clusterKey({ workId, pageKey }) {
  return `${workId}|${pageKey ?? ''}`;
}

export function buildClusters({ artistId, pages, pairFacts }) {
  const keyOf = (page) => clusterKey(page);
  const pageByKey = new Map(pages.map((page) => [keyOf(page), page]));
  const groups = new Map();
  const parent = new Map();
  // 只有进入 match 事实的页才成为簇成员：未匹配单页保持普通卡片，不生成单页簇。
  function ensure(page) {
    const key = keyOf(page);
    if (parent.has(key)) return;
    parent.set(key, key);
    groups.set(key, { artistId, anchor: { workId: page.workId, pageKey: page.pageKey }, members: [page] });
  }
  function find(key) {
    const root = parent.get(key);
    if (root === key) return root;
    const resolved = find(root);
    parent.set(key, resolved);
    return resolved;
  }
  function union(a, b) {
    const ra = find(keyOf(a));
    const rb = find(keyOf(b));
    if (ra === rb) return;
    parent.set(rb, ra);
    const ga = groups.get(ra);
    const gb = groups.get(rb);
    groups.set(ra, { artistId, anchor: ga.anchor, members: [...ga.members, ...gb.members] });
    groups.delete(rb);
  }
  for (const fact of pairFacts) {
    if (fact.pairResult !== 'match' || fact.pairState !== 'completed') continue;
    const left = pageByKey.get(keyOf({ workId: fact.workId, pageKey: fact.pageKey }));
    const right = pageByKey.get(keyOf({ workId: fact.peerWorkId, pageKey: fact.peerPageKey }));
    if (!left || !right) continue;
    ensure(left);
    ensure(right);
    union(left, right);
  }
  const roots = clustersOf(groups, parent, keyOf);
  return roots
    .filter((cluster) => cluster.members.length > 1)
    .map((cluster) => ({ artistId, ...cluster }));
}

function clustersOf(groups, parent, keyOf) {
  const roots = new Set();
  for (const key of parent.keys()) roots.add(findOf(parent, key));
  return [...roots].map((root) => groups.get(root));
}

function findOf(parent, key) {
  const root = parent.get(key);
  if (root === key) return root;
  const resolved = findOf(parent, root);
  parent.set(key, resolved);
  return resolved;
}

export function clusterTime(cluster, { postedAtOfPage }) {
  const times = cluster.members
    .filter((member) => cluster.includesOriginal || member.qualifiedNew === 1)
    .map((member) => postedAtOfPage(member))
    .filter((postedAt) => postedAt != null);
  return times.length ? Math.max(...times) : null;
}

export function orderWithClusters(entries, clusters, { postedAtOfPage }) {
  const keyOf = clusterKey;
  const entryByKey = new Map(entries.map((entry) => [keyOf(entry.card), entry]));
  const indexByKey = new Map(entries.map((entry, index) => [keyOf(entry.card), index]));
  const clustered = new Set();
  const blocks = clusters
    .map((cluster) => {
      const members = cluster.members.filter((member) => entryByKey.has(keyOf(member)));
      for (const member of members) clustered.add(keyOf(member));
      // 稳定顺位＝成员在原全序中的最早位置；同时间簇按它保序，不依赖簇枚举顺序。
      const rank = Math.min(...members.map((member) => indexByKey.get(keyOf(member))));
      return { members, time: clusterTime(cluster, { postedAtOfPage }), rank };
    })
    .filter((block) => block.members.length > 0);
  const timeBlocks = blocks.filter((block) => block.time != null);
  const anchorBlocks = new Map(
    blocks.filter((block) => block.time == null).map((block) => [keyOf(block.members[0]), block]),
  );
  // 有定位时间的块落到该时间在非簇序列中的落点（先于第一条更新或无日期排尾的非簇条目）。
  const singles = entries.filter((entry) => !clustered.has(keyOf(entry.card)));
  const insertAt = new Map();
  for (const block of timeBlocks) {
    const index = singles.findIndex((entry) => entry.key.postedAt == null || entry.key.postedAt > block.time);
    const position = index === -1 ? singles.length : index;
    if (!insertAt.has(position)) insertAt.set(position, []);
    insertAt.get(position).push(block);
  }
  for (const gap of insertAt.values()) {
    gap.sort((a, b) => (a.time - b.time) || (a.rank - b.rank));
  }
  // 无定位时间的块整体放回锚点成员在原序列中的位置；簇内成员保持连续，块内仍按原全序。
  const output = [];
  let singleCount = 0;
  for (const entry of entries) {
    const key = keyOf(entry.card);
    if (!clustered.has(key)) {
      for (const block of insertAt.get(singleCount) ?? []) {
        for (const member of block.members) output.push(entryByKey.get(keyOf(member)));
      }
      output.push(entry);
      singleCount += 1;
    } else if (anchorBlocks.has(key)) {
      for (const member of anchorBlocks.get(key).members) output.push(entryByKey.get(keyOf(member)));
    }
  }
  for (const block of insertAt.get(singleCount) ?? []) {
    for (const member of block.members) output.push(entryByKey.get(keyOf(member)));
  }
  return output;
}

export function orderChanged(beforeKeys, afterKeys) {
  if (beforeKeys.length !== afterKeys.length) return true;
  for (let index = 0; index < beforeKeys.length; index += 1) {
    if (beforeKeys[index] !== afterKeys[index]) return true;
  }
  return false;
}

// 逐组事件唯一判据（GM-301）：物化前后同一读面的簇投影是否变化。
// 持久层簇 id 每次整体替换都会重发，跨物化身份只能取成员页集合；成员集合只允许单调
// （并簇/扩容），故「after 中出现 before 没有的签名」即本次投影变化，返回当前集合里
// 第一个这样的簇（纯重入无变化返回 null）。纯移除不在契约内，不另造不可解析的 clusterId。
export function changedClusterOf(before, after) {
  const signatureOf = (cluster) => cluster.members.map(clusterKey).sort().join('\n');
  const beforeSignatures = new Set(before.map(signatureOf));
  return after.find((cluster) => !beforeSignatures.has(signatureOf(cluster))) ?? null;
}
