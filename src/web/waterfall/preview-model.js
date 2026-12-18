// B05 预览导航模型（方案 §5.3；WW/PVM 纯函数）。
// 问题＝「预览打开后按什么顺序导航、按键做什么、缩放取什么样式」；全部为输入→输出的纯函数。
// 卡片实时角度是另一个问题、另一个模块（rotation-model），本文件不持角度状态。

import { cardInstanceKey } from './card-identity.js';

// 导航序列快照（seq 707）：打开预览时浅拷贝当前 items——不改写卡片、不重排、不追加；
// 预览期间 items 变化不影响当次顺序，关闭后下次打开重新取当次顺序。
export function buildSequence(items) {
  return items.slice();
}

// 序列内定位（按卡片实例身份）。调用方保证 card 来自同一 items（网格点击/open 事件），
// 故不设缺项回退（O-S4：回退会把「不在快照内」静默换成首张，属给不存在的情形造分支）。
export function indexOfCard(seq, card) {
  const key = cardInstanceKey(card);
  return seq.findIndex((item) => cardInstanceKey(item) === key);
}

// 步进（seq 692：严格按当前顺序；首/尾停住，不循环、不自动加载下一页）。
export function stepOf(seq, index, dir) {
  const next = dir === 'prev' ? index - 1 : index + 1;
  return Math.max(0, Math.min(seq.length - 1, next));
}

// 键意图（seq 698）：可改键经 hotkeys.resolveKey('preview', event) 解析为 preview.* 动作；
// 固定别名 a/A→prev、d/D→next（原件 :9546—9553，不参与改键）；f/F（收藏）属负向清单，
// 不实现、不占位。工具条开合是鼠标意图（图片单击），不在此返回。
export function keyIntent(event, resolvedAction) {
  if (resolvedAction === 'preview.prev' || resolvedAction === 'preview.next' || resolvedAction === 'preview.close') {
    return resolvedAction.slice('preview.'.length);
  }
  const key = event?.key;
  if (key === 'a' || key === 'A') return 'prev';
  if (key === 'd' || key === 'D') return 'next';
  return null;
}

// 导航守卫（原件 :9529 isTriggerEvent 的唯一实现）：放大且档位≠FitToPage 时不换图；
// 键与滚轮两个通道共用这一处判定（不各写一遍）。
export function canNavigate({ zoomed, mode }) {
  return !(zoomed && mode !== 'FitToPage');
}

// 四档缩放样式（原件 scaleImgStyleMap 同值）。
const SCALE_STYLE = Object.freeze({
  FitToPage: { maxWidth: '100vw', maxHeight: '100vh' },
  FitToWidth: { width: '100vw' },
  FitToHeight: { height: '100vh' },
  Original: {},
});

export function scaleStyleOf(mode) {
  return { ...SCALE_STYLE[mode] };
}

// 下载载荷（seq 699）：档位由菜单提供，角度在点击瞬间读取（同一角度事实），
// 执行/选档/落盘归 @B06。
export function downloadRequest(card, tier, angleOf) {
  return { workId: card.workId, pageKey: card.pageKey ?? null, tier, angle: angleOf(card) };
}

// 高清预览地址（§5.1 端点）：单页卡不带 pageKey。
export function hdUrlOf(card) {
  const base = `/api/preview/hd/${card.workId}`;
  const query = new URLSearchParams();
  if (card.pageKey) query.set('pageKey', card.pageKey);
  if (card.localOriginal) query.set('local', '1');
  return query.size ? `${base}?${query}` : base;
}
