// 218 Only one read may run per view. A burst while busy schedules one trailing refresh.
export function createDashboardRefresh(load, visible) {
  let pending = false;
  let changedWhileBusy = false;
  let stopped = false;
  let timer;
  async function now() {
    clearTimeout(timer);
    timer = undefined;
    if (stopped || !visible()) return;
    if (pending) {
      changedWhileBusy = true;
      return;
    }
    pending = true;
    try {
      await load();
    } finally {
      pending = false;
      if (changedWhileBusy) {
        changedWhileBusy = false;
        changed();
      }
    }
  }
  function changed() {
    if (stopped || !visible() || timer != null) return;
    if (pending) changedWhileBusy = true;
    else timer = setTimeout(now, 1000);
  }
  return {
    now,
    changed,
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}

export function observeDashboard(load, subscribe) {
  const controller = new AbortController();
  const refresh = createDashboardRefresh(
    () => load(AbortSignal.any([controller.signal, AbortSignal.timeout(15000)])),
    () => document.visibilityState === 'visible',
  );
  const unsubscribe = subscribe(refresh.changed);
  document.addEventListener('visibilitychange', refresh.now, { signal: controller.signal });
  refresh.now();
  return {
    now: refresh.now,
    stop() {
      refresh.stop();
      controller.abort();
      unsubscribe();
    },
  };
}
