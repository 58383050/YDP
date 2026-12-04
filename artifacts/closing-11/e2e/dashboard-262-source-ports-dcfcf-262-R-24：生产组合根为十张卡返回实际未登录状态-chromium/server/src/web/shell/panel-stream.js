// B05 M3 面板变更 SSE 的唯一持有者（seq 109；方案 §5.4）。
// 全仓只此处 new EventSource：web/main.js 登记四个处理器（M5 起含 waterfall-changed），
// 四类事件的装配唯一处＝shell/stream-wiring.js；exit-flow 在 POST 前 close()、
// 失败分支 stream() 重开（按登记表重放监听）。close() 后浏览器不再自动重连。
// 实例与处理器登记表是模块级可变状态——本文件为方案 §2 登记在案的持有者。
let source = null;
const handlers = new Map(); // 事件名 → 处理器（close 不清：供失败重开后重放）

// 首次建唯一实例并按 handlers 登记；已有实例则返回同一实例（传入 handlers 时按事件名覆盖登记，
// 幂等）；close() 之后再调用按登记表重放监听后返回新实例。
export function stream(next = null) {
  if (next != null) {
    for (const [type, handler] of Object.entries(next)) handlers.set(type, handler);
  }
  if (source !== null) return source;
  source = new EventSource('/api/artist-panel/stream');
  for (const [type, handler] of handlers) source.addEventListener(type, handler);
  return source;
}

// 关闭并置空实例；重复调用安全；不清登记表（exit-flow 失败重开时重放监听）。
export function close() {
  if (source === null) return;
  source.close();
  source = null;
}
