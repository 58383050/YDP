// Pixiv 高清详情调度（seq 95—100/1087；G101—G106、G109）。
// - 当前详情：最高优先，立即请求入场；只有详情通道自己的受控预算，不排普通业务队列。
// - 离开详情：已开始的任务不中断；尚未开始的任务进入专属队列，按最近入队时间严格 LIFO。
// - 进程内临时状态：不写库、不跨重启重建；clear() 供进程退出释放。
import { detailKeyOf } from './detail-key.js';

const ADMISSION_LOOKAHEAD = 2;

export function createDetailQueue({ fetchDetail, readCached, now = () => Date.now(), diagnostics = null }) {
  const tasks = new Map(); // key -> task
  const background = []; // LIFO：末尾＝最近离开
  let currentWaiting = null;
  let currentRunningKey = null;
  let admitting = 0;
  let generation = 0;

  function enqueueBackground(task) {
    if (!background.includes(task)) {
      background.push(task);
    }
  }

  function finish(task, result) {
    if (!diagnostics) return;
    const reason = result?.outcome ?? result?.reason;
    diagnostics.scheduleEvent('detail', 'finish', {
      workId: task.workId, current: task.current, source: task.source ?? result?.source ?? null,
      waitMs: task.waitMs ?? null, totalMs: now() - task.enqueuedAt,
      ok: result?.ok === true, attempts: task.attempts ?? 0,
      outcome: result?.ok ? 'ok' : /^(http_\d{3}|timeout|read_failed|connection|invalid_image_bytes|no_source|no_eligible_port|cleared|animatable_excluded)$/.test(reason) ? reason : 'error',
    });
  }

  function start(task) {
    diagnostics?.scheduleEvent('detail', 'start', { workId: task.workId, current: task.current });
    task.state = 'running';
    task.phase = 'starting';
    task.admissionPosition = null;
    admitting += 1;
    if (task.resume) {
      const resume = task.resume;
      task.resume = null;
      resume(true);
      return;
    }
    let admitted = false;
    const gen = generation;
    const report = (patch) => {
      if (gen !== generation || patch == null) return;
      task.park = !admitted && patch.phase === 'admission' ? patch.park : null;
      if (patch.phase != null) task.phase = patch.phase;
      if (patch.position !== undefined) task.admissionPosition = patch.position;
      if (patch.phase === 'fetching') {
        task.source = patch.source ?? 'P';
        task.attempts = (task.attempts ?? 0) + 1;
        if (admitted) return;
        task.waitMs = now() - task.enqueuedAt;
        admitted = true;
        admitting--;
        pump();
      }
    };
    fetchDetail({
      workId: task.workId, pageKey: task.pageKey, scope: task.scope, version: task.version,
      report, tierOf: () => task.current ? 'detail' : 'background',
    })
      .then(result => {
        if (gen === generation) finish(task, result);
        task.resolve(result);
      }, error => {
        if (gen === generation) finish(task, null);
        task.reject(error);
      })
      .finally(() => {
        if (gen !== generation) return;
        if (tasks.get(task.key) === task) tasks.delete(task.key);
        if (currentRunningKey === task.key) currentRunningKey = null;
        if (!admitted) admitting--;
        pump();
      });
  }

  function pump() {
    if (currentWaiting && admitting >= ADMISSION_LOOKAHEAD) {
      for (const old of tasks.values()) {
        if (old.current || !old.park) continue;
        const resume = old.park();
        old.park = null;
        if (!resume) continue;
        diagnostics?.scheduleEvent('detail', 'park', { workId: old.workId });
        old.resume = resume;
        old.state = 'waiting_background';
        old.phase = null;
        old.admissionPosition = null;
        enqueueBackground(old);
        admitting--;
        break;
      }
    }
    for (;;) {
      if (admitting >= ADMISSION_LOOKAHEAD) return;
      if (currentWaiting != null) {
        const task = currentWaiting;
        currentWaiting = null;
        currentRunningKey = task.key;
        start(task);
        continue;
      }
      if (background.length === 0) return;
      start(background.pop()); // 严格 LIFO：最近离开者先启动
    }
  }

  function leaveKey(key) {
    const task = tasks.get(key);
    if (!task) return;
    task.current = false;
    diagnostics?.scheduleEvent('detail', 'leave', { workId: task.workId });
    if (currentRunningKey === key) currentRunningKey = null;
    if (task.state === 'waiting_current') {
      currentWaiting = null;
      task.state = 'waiting_background';
      enqueueBackground(task);
    }
    // 已 running：不中断，继续安全完成；已 waiting_background：保留原入队次序。
  }

  function open({ workId, pageKey = null, scope = null, version = null }) {
    const key = detailKeyOf({ workId, pageKey, scope, version });
    if (currentRunningKey != null && currentRunningKey !== key) leaveKey(currentRunningKey);
    if (currentWaiting != null && currentWaiting.key !== key) leaveKey(currentWaiting.key);

    let task = tasks.get(key);
    if (task) {
      task.current = true;
      if (task.state === 'waiting_background') {
        const index = background.indexOf(task);
        if (index >= 0) background.splice(index, 1);
        task.state = 'waiting_current';
        currentWaiting = task;
      } else if (task.state === 'waiting_current') {
        currentWaiting = task;
      } else if (task.state === 'running') {
        currentRunningKey = key;
      }
      pump();
      return task.promise;
    }

    // Network admission is scarce. A completed local result needs no grant.
    if (admitting >= ADMISSION_LOOKAHEAD && readCached) {
      const cached = readCached({ workId, pageKey, scope, version });
      if (cached) {
        finish({ workId, current: true, enqueuedAt: now() }, cached);
        return Promise.resolve(cached);
      }
    }

    let resolve;
    let reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    task = {
      key, workId, pageKey, scope, version, promise, resolve, reject,
      state: 'waiting_current', current: true, enqueuedAt: now(),
    };
    tasks.set(key, task);
    currentWaiting = task;
    pump();
    return promise;
  }

  function leave({ workId, pageKey = null, scope = null, version = null }) {
    leaveKey(detailKeyOf({ workId, pageKey, scope, version }));
  }

  function positionOf(task) {
    if (task.state === 'waiting_current') return 0;
    if (task.state === 'waiting_background') {
      const index = background.indexOf(task);
      return index < 0 ? null : background.length - index;
    }
    return null;
  }

  // 读面投影与调度计数分开：等待 Ajax 准入的任务尚未开始上游取图，不计 running；
  // 它们与 currentWaiting/background 一样属于 waiting（F-03）。
  function projections() {
    let runningNow = 0;
    let admitting = 0;
    for (const task of tasks.values()) {
      if (task.state !== 'running') continue;
      if (task.phase === 'admission') admitting += 1;
      else runningNow += 1;
    }
    return {
      running: runningNow,
      waiting: background.length + (currentWaiting == null ? 0 : 1) + admitting,
    };
  }

  // seq 94/G100：等待中的当前高清详情可观测状态、位置与已等待时长。
  function status({ workId, pageKey = null, scope = null, version = null } = {}) {
    const key = detailKeyOf({ workId, pageKey, scope, version });
    const task = tasks.get(key);
    const { running: runningNow, waiting } = projections();
    if (!task) {
      return {
        state: 'idle', phase: 'idle', position: null, admissionPosition: null,
        upstreamStarted: false, current: false, running: runningNow, waiting,
      };
    }
    const phase = task.phase ?? (task.state === 'running' ? 'starting' : task.state);
    const admissionPosition = typeof task.admissionPosition === 'function'
      ? task.admissionPosition()
      : task.admissionPosition ?? null;
    return {
      state: phase === 'admission' ? 'waiting_admission' : task.state,
      phase,
      position: positionOf(task),
      admissionPosition: phase === 'admission' ? admissionPosition : null,
      upstreamStarted: phase === 'fetching',
      current: task.current === true,
      running: runningNow,
      waiting,
      queuedForMs: now() - task.enqueuedAt,
    };
  }

  // 进程退出/崩溃：队列与在途跟踪全部丢弃；缓存由 preview/cache.clear() 单独释放。
  function clear() {
    generation += 1;
    for (const task of tasks.values()) {
      const resume = task.resume ?? task.park?.();
      resume?.(false);
      if (task.state !== 'running') task.resolve({ ok: false, reason: 'cleared' });
    }
    tasks.clear();
    background.length = 0;
    currentWaiting = null;
    currentRunningKey = null;
    admitting = 0;
  }

  return { open, leave, clear, status };
}
