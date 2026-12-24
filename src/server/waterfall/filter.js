// B05 M1 筛选谓词（方案 §8.3；seq 4/641/645 的唯一权威实现点，§3.2-2）。
import { seenStateOf } from '../dpy/marker.js';
import { STRICT_MODE } from '../../shared/display-prefs.js';
import { clusterKey } from '../similarity/cluster.js';
import { buildDedupComponents, usablePlatformsOf } from '../similarity/dedup-sets.js';
// 口径回规则原件：黑名单只隐藏命中（G-CAND-04 / GM-082 不默认屏蔽、不加成人过滤）；
// 「排除已下载」与「只看未下载」是两个独立谓词（GM-017），语义分别断言、与 DPY 历史
// 边界的映射不在此预置（§18-1，不猜测枚举）；已删除用可辨识状态（GM-026），不是丢历史——
// 该状态的展示投影只在前端视图模型（web/waterfall/waterfall-model.js#statusBadge，随卡片
// present 事实出料），本文件不另持一份判定与文案（第 3/5 项）。
// 下载状态只读 local_file（§4 不建 per-work downloaded 列）：owned＝已取得（下载完成事实）、
// present＝文件当前在盘（0＝本地已删除）。

// 黑名单命中（冻结原件 L8038—8054 handleBlacklist 同口径：名单词小写后与标签全等比对）。
// applyBlacklist 只隐藏命中卡：输入数组不被修改（不删数据、不停抓取、不改准入），返回未命中序列。
export function applyBlacklist(cards, blacklist) {
  const words = blacklist.map((w) => String(w).toLowerCase());
  if (words.length === 0) return cards.slice();
  return cards.filter((card) => !card.tags.some((tag) => words.includes(String(tag).toLowerCase())));
}

// seq 641 谓词一「排除已下载」：已取得且文件仍在盘的卡被隐藏；已删除的仍以「图片已删除」
// 状态显示（GM-026），不因下载完成而丢历史。保留条件＝非「owned 且 present」。
export function excludeDownloaded(card) {
  return !(card.owned === 1 && card.present !== 0);
}

// seq 641 谓词二「只看未下载」：只保留从未取得的卡。与谓词一不等价：对「已取得但文件已删」
// 的卡结论相反（本谓词隐藏、谓词一显示）——两谓词各自语义独立断言（§7 641）。
export function onlyUndownloaded(card) {
  return card.owned !== 1;
}

// R-18：严格排除在盘原图，宽松排除所有已取得的原图。
export function downloadFilterOf(strict) {
  if (strict === STRICT_MODE.strict) return excludeDownloaded;
  if (strict === STRICT_MODE.lenient) return onlyUndownloaded;
  return null;
}

export function applyDownloadFilter(cards, { strict, groups = [], dedupLinks = [] }) {
  const predicate = downloadFilterOf(strict);
  if (!groups.length && (!predicate || !dedupLinks.length)) {
    return predicate ? cards.filter(predicate) : cards.slice();
  }
  const byPage = new Map(cards.map(card => [clusterKey(card), card]));
  const dedupSatisfied = new Set();
  if (predicate && dedupLinks.length > 0) {
    const { groups: imageSets } = buildDedupComponents({
      keys: [...byPage.keys()],
      platformsOf: (key) => usablePlatformsOf(byPage.get(key).sources),
      links: dedupLinks,
    });
    for (const set of imageSets()) {
      if (set.size < 2) continue;
      const members = [...set].map(key => byPage.get(key));
      if (members.some(card => !predicate(card))) {
        for (const card of members) dedupSatisfied.add(card);
      }
    }
  }
  const restored = new Set();
  for (const { members } of groups) {
    const peers = members.map(member => byPage.get(clusterKey(member))).filter(Boolean);
    if (peers.length < 2 || !peers.some(card => card.imageEvidence?.saved && card.owned === 1)) continue;
    for (const card of peers) if (card.present === 1 && card.owned === 1) restored.add(card);
  }
  return cards.filter(card => !predicate || (!dedupSatisfied.has(card) && predicate(card)) || restored.has(card)).map(card =>
    restored.has(card) ? { ...card, localOriginal: true } : card);
}

// R-18：作品实际关联的每个平台都可提供已看依据，同一次比较使用该平台的日期。
export function applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf }) {
  return cards.filter((card) => {
    if (card.localOriginal === true) return true;
    const seen = card.sources.some(({ source }) => {
      const marker = markerOf(card.artistId, source);
      if (!marker || card.workId === marker.boundaryWorkId) return false;
      // 标记点落盘后才入流的新站点老图不受既有标记点隐藏；重设标记点后（updatedAt >= firstReleasedAt）自然归入边界。
      if (
        card.initialSite === 1
        && card.firstReleasedAt != null
        && marker.updatedAt != null
        && card.firstReleasedAt > marker.updatedAt
      ) return false;
      const boundaryPostedAt = postedAtOfSource({ workId: marker.boundaryWorkId, source });
      const postedAt = postedAtOfSource({ workId: card.workId, source });
      return seenStateOf({ postedAt, boundaryPostedAt }) === 'seen';
    });
    // seq 756：通过下载筛选的合格补回作品可越过历史边界。
    return !seen || recoveryOf(card.workId) === true;
  });
}
