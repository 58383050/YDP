// 将现有 waterfall-changed 流中的相似轮次事件分发给应用级订阅者。
const ROUND_EVENTS = Object.freeze(['similarity-started', 'similarity-group', 'similarity-complete']);

export function createSimilarityEventChannel() {
  const subscribers = new Set();
  return {
    subscribe(listener) {
      subscribers.add(listener);
      return () => subscribers.delete(listener);
    },
    publish(event) {
      if (event.kind === 'reconnect' || ROUND_EVENTS.includes(event.kind)) {
        return Promise.all([...subscribers].map((listener) => listener(event)));
      }
    },
  };
}
