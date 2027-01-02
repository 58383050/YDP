// 同一请求链共用记录器。由 httpGet 在适配器精简结果前逐次记录原始响应。
export function runObserved(pool, observe, task, request) {
  const recorder = observe?.taskRecorder(task);
  return pool.run(task, (egress, _port, cookies, _recorder, accountUid) =>
    request({ egress: recorder ? { ...egress, recorder } : egress, cookies, accountUid }));
}

// 请求链执行器（seq 92 (4)(5) 换口纪律的唯一实现）：分配→传输→分类→仅出口侧线路故障
// 按核验且当前可用依次换口→429 冷却登记（不重发他口）。
// 端口池只注入既有公开操作；本模块不持有端口状态、不自建冷却或换口策略。
export function createRequestChain({
  acquire, switchPort, hasPort, sameCredential, disqualify, isLineFault,
}) {
  return async function run(task, fn) {
    if (!hasPort(task)) {
      return { ok: false, outcome: 'no_eligible_port', result: null, port: null, tried: [] };
    }
    const tried = [];
    let onlyPort = null;
    for (;;) {
      const handle = acquire(task, onlyPort != null ? { onlyPort } : {});
      let grantResult;
      try {
        grantResult = await handle.wait;
      } catch (err) {
        const outcome = ['cancelled', 'no_eligible_port'].includes(err?.code) ? err.code : 'error';
        return { ok: false, outcome, result: null, port: null, tried };
      }
      tried.push(grantResult.port);
      if (task.accountUids) task = { ...task, accountUid: grantResult.accountUid };
      let res;
      try {
        res = await fn({ kind: 'port', port: grantResult.port }, grantResult.port, grantResult.cookies, grantResult.recorder, grantResult.accountUid);
        if (res?.outcome === 'requires_login' && sameCredential(grantResult.port, grantResult.cookies)) {
          disqualify(grantResult.port);
        }
      } catch (error) {
        res = { ok: false, outcome: 'error', error };
      }
      const verdict = grantResult.release(res);
      const outcome = verdict.outcome;
      if (outcome === 'ok') return {
        ok: true, outcome, result: res, port: grantResult.port, tried,
        ...(task.accountUids && { accountUid: grantResult.accountUid }),
      };
      if (!isLineFault(outcome)) {
        return {
          ok: false, outcome, result: res, port: grantResult.port, tried,
          ...(verdict.retryAfterMs ? { retryAfterMs: verdict.retryAfterMs } : {}),
        };
      }
      const sw = switchPort({ task, port: grantResult.port, outcome, tried, accountUid: task.accountUid });
      if (!sw.allowed || sw.next == null) {
        return { ok: false, outcome, result: res, port: grantResult.port, tried };
      }
      onlyPort = sw.next;
    }
  };
}
