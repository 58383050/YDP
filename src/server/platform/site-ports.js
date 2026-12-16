import { withTransaction } from '../db.js';
import { defaultsToDirect } from '../../shared/site-egress.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { accountSourceAtPort, auxiliaryEgressOf } from './egress-ports.js';
import { firstPartySources } from './firstparty.js';
import { parseRetryAfterMs } from './failure.js';
import { LIMITS } from './limits.js';
import { retirePortAgent } from './http-get.js';
import { createPriorityResolver } from './priority.js';

function defaults(source) {
  if (defaultsToDirect(source)) return [0];
  return source === 'P' ? LIMITS.PORT_CANDIDATES : [auxiliaryEgressOf(source)?.port ?? 7897];
}

export function createSitePorts({ db, credentials, wake, qualify, pool, launch, unbind }) {
  const rows = db.prepare('SELECT * FROM site_port').all();
  const { availableSources } = createPriorityResolver(db);
  const lanes = new Map();
  const changes = new Set();
  const busy = new Map();
  const lastUsed = new Map();
  // @state-holder site-route-health — physical egress deadlines for rate limits and slow responses.
  const cooldowns = new Map();
  const slowUntil = new Map();
  let turn = 0;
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
    return list(source).filter(port => (defaults(source).includes(port) || lanes.get(port)?.ip) &&
      (source !== 'D' || credentials(port)?.cookies));
  }
  function signal() {
    for (const resolve of changes) resolve();
    changes.clear();
  }
  async function changed(port) {
    signal();
    if (accountSource(port) === 'P' && usable('P').includes(port)) await qualify(port);
    wake();
  }
  function start(source, port, delay = 60000) {
    const lane = { source, abort: new AbortController(), state: 'probing' };
    lanes.set(port, lane);
    const current = () => lanes.get(port) === lane;
    const occupied = ip => pool.exitOwner(ip, port) != null;
    launch({ source, port, signal: lane.abort.signal, occupied,
      reserved: () => [...new Set(sources().flatMap(site => list(site).filter(value => value !== 0 && defaults(site).includes(value))))],
      ready(ip) {
        if (!current() || occupied(ip)) return false;
        lane.ip = ip;
        lane.at = Date.now();
        lane.state = 'ready';
        delay = 60000;
        changed(port).catch(console.error);
        return true;
      },
    }).catch(error => {
      if (!current()) return;
      console.warn('site listener unavailable', source, port, error.code ?? error.message);
      retirePortAgent(port);
      lane.state = 'failed';
      if (lane.ip && source === 'P') pool.setExitMapping(port, null);
      delete lane.ip;
      const retry = setTimeout(() => {
        if (current()) start(source, port, Math.min(delay * 2, 30 * 60000));
      }, delay);
      retry.unref?.();
      lane.abort.signal.addEventListener('abort', () => clearTimeout(retry), { once: true });
      signal();
      wake();
    });
  }
  function savedUid(source, port) {
    return db.prepare(`SELECT a.account_uid FROM site_port p JOIN platform_account a ON a.id=p.gallery_account_id
      WHERE p.source=? AND p.port=?`).get(source, port)?.account_uid ?? null;
  }
  function link(source, port, uid, bind) {
    const account = db.prepare(`SELECT a.id, a.status FROM platform_account a
      JOIN gallery_account_health g ON g.account_id=a.id JOIN platform_credential c ON c.account_id=a.id
      WHERE a.platform=? AND a.account_uid=?`).get(source, uid);
    if (!account || (bind && account.status !== 'active')) throw notFound('account_not_found');
    if (bind) {
      const result = db.prepare(`INSERT INTO site_port(source,port,enabled,gallery_account_id) VALUES(?,?,1,?)
        ON CONFLICT(source,port) DO UPDATE SET gallery_account_id=excluded.gallery_account_id
        WHERE gallery_account_id IS NULL OR gallery_account_id=excluded.gallery_account_id`).run(source, port, account.id);
      if (!result.changes) throw conflict('port_account_occupied');
    } else if (!db.prepare(`UPDATE site_port SET gallery_account_id=NULL WHERE source=? AND port=? AND gallery_account_id=?`)
      .run(source, port, account.id).changes) throw conflict('port_account_changed');
    return bind ? { bound: true } : { loggedOut: true };
  }
  function edit({ source, port } = {}, enabled, bind) {
    if (!sources().includes(source) || !Number.isInteger(port) || port < (defaultsToDirect(source) ? 0 : 1) || port > 65535) throw badRequest('invalid_site_port');
    const fixed = defaults(source).includes(port);
    if (enabled && (list(source).includes(port) || (!fixed && (port === 7897 || accountSourceAtPort(port) ||
        rows.some(row => row.enabled && row.port === port))))) {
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
      if (!fixed) start(source, port);
      else changed(port).catch(console.error);
    } else {
      const lane = lanes.get(port);
      lanes.delete(port);
      lane?.abort.abort();
      if (source === 'P') pool.setExitMapping(port, null);
      if (port && port !== 7897) retirePortAgent(port);
      signal();
    }
    if (!enabled || !fixed) wake();
    return { source, port };
  }
  async function run(source, request, { onlyPort } = {}) {
    for (;;) {
      const ports = usable(source).filter(port => onlyPort == null || port === onlyPort);
      if (!ports.length) throw Object.assign(Error('no_eligible_port'), { outcome: 'no_eligible_port', listReached: false });
      const now = Date.now();
      const load = port => busy.get(port) ?? 0;
      const free = ports.filter(port => load(port) < LIMITS.AJAX_CONCURRENCY_PER_PORT);
      const available = free.filter(port => (cooldowns.get(port) ?? 0) <= now);
      if (!available.length) {
        await new Promise(resolve => {
          if (!free.length) return changes.add(resolve);
          const delay = Math.min(...free.map(port => cooldowns.get(port))) - now;
          const wake = () => { clearTimeout(timer); changes.delete(wake); resolve(); };
          const timer = setTimeout(wake, Math.min(delay, 2147483647));
          changes.add(wake);
        });
        continue;
      }
      const port = available.sort((left, right) =>
        Number(slowUntil.get(left) > now) - Number(slowUntil.get(right) > now) ||
        load(left) - load(right) ||
        (lastUsed.get(left) ?? 0) - (lastUsed.get(right) ?? 0))[0];
      lastUsed.set(port, ++turn);
      busy.set(port, load(port) + 1);
      try {
        const accountUid = savedUid(source, port);
        const route = port === 0 ? { kind: 'direct' } : { kind: 'port', port };
        const result = await request(accountUid ? { ...route, accountUid } : route);
        if (result?.outcome === 'http_429' || result?.status === 429) {
          const at = Date.now();
          const delay = parseRetryAfterMs(result.retryAfter ?? result.headers?.retryAfter, at) || 60000;
          const until = Math.max(cooldowns.get(port) ?? 0, at + delay);
          cooldowns.set(port, until);
          return { ...result, retryAfterMs: until - at };
        }
        if (result?.outcome === 'timeout' || result?.errorKind === 'timeout') {
          // [选择] 一个实测超时周期内优先健康口，全部繁忙仍可用此口。
          const end = Date.now();
          slowUntil.set(port, end + (end - now));
        }
        return result;
      } finally {
        if (load(port) === 1) busy.delete(port);
        else busy.set(port, load(port) - 1);
        signal();
      }
    }
  }
  return {
    list, accountSource, changed, run, sources, savedUid, link,
    add: (body, bind) => edit(body, true, bind), remove: body => edit(body, false),
    capacity: source => usable(source).length,
    pixiv: () => usable('P'),
    original: () => list('P').filter(port => defaults('P').includes(port)),
    owner: ip => [...lanes].find(([, lane]) => lane.ip === ip)?.[0],
    status: port => lanes.get(port)?.state,
    exit(port) {
      const lane = lanes.get(port);
      return lane?.ip ? { ip: lane.ip, at: lane.at } : null;
    },
    restore(signal) {
      for (const { source, port, enabled } of rows) {
        if (enabled && !defaults(source).includes(port) && sources().includes(source)) start(source, port);
      }
      signal.addEventListener('abort', () => {
        for (const lane of lanes.values()) lane.abort.abort();
        lanes.clear();
      }, { once: true });
    },
  };
}
