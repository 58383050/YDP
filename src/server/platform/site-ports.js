import { withTransaction } from '../db.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { accountSourceAtPort, auxiliaryEgressOf } from './egress-ports.js';
import { firstPartySources } from './firstparty.js';
import { LIMITS } from './limits.js';
import { retirePortAgent } from './http-get.js';
import { createPriorityResolver } from './priority.js';

function defaults(source) {
  return source === 'P' ? LIMITS.PORT_CANDIDATES : [auxiliaryEgressOf(source)?.port ?? 7897];
}

export function createSitePorts({ db, credentials, wake, qualify, pool, launch, unbind }) {
  const rows = db.prepare('SELECT * FROM site_port').all();
  const { availableSources } = createPriorityResolver(db);
  const lanes = new Map();
  const changes = new Set();
  const busy = new Map();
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
  function start(source, port) {
    const lane = { source, abort: new AbortController(), state: 'probing' };
    lanes.set(port, lane);
    const current = () => lanes.get(port) === lane;
    const occupied = ip => pool.exitOwner(ip, port) != null;
    launch({ source, port, signal: lane.abort.signal, occupied,
      reserved: () => [...new Set(sources().flatMap(site => list(site).filter(value => defaults(site).includes(value))))],
      ready(ip) {
        if (!current() || occupied(ip)) return false;
        lane.ip = ip;
        lane.at = Date.now();
        lane.state = 'ready';
        changed(port).catch(console.error);
        return true;
      },
    }).catch(() => {
      if (!current()) return;
      lane.state = 'failed';
      if (lane.ip && source === 'P') pool.setExitMapping(port, null);
      delete lane.ip;
      signal();
      wake();
    });
  }
  function edit({ source, port } = {}, enabled) {
    if (!sources().includes(source) || !Number.isInteger(port) || port < 1 || port > 65535) throw badRequest('invalid_site_port');
    const fixed = defaults(source).includes(port);
    if (enabled && (list(source).includes(port) || (!fixed && (port === 7897 || accountSourceAtPort(port) ||
        rows.some(row => row.enabled && row.port === port))))) {
      throw conflict('port_occupied');
    }
    if (!enabled && !list(source).includes(port)) throw notFound('site_port_not_found');
    const row = { source, port, enabled: Number(enabled) };
    withTransaction(db, () => {
      db.prepare('INSERT OR REPLACE INTO site_port(source,port,enabled) VALUES(?,?,?)').run(source, port, row.enabled);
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
      if (port !== 7897) retirePortAgent(port);
      signal();
    }
    if (!enabled || !fixed) wake();
    return { source, port };
  }
  async function run(source, request) {
    for (;;) {
      const ports = usable(source);
      if (!ports.length) throw Object.assign(Error('no_eligible_port'), { outcome: 'no_eligible_port', listReached: false });
      const load = port => busy.get(`${source}:${port}`) ?? 0;
      const port = ports.sort((left, right) => load(left) - load(right))[0];
      if (load(port) >= LIMITS.AJAX_CONCURRENCY_PER_PORT) {
        await new Promise(resolve => changes.add(resolve));
        continue;
      }
      const key = `${source}:${port}`;
      busy.set(key, load(port) + 1);
      try {
        return await request({ kind: 'port', port });
      } finally {
        if (load(port) === 1) busy.delete(key);
        else busy.set(key, load(port) - 1);
        signal();
      }
    }
  }
  return {
    list, accountSource, changed, run, sources,
    add: body => edit(body, true), remove: body => edit(body, false),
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
