// B06 M2（R6）：下载变更事件的进程内广播订阅（与面板开合状态分离）。
// @state-holder downloadListeners write=onDownloadChanged read=publishDownloadEvent
const downloadListeners = new Set();

export function publishDownloadEvent(detail) {
  for (const cb of downloadListeners) cb(detail);
}

export function onDownloadChanged(cb) {
  downloadListeners.add(cb);
  return () => downloadListeners.delete(cb);
}
