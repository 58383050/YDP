// 固定来源的相对顺序（G-CAND-82 seq 76 / GM-019 / GM-310 / RUN-06）：
// 图片展示 P>Y>D；画师名称与标签 Y>D>P。其他适配器保留用户选择的槽位。
const IMAGE_ORDER = Object.freeze(['P', 'Y', 'D']);
const NAME_ORDER = Object.freeze(['Y', 'D', 'P']);
const TAG_ORDER = Object.freeze(['Y', 'D', 'P']);

export const sourcePriorityDefaults = Object.freeze({
  image: IMAGE_ORDER,
  name: NAME_ORDER,
  tag: TAG_ORDER,
});
