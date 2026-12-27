// review-changed 的会话内订阅（§6.4 / R2C-04）：自增计数并通知订阅者（工作台重取、左侧异常重读）。
// 与 shell 的其它 UI 状态分开：移走本问题，工作台与侧栏的 review 重取一起失效；不携带业务载荷
//（变更数据一律由消费方经既有只读取面重取）。
// @state-holder review-revision — 自增计数与订阅者集合；唯一读写方＝本模块导出函数。
let revision = 0;
const listeners = new Set();

// web/main.js 唯一调用方（SSE review-changed 订阅）。
// source＝生产事件来源（'manual' 人工结论 / 'background' 受理与后台写入），供左侧区分清零出口。
export function bumpReviewRevision(source) {
  revision += 1;
  for (const cb of listeners) cb(revision, source);
}

// 工作台唯一订阅入口（R2C-04 单消费方）；返回退订函数。
export function onReviewChanged(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
