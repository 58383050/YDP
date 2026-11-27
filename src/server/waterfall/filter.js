// B05 M1 筛选谓词（方案 §8.3；seq 4/641/645 的唯一权威实现点，§3.2-2）。
import { seenStateOf } from '../dpy/marker.js';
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

// B05 M5 筛选扩展（seq 755/756，GM-092/093）：下载谓词选择与 DPY 历史边界、合格补回突破。
// 黑名单与两下载谓词保留在上文，本段只新增 M5 的四个纯函数，不合并既有实现。

// seq 756：严格→排除已下载、宽松→只看未下载；非两者→null（不过滤）。
export function downloadFilterOf(strict) {
  if (strict === 'strict') return excludeDownloaded;
  if (strict === 'lenient') return onlyUndownloaded;
  return null;
}

// seq 756：合格补回/漏抓作品可突破两下载谓词（recovery 由 WF/REPO:recoveryOf 注入）。
export function boundaryBreak({ recovery }) {
  return recovery === true;
}

// seq 756：按 strict 选谓词；谓词为 false 但合格补回→保留。
export function applyDownloadFilter(cards, { strict, recoveryOf }) {
  const predicate = downloadFilterOf(strict);
  if (predicate == null) return cards.slice();
  return cards.filter((card) => predicate(card) || boundaryBreak({ recovery: recoveryOf(card.workId) }));
}

// seq 755：DPY 历史边界是只读视图筛选事实。无 marker→保留；
// seenStateOf 为 'seen' 且非合格补回→隐藏。日期两侧取同一平台来源，不跨平台混比。
export function applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf }) {
  return cards.filter((card) => {
    const marker = markerOf(card.artistId, card.displaySource);
    if (!marker) return true;
    if (card.workId === marker.boundaryWorkId) return true; // 边界作品本身保留
    const boundaryPostedAt = postedAtOfSource({ workId: marker.boundaryWorkId, source: card.displaySource });
    const cardPostedAt = postedAtOfSource({ workId: card.workId, source: card.displaySource });
    const seen = seenStateOf({ postedAt: cardPostedAt, boundaryPostedAt });
    return seen !== 'seen' || boundaryBreak({ recovery: recoveryOf(card.workId) });
  });
}
