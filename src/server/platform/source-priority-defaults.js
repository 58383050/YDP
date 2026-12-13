// R-14 固定子序列由新库初始化、读取及调序校验共同消费。
// 新来源可独立插位，各维保存自己的顺序。
const DISPLAY_ORDER = Object.freeze(['Y', 'P', 'D']);
const NAME_ORDER = Object.freeze(['Y', 'D', 'P']);

export const sourcePriorityDefaults = Object.freeze({
  image: DISPLAY_ORDER,
  name: NAME_ORDER,
  tag: DISPLAY_ORDER,
});
