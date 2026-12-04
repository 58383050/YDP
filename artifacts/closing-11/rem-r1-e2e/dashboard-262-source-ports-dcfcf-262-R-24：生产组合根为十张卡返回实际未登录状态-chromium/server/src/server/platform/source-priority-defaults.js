// 固定来源的相对顺序。其他适配器保留用户选择的槽位。
const DISPLAY_ORDER = Object.freeze(['Y', 'P', 'D']);
const NAME_ORDER = Object.freeze(['Y', 'D', 'P']);

export const sourcePriorityDefaults = Object.freeze({
  image: DISPLAY_ORDER,
  name: NAME_ORDER,
  tag: DISPLAY_ORDER,
});
