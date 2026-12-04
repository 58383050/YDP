// 历史条目序号记在条目自身的 history.state 上；首次到达的条目补号。草稿守卫据此原路退回
// 内容条目、确认后再走到目标条目，不用 replaceState 覆盖已有记录。
export function stampHistoryEntry(history, fallback) {
  if (typeof history.state?.position !== 'number') {
    history.replaceState({ ...history.state, position: fallback }, '');
  }
  return history.state.position;
}

// 同一地址的条目之间前进后退不触发 hashchange：内容未变，内容序号须对到当前条目。
// 地址不同的前进后退由随后的 hashchange 处理，此处保持原序号。
export function positionOnPop(state, hash, contentHash, contentPosition) {
  return hash === contentHash && typeof state?.position === 'number' ? state.position : contentPosition;
}
