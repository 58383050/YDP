// B06 M3（743/748/750）：普通封面就绪与按画师清理的进程内事件订阅。
// @state-holder coverListeners write=onCoverChanged read=publishCoverEvent
const coverListeners = new Set();

export function publishCoverEvent(detail) {
  for (const cb of coverListeners) cb(detail);
}

export function onCoverChanged(cb) {
  coverListeners.add(cb);
  return () => coverListeners.delete(cb);
}
