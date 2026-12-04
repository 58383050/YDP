// 前端异常采集（seq 1104 ERP 半区；方案 §8.7）。统一入口＝window.onerror ＋
// unhandledrejection ＋ Vue.config.errorHandler 三源归一到同一缓冲；缓冲批量 POST
// /api/logs/ui。载荷只含异常摘要（message 字符串）与位置信息——不拼装原始 error 对象、
// 不序列化堆栈/参数（脱敏在服务端复用 journal 唯一实现，前端不做第二套）。
// 纯逻辑（createErrorReport）与全局安装（install）分离：集成测试以注入 send 驱动
// 采集→传输→持久化链，浏览器侧由 web/main.js 在 new Vue 之前装配。
export function createErrorReport({ send, flushSize = 5, now = () => Date.now() }) {
  const buffer = [];
  let installed = false;

  // 采集入口：kind ∈ error | unhandledrejection | vue；location 只取位置字段。
  function capture(kind, message, location) {
    buffer.push({ kind, message: String(message ?? ''), location: location ?? null, at: now() });
    if (buffer.length >= flushSize) return flush();
    return null;
  }

  // 批量上报：整批发出后清空缓冲。发送失败静默（采集不反噬页面，下一次满批重试新条目）。
  function flush() {
    if (buffer.length === 0) return null;
    const batch = buffer.splice(0, buffer.length);
    return Promise.resolve(send(batch)).catch(() => {});
  }

  // 全局安装（只装一次）。Vue 参数由装配方传入（web/main.js），不 import vue。
  // 少量异常的发出路径（1104/E2）：缓冲未满时由 pagehide 强制 flush——否则生产只调
  // install 时异常只留内存；不新增定时器。
  function install(target = window, Vue) {
    if (installed) return;
    installed = true;
    target.addEventListener('pagehide', () => {
      flush();
    });
    target.onerror = (message, source, lineno, colno) => {
      capture('error', message, { source, lineno, colno });
    };
    target.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      capture('unhandledrejection', reason?.message ?? String(reason), null);
    });
    if (Vue) {
      Vue.config.errorHandler = (err, _vm, info) => {
        capture('vue', err?.message ?? String(err), { info });
      };
    }
  }

  return { capture, flush, install, pending: () => buffer.length };
}
