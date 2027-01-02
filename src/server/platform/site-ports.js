import { withTransaction } from '../db.js';
import { defaultsToDirect, sitePortKey } from '../../shared/site-egress.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { accountSourceAtPort, auxiliaryEgressOf } from './egress-ports.js';
import { firstPartySources } from './firstparty.js';
import { retryDelayFor429 } from './failure.js';
import { requestInterval } from './request-interval.js';
import { rankOf } from './port-arbitration.js';
import { LIMITS } from './limits.js';
import { retirePortAgent } from './http-get.js';
import { createPriorityResolver } from './priority.js';

const ACCOUNT_EXCLUSIVE_SOURCES = new Set(['P', 'D', 'Y']);
const DEFAULT_RETRY_INTERVAL_MS = 60_000;
const DEFAULT_FAULT_FAILOVER_THRESHOLD = 2;
const DEFAULT_FAULT_ROUTE_COOLDOWN_MS = 15_000;
const TRANSPORT_FAULT_OUTCOMES = new Set(['network_error', 'connection', 'timeout']);

// 问题：部分站点 429 以异常抛出或端口账号失效时未及时踢出调度，导致持续空转与漏冷却；统一按 429 冷却并在 usable 中过滤失效账号
function limited(result) {
  return result?.outcome === 'http_429' || result?.status === 429;
}

function isTransportFault(result) {
  if (!result || result.ok === true) return false;
  if (['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT']
    .includes(result.code ?? result.cause?.code)) return true;
  if (TRANSPORT_FAULT_OUTCOMES.has(result.outcome) || TRANSPORT_FAULT_OUTCOMES.has(result.errorKind)) return true;
  if (result.status === 502 || result.status === 503 || result.status === 504) return true;
  return Number.isInteger(result.proxyConnectStatus) && result.proxyConnectStatus >= 500;
}

function defaults(source) {
  if (defaultsToDirect(source)) return [0];
  return source === 'P' ? LIMITS.PORT_CANDIDATES : [auxiliaryEgressOf(source)?.port ?? 7897];
}

export function createSitePorts({ db, credentials, wake, qualify, pool, launch, unbind, syncListeners, recoverListener,
  onRateLimited, onTransportFault, onDispose,
  retryIntervalMs = DEFAULT_RETRY_INTERVAL_MS,
  faultFailoverThreshold = DEFAULT_FAULT_FAILOVER_THRESHOLD,
  faultRouteCooldownMs = DEFAULT_FAULT_ROUTE_COOLDOWN_MS }) {
  const rows = db.prepare('SELECT * FROM site_port').all();
  const { availableSources } = createPriorityResolver(db);
  const lanes = new Map();
  const queues = new Map();
  // @state-holder site-route-health — per-site port usage, cooldown and slow-response deadlines.
  const routes = new Map();
  let turn = 0;
  const binding = db.prepare(`SELECT a.account_uid, a.status, g.login_state FROM site_port p JOIN platform_account a ON a.id=p.gallery_account_id
    JOIN gallery_account_health g ON g.account_id=a.id
    WHERE p.source=? AND p.port=?`);
  function routeState(source, port) {
    const key = sitePortKey(source, port);
    if (!routes.has(key)) routes.set(key, { busy: 0, catalogs: 0, nextStart: 0, lastUsed: 0, cooldown: 0, consecutiveFaults: 0 });
    return routes.get(key);
  }
  function sources() {
    return [...new Set([...availableSources(), ...firstPartySources])];
  }
  function list(source) {
    const ports = new Set(defaults(source));
    for (const row of rows) {
      if (row.source !== source) continue;
      if (row.enabled) ports.add(row.port);
      else ports.delete(row.port);
    }
    return [...ports].sort((left, right) => left - right);
  }
  function accountSource(port) {
    const source = accountSourceAtPort(port) ?? lanes.get(port)?.source;
    return ['P', 'D', 'Y'].includes(source) && list(source).includes(port) ? source : undefined;
  }
  function usable(source) {
    return list(source).filter(port => {
      if (!defaults(source).includes(port) && !lanes.get(port)?.ip) return false;
      if (ACCOUNT_EXCLUSIVE_SOURCES.has(source)) return source !== 'D' || credentials(port)?.cookies;
      const account = binding.get(source, port);
      return !account || (account.status === 'active' && account.login_state !== 'lapsed');
    });
  }
  function queued(source, port) {
    if (!usable(source).includes(port)) return 0;
    let count = 0;
    for (const job of queues.get(source)?.pending ?? []) {
      if (job.options.onlyPort == null || job.options.onlyPort === port) count++;
    }
    return count;
  }
  function signal(source) {
    if (source == null) {
      for (const site of queues.keys()) signal(site);
      return;
    }
    const queue = queues.get(source);
    if (!queue) return;
    clearTimeout(queue.timer);
    if (!queue.pending.size) return;
    const { pending } = queue;
    let next = Infinity;
    const now = Date.now();
    const grants = [];
    const candidates = usable(source);
    const tiers = Map.groupBy(pending, job => rankOf(job.options.tier));
    for (const job of [...tiers.keys()].sort((left, right) => left - right).flatMap(rank => tiers.get(rank))) {
      const ports = job.options.onlyPort == null ? candidates : candidates.filter(port => port === job.options.onlyPort);
      if (!ports.length) {
        pending.delete(job);
        job.reject(Object.assign(Error('no_eligible_port'), { outcome: 'no_eligible_port', listReached: false }));
        continue;
      }
      const state = port => routeState(job.source, port);
      let jobNext = Infinity;
      const available = ports.filter(port => {
        const route = state(port);
        if (job.catalogLimit && route.catalogs >= job.catalogLimit) return false;
        const ready = Math.max(route.cooldown, route.nextStart);
        if (ready <= now) return true;
        jobNext = Math.min(jobNext, ready);
        return false;
      });
      if (!available.length) {
        next = Math.min(next, jobNext);
        continue;
      }
      const port = available.sort((left, right) =>
        state(left).busy - state(right).busy || state(left).lastUsed - state(right).lastUsed)[0];
      pending.delete(job);
      const deadline = now + requestInterval(job.source);
      state(port).nextStart = deadline;
      state(port).lastUsed = ++turn;
      state(port).busy++;
      if (job.catalogLimit) state(port).catalogs++;
      grants.push({ job, port });
    }
    if (next !== Infinity) queue.timer = setTimeout(signal, Math.min(next - now, 2147483647), source);
    // 先完成整批授槽，防止同步抛错释放槽位时重入并重复执行下一项。
    for (const { job, port } of grants) job.resolve(execute(job, port));
  }
  async function changed(port) {
    signal();
    if (port != null && accountSource(port) === 'P' && usable('P').includes(port)) await qualify(port);
    wake();
  }
  function owner(source, ip, exceptPort) {
    for (const [port, lane] of lanes) {
      if (port !== exceptPort && lane.sources.has(source) && lane.ip === ip) return port;
    }
  }
  function start(source, port, initialSources = [source], isRetry = false) {
    const lane = { source, sources: new Set(initialSources), abort: new AbortController(), state: 'probing', nodeRef: null };
    lanes.set(port, lane);
    const current = () => lanes.get(port) === lane;
    const occupied = ip => {
      for (const site of lane.sources) {
        if (site === 'P' ? pool.exitOwner(ip, port) != null : owner(site, ip, port) != null) return true;
      }
      return false;
    };
    launch({ source: lane.source, port, signal: lane.abort.signal, occupied, isRetry,
      reserved: () => list(lane.source).filter(value => value !== 0 && defaults(lane.source).includes(value)),
      ready(ip, nodeRef = null) {
        if (!current() || occupied(ip)) return false;
        lane.ip = ip;
        lane.at = Date.now();
        lane.nodeRef = nodeRef ?? lane.nodeRef;
        lane.state = 'ready';
        changed(port).catch(console.error);
        return true;
      },
    }).catch(error => {
      if (!current()) return;
      console.warn('site listener unavailable', lane.source, port, error.code ?? error.message);
      retirePortAgent(port);
      lane.state = 'failed';
      if (lane.ip && lane.sources.has('P')) pool.setExitMapping(port, null);
      delete lane.ip;
      const retry = setTimeout(() => {
        if (current()) start(lane.source, port, [...lane.sources], true);
      }, retryIntervalMs);
      retry.unref?.();
      lane.abort.signal.addEventListener('abort', () => clearTimeout(retry), { once: true });
      signal();
      wake();
    });
  }
  function savedUid(source, port) {
    return binding.get(source, port)?.account_uid ?? null;
  }
  function link(source, port, uid, bind) {
    const account = db.prepare(`SELECT a.id, a.status FROM platform_account a
      JOIN gallery_account_health g ON g.account_id=a.id JOIN platform_credential c ON c.account_id=a.id
      WHERE a.platform=? AND a.account_uid=?`).get(source, uid);
    if (!account || (bind && account.status !== 'active')) throw notFound('account_not_found');
    if (bind) {
      const result = db.prepare(`INSERT INTO site_port(source,port,enabled,gallery_account_id) VALUES(?,?,1,?)
        ON CONFLICT(source,port) DO UPDATE SET gallery_account_id=excluded.gallery_account_id,
          gallery_note=CASE WHEN gallery_account_id IS NULL THEN '' ELSE gallery_note END
        WHERE gallery_account_id IS NULL OR gallery_account_id=excluded.gallery_account_id`).run(source, port, account.id);
      if (!result.changes) throw conflict('port_account_occupied');
    } else if (!db.prepare(`UPDATE site_port SET gallery_account_id=NULL, gallery_note='' WHERE source=? AND port=? AND gallery_account_id=?`)
      .run(source, port, account.id).changes) throw conflict('port_account_changed');
    return bind ? { bound: true } : { loggedOut: true };
  }
  function edit({ source, port } = {}, enabled, bind) {
    if (!sources().includes(source) || !Number.isInteger(port) || port < (defaultsToDirect(source) ? 0 : 1) || port > 65535) throw badRequest('invalid_site_port');
    const fixed = defaults(source).includes(port);
    const exclusiveConflict = rows.some(row => row.enabled && row.port === port &&
      (ACCOUNT_EXCLUSIVE_SOURCES.has(source) || ACCOUNT_EXCLUSIVE_SOURCES.has(row.source)));
    if (enabled && (list(source).includes(port) || (!fixed && (port === 7897 || accountSourceAtPort(port) || exclusiveConflict)))) {
      throw conflict('port_occupied');
    }
    if (!enabled && !list(source).includes(port)) throw notFound('site_port_not_found');
    const row = { source, port, enabled: Number(enabled) };
    withTransaction(db, () => {
      db.prepare('INSERT OR REPLACE INTO site_port(source,port,enabled) VALUES(?,?,?)').run(source, port, row.enabled);
      bind?.();
      if (!enabled && accountSource(port)) unbind(port);
    });
    const previous = rows.find(item => item.source === source && item.port === port);
    if (previous) Object.assign(previous, row);
    else rows.push(row);
    if (enabled) {
      if (port > 0 && syncListeners) Promise.resolve().then(() => syncListeners()).catch(console.error);
      if (!fixed) {
        const existing = lanes.get(port);
        if (existing) {
          existing.sources.add(source);
          if (existing.state === 'ready') changed(port).catch(console.error);
        } else {
          start(source, port, [source]);
        }
      } else changed(port).catch(console.error);
    } else {
      const lane = lanes.get(port);
      if (lane) {
        lane.sources.delete(source);
        if (lane.sources.size > 0) {
          if (lane.source === source) lane.source = [...lane.sources][0];
          signal(source);
        } else {
          lanes.delete(port);
          lane.abort.abort();
          if (source === 'P') pool.setExitMapping(port, null);
          if (port && port !== 7897) retirePortAgent(port);
          signal();
        }
      } else {
        if (source === 'P') pool.setExitMapping(port, null);
        if (port && port !== 7897) retirePortAgent(port);
        signal();
      }
    }
    if (!enabled || !fixed) wake();
    return { source, port };
  }
  function run(source, request, options = {}) {
    if (options.signal?.aborted) {
      return Promise.reject(Object.assign(new Error('aborted'), { name: 'AbortError', code: 'ABORT_ERR' }));
    }
    return new Promise((resolve, reject) => {
      const interval = requestInterval(source);
      const catalogLimit = options.category === 'catalog' && interval
        ? source === 'BILIBILI' ? 2 : Math.max(3, Math.ceil(3000 / interval)) : 0;
      if (!queues.has(source)) queues.set(source, { pending: new Set() });
      const onAbort = () => {
        if (!pending.delete(job)) return;
        signal(source);
        reject(Object.assign(new Error('aborted'), { name: 'AbortError', code: 'ABORT_ERR' }));
      };
      const job = {
        source, request, options, catalogLimit,
        resolve(value) {
          options.signal?.removeEventListener('abort', onAbort);
          resolve(value);
        },
        reject(err) {
          options.signal?.removeEventListener('abort', onAbort);
          reject(err);
        },
      };
      const { pending } = queues.get(source);
      function enqueue() {
        if (options.signal?.aborted) return onAbort();
        options.signal?.addEventListener('abort', onAbort, { once: true });
        pending.add(job);
        options.onQueued?.(() => {
          // Deletion is the hand-off. Once granted the route owns completion.
          if (!pending.delete(job)) return null;
          options.signal?.removeEventListener('abort', onAbort);
          return resume => resume ? enqueue() : resolve({ ok: false, outcome: 'cleared' });
        });
        signal(source);
      }
      enqueue();
    });
  }
  async function execute({ source, request, catalogLimit, options }, port) {
    const state = routeState(source, port);
    try {
      const accountUid = savedUid(source, port);
      const route = port === 0 ? { kind: 'direct' } : { kind: 'port', port };
      if (options?.signal) route.signal = options.signal;
      const lane = lanes.get(port);
      const exitKey = lane?.ip ?? null;
      const current = () => lane === lanes.get(port) && exitKey === (lane?.ip ?? null) &&
        (lane ? lane.sources.has(source) : list(source).includes(port));
      let result;
      let thrown;
      try {
        result = await request(accountUid ? { ...route, accountUid } : route);
      } catch (error) {
        if (!isTransportFault(error) && !limited(error)) throw error;
        thrown = result = error;
      }
      if (!current() || options.signal?.aborted) {
        if (thrown) throw thrown;
        return result;
      }
      if (limited(result)) {
        state.consecutiveFaults = 0;
        const at = Date.now();
        const delay = retryDelayFor429(result.retryAfter ?? result.headers?.retryAfter, at);
        const until = Math.max(state.cooldown, at + delay);
        state.cooldown = until;
        const retryAfterMs = until - at;
        try {
          onRateLimited?.({
            source, port, exitKey: lanes.get(port)?.ip ?? null,
            retryAfter: result.retryAfter ?? result.headers?.retryAfter ?? null,
            retryAfterMs, cooldownUntil: until,
          });
        } catch (error) {
          console.error('site-ports onRateLimited failed', error?.message ?? error);
        }
        if (thrown) throw thrown;
        return { ...result, retryAfterMs };
      }
      if (port > 0 && isTransportFault(result)) {
        const immediate = result?.status === 502 || (Number.isInteger(result?.proxyConnectStatus) && result.proxyConnectStatus >= 500);
        state.consecutiveFaults += 1;
        const shouldFailover = Boolean(onTransportFault) && (immediate || state.consecutiveFaults >= faultFailoverThreshold);
        if (shouldFailover) {
          state.consecutiveFaults = 0;
          state.cooldown = Math.max(state.cooldown, Date.now() + faultRouteCooldownMs);
        }
        Promise.resolve()
          .then(async () => {
            const recovered = recoverListener && await recoverListener(port, lane?.abort.signal);
            if (!current()) return;
            if (recovered) {
              state.consecutiveFaults = 0;
              state.cooldown = 0;
              signal(source);
            } else if (shouldFailover) {
              const change = await onTransportFault({
                source,
                port,
                exitKey,
                outcome: result?.outcome ?? result?.errorKind ?? 'network_error',
                status: result?.status ?? 0,
              });
              if (current() && change?.waitMs > 0) {
                state.cooldown = Math.max(state.cooldown, Date.now() + change.waitMs);
                signal(source);
              }
            }
          })
          .catch(error => console.error('site-ports transport fault handling failed', error?.message ?? error));
      } else {
        state.consecutiveFaults = 0;
      }
      if (thrown) throw thrown;
      return result;
    } finally {
      state.busy--;
      if (catalogLimit) state.catalogs--;
      signal(source);
    }
  }
  return {
    list, accountSource, changed, run, queued, sources, savedUid, link,
    add: (body, bind) => edit(body, true, bind), remove: body => edit(body, false),
    isDefault: (source, port) => Boolean(source && source !== 'P' && defaults(source).includes(port)),
    capacity: source => usable(source).length,
    pixiv: () => usable('P'),
    original: () => list('P').filter(port => defaults('P').includes(port)),
    owner: (ip, source = 'P', exceptPort) => owner(source, ip, exceptPort),
    status: port => lanes.get(port)?.state,
    node: port => lanes.get(port)?.nodeRef ?? null,
    exit(port) {
      const lane = lanes.get(port);
      return lane?.ip ? { ip: lane.ip, at: lane.at } : null;
    },
    updateExit(port, ip, nodeRef = null) {
      const lane = lanes.get(port);
      if (!lane || !ip) return false;
      lane.ip = ip;
      lane.at = Date.now();
      lane.nodeRef = nodeRef ?? lane.nodeRef;
      lane.state = 'ready';
      for (const site of lane.sources) {
        const route = routeState(site, port);
        route.consecutiveFaults = 0;
        route.cooldown = 0;
      }
      changed(port).catch(console.error);
      return true;
    },
    restore(signal) {
      const startAll = () => {
        if (signal.aborted) return;
        const byPort = new Map();
        for (const { source, port, enabled } of rows) {
          if (!enabled || defaults(source).includes(port) || !sources().includes(source)) continue;
          if (!byPort.has(port)) byPort.set(port, []);
          byPort.get(port).push(source);
        }
        for (const [port, portSources] of byPort) start(portSources[0], port, portSources);
      };
      if (syncListeners) {
        Promise.resolve()
          .then(async () => {
            if (signal.aborted) return;
            const first = await syncListeners(signal).catch(error => {
              console.error(error);
              return { ok: false };
            });
            if (first?.ok === false && !signal.aborted) {
              await new Promise(resolve => {
                const timer = setTimeout(resolve, 1000);
                signal.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true });
              });
              if (!signal.aborted) await syncListeners(signal).catch(console.error);
            }
          })
          .finally(startAll);
      } else {
        startAll();
      }
      signal.addEventListener('abort', () => {
        for (const queue of queues.values()) clearTimeout(queue.timer);
        for (const lane of lanes.values()) lane.abort.abort();
        lanes.clear();
        onDispose?.();
      }, { once: true });
    },
  };
}
