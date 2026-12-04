// 卡片实时旋转角度的唯一事实与唯一写接口（REQ-D019-1/REQ-D019-4；seq 701）。
// 问题＝「一张卡当前显示角度是多少」；只改显示、不写盘。预览导航（序列/步进/键意图/缩放）
// 归 preview-model，二者互不依赖：移走预览导航，本模块与卡片角度照常工作。

import Vue from 'vue';
import { cardInstanceKey } from './card-identity.js';

// 旋转实时角度（REQ-D019-1/REQ-D019-4 单一事实 WW/PVM:rotationState，§3.2-2）：
// 只改显示、不写盘（D019-4：`.rot` 在下载时由 B06 执行链读取本状态写入）。
// 键＝卡片实例身份（seq 646 一页一卡：workId＋pageKey，经 cardInstanceKey 唯一构造），
// 值＝累计角度（90° 步进；显示用 transform，不取模以便动画连续）。同一作品的不同图片页
// 是两张卡、各持角度；同一张卡的封面与详情消费同一条记录。
// 会话态对象须可观察：卡片角度随读随更。Vue 2 无法跟踪「后新增键」的读取依赖，故 angles
// 以整体替换更新（每次旋转生成新对象，消费端经既有键 angles 的 setter 获得重渲通知）。
// @state-holder state.angles write=rotate90,resetAngle read=rotate90,resetAngle,rotationOf
const state = Vue.observable({ angles: {} });

export function rotationOf(card) {
  const key = cardInstanceKey(card);
  return key in state.angles ? state.angles[key] : (card?.rotAngle ?? 0);
}

// 点击旋转按钮（卡片/详情两处按钮消费同一状态，§12）：实时 +90°，返回新角度。
export function rotate90(card) {
  const key = cardInstanceKey(card);
  const next = rotationOf(card) + 90;
  state.angles = { ...state.angles, [key]: next };
  return next;
}

// 角度归零的唯一写接口（§2 角度行／§5.3）：整体替换 state.angles 触发 Vue 2 重渲，
// 返回 0。唯一调用方＝PreviewDialog 退出放大（原件 zoomOutImg 的归零行为）；此后封面／
// 预览／下载请求同读 0。关闭预览不归零（原件关闭路径不动角度），故本函数不得接入 close。
export function resetAngle(card) {
  state.angles = { ...state.angles, [cardInstanceKey(card)]: 0 };
  return 0;
}
