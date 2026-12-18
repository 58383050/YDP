import { createSiteQueue } from '../platform/site-queue.js';
import { selectedFirst } from '../platform/artist-priority.js';
// 探活调度唯一实现点（146/148/149/150/151/153/145）：把「哪些停用账号到点该探」与
// 「一次探活怎么做」分开——到点判定、离线补检判定、节拍与定时器生命周期在本文件；
// 请求、分类与结果处置仍在 probe-runner，时间算法仍在 probe-plan（第 3 项：不重写判定）。
import { stageIntervalMs } from './probe-plan.js';

export function createProbeScheduler({ repo, runner, accountsOf, listSelection, clock, homepageUrlOf = null, isVoided = () => false }) {
  const now = () => (clock ? clock() : Date.now());
  // @state-holder account-health-probe-scheduler — 进程内定时器句柄与在途账号集合；
  // 唯一读写方是本工厂闭包。
  let timer = null;
  // 146/150/151：同一账号同一时刻只允许一次在途请求——定时节拍与启动补检并发时不重发。
  const inFlight = new Set();
  const enqueue = createSiteQueue(1, listSelection);

  // 到点探活：每个停用账号本轮只发一次请求（150：不为每个过期节点各补一次）。
  // 错过至少一个完整间隔＝离线补检，交 runProbe 按停用以来总时长重排（153）。
  async function runDue({ nowMs } = {}) {
    const at = nowMs ?? now();
    const traces = [];
    for (const account of selectedFirst(accountsOf(), row => row.artist_id, listSelection?.())) {
      const record = repo.getRecord(account.id);
      const plan = record.plan;
      if (record.state !== 'disabled') continue;
      if (!(plan.nextDueAt > 0 && plan.nextDueAt <= at)) continue;
      if (inFlight.has(account.id)) continue;
      const catchup = at - plan.nextDueAt >= stageIntervalMs(plan.stage);
      inFlight.add(account.id);
      traces.push(enqueue(account.platform, async () => {
        const result = await runner.runProbe(
          {
            accountId: account.id,
            platform: account.platform,
            accountUid: account.accountUid,
          },
          {
            nowMs: at,
            catchup,
            // 请求在途期间账号被确认归档时，结果按作废处理（与归档复查同一语义，F-07）。
            isVoided,
            // 生产装配恒给出目标（含「无已核实主页」的 null）；未注入的测试装配交 runner 按
            // 平台规范形态解析（只用于测试平台地址）。
            ...(homepageUrlOf === null ? {} : { homepageUrl: homepageUrlOf(account) }),
          },
        );
        return {
          accountId: account.id,
          catchup,
          verdict: result.record.plan.lastVerdict,
          voided: Boolean(result.voided),
        };
      }, account.artist_id).finally(() => inFlight.delete(account.id)));
    }
    return Promise.all(traces);
  }

  const logFailure = (err) => console.error('account health probe failed', err);

  // 应用重启后立即补检一次（150），随后按小时节拍巡检；unref 让定时器不阻止进程退出。
  // immediate=false：启动补检由组合根显式调用 runDueProbes 发起（生产装配的唯一写法），
  // 定时器只负责后续节拍——同一行为不在两处各写一遍。
  function start({ intervalMs = 60 * 60 * 1000, immediate = true } = {}) {
    const first = immediate ? runDue().catch(logFailure) : undefined;
    timer = setInterval(() => runDue().catch(logFailure), intervalMs);
    timer.unref?.();
    return { stop, first };
  }

  function stop() {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
  }

  return { runDue, start, stop };
}
