import { setTimeout as delay } from 'node:timers/promises';
import { discoverPendingIdentities } from '../identity/startup-discovery.js';
import { resolveIdentifyInput } from '../identity/input-resolve.js';
import { isLineFault } from '../platform/network-health.js';
import { parseRetryAfterMs } from '../platform/failure.js';
import { auxiliaryEgressOf } from '../platform/egress-ports.js';
import { LIMITS } from '../platform/limits.js';
import { IDENTIFY_ID_TYPES } from '../../shared/identify-id.js';

const WORK_FIELD = Object.freeze(Object.fromEntries(
  Object.entries(IDENTIFY_ID_TYPES).filter(([, type]) => type.kind === 'work').map(([field, type]) => [type.source, field]),
));
const UNAVAILABLE = Object.freeze({ outcome: 'uncertain', candidates: Object.freeze([]), retry: true });
const CANCELLED = Object.freeze({ ok: false, outcome: 'cancelled' });

export function discoverPendingArtists({
  identityRepo, libraryRepo, clientFor, pool, pixivAuthorization, publish,
  wait = (ms) => delay(ms, undefined, { ref: false }),
}) {
  const pausedSources = new Set();
  let retryAfter = 0;
  let nextRequestAt = 0;
  async function lookup({ source, id }, batchCount, isCurrent) {
    if (pausedSources.has(source)) return UNAVAILABLE;
    const accountUid = source === 'P' ? (await pixivAuthorization())?.accountUid : undefined;
    if (!isCurrent()) return CANCELLED;
    if (source === 'P' && accountUid === undefined) {
      pausedSources.add(source);
      return UNAVAILABLE;
    }
    let retry = false;
    const found = await resolveIdentifyInput({ [WORK_FIELD[source]]: id }, {
      clientFor,
      async verifyWork(request) {
        if (!isCurrent()) return CANCELLED;
        if (pausedSources.has(source)) return { ok: false, outcome: 'no_eligible_port' };
        const slow = source === 'P' && batchCount > LIMITS.AJAX_SLOW_BATCH_MIN_SIZE;
        if (slow) {
          const remaining = nextRequestAt - Date.now();
          if (remaining > 0) await wait(remaining);
        }
        let result;
        let outcome;
        if (source === 'P') {
          const task = { kind: 'ajax', category: 'catalog', tier: 'background', accountUid, batchCount };
          ({ result, outcome } = await pool.run(task, (egress, _port, cookies) => {
            if (!isCurrent()) return CANCELLED;
            if (slow) nextRequestAt = Date.now() + LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
            return request({ egress, cookies });
          }));
        } else {
          result = await request({ egress: auxiliaryEgressOf(source) });
          outcome = result.outcome;
        }
        if (!isCurrent()) return CANCELLED;
        const pause = ['no_eligible_port', 'requires_login', 'http_401', 'http_403', 'http_429'].includes(outcome);
        const delayMs = pause || outcome === 'http_503' ? parseRetryAfterMs(result?.retryAfter, Date.now()) : 0;
        if (pause || delayMs > 0) {
          pausedSources.add(source);
          retryAfter = Math.max(retryAfter, delayMs);
          retry = true;
        } else if (isLineFault(outcome) || ['cancelled', 'error', 'wrong_endpoint'].includes(outcome)
          || /^http_5\d\d$/.test(outcome)) {
          retry = true;
        }
        return result ?? { ok: false, outcome };
      },
    });
    return { ...found, retry };
  }

  async function waitForRetry(attempt) {
    // [选择] 同进程延迟重试，退避从 30 秒增至 30 分钟；优先服从来源明确的更长等待。
    const backoff = Math.min(30_000 * 4 ** attempt, 1_800_000);
    await wait(Math.max(retryAfter, backoff));
    retryAfter = 0;
    pausedSources.clear();
  }
  return discoverPendingIdentities({ identityRepo, libraryRepo, lookup, publish, waitForRetry });
}
