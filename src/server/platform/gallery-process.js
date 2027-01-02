import { createHash } from 'node:crypto';
import { proxyEndpoint, requestClock } from './request-lanes.js';
import { rankOf } from './port-arbitration.js';
import { spawn } from 'node:child_process';
import { galleryFrames } from './gallery-frames.js';
import { fileURLToPath } from 'node:url';

const worker = fileURLToPath(new URL('./gallery-worker.py', import.meta.url));

// @state-holder gallery-transport — Python leases by route and credentials.
const pools = new Map();

function workerPool({ platform, proxy, verify }) {
  const endpoint = proxyEndpoint(proxy);
  const id = JSON.stringify([platform, endpoint, Boolean(verify)]);
  let pool = pools.get(id);
  if (!pool) {
    const backgroundLimit = verify || platform === 'DEVIANTART' ? 2 : 6;
    const capacity = backgroundLimit + (verify ? 0 : 2);
    pool = { id, endpoint, capacity, backgroundLimit, sessions: new Set(), waiting: new Set() };
    pools.set(id, pool);
  }
  return pool;
}

const queueLimit = 64;
process.once('exit', () => {
  for (const pool of pools.values()) {
    for (const { child } of pool.sessions) child.kill();
  }
});
const idleCapacity = 4;
const workerMaxAge = 420000;
const catalogIdleTimeout = 180000;

export function retireGalleryProxy(proxy) {
  const endpoint = proxyEndpoint(proxy);
  for (const pool of pools.values()) {
    if (pool.endpoint !== endpoint) continue;
    for (const session of pool.sessions) retire(session);
  }
}

export async function galleryResponse(platform, url, options, observation) {
  const query = { ...options, transport: true, platform, url };
  const [result] = await Array.fromAsync(extractGallery(query, observation));
  const { status, headers, body, sessionAccountUid } = result;
  const response = new Response([204, 205, 304].includes(status) ? null : body, { status, headers });
  return {
    url: result.url, status, sessionAccountUid, ok: response.ok, headers: response.headers,
    body: response.body, text: () => response.text(), arrayBuffer: () => response.arrayBuffer(),
  };
}

function openWorker(pool, python, key) {
  const child = spawn(python, ['-B', '-u', worker, '--session', String(process.pid)], {
    windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
  });
  const closed = new Promise(resolve => {
    child.once('error', () => resolve(-1));
    child.once('close', resolve);
  });
  const session = {
    pool, child, key, closed,
    retireAt: Date.now() + workerMaxAge, iterator: galleryFrames(child.stdout),
  };
  pool.sessions.add(session);
  child.stdin.on('error', () => child.kill());
  closed.then(() => {
    clearTimeout(session.expiry);
    pool.sessions.delete(session);
    dispatch(pool);
  });
  return session;
}

function lease(query, route, cancellation) {
  const python = process.env.R275_PYTHON || 'python';
  const key = createHash('sha256').update(JSON.stringify([
    python, process.env.R275_GALLERY_CONFIG, query.headers, query.auth,
    Boolean(query.transport),
  ])).digest('hex');
  const pool = workerPool(query);
  const { waiting } = pool;
  const lane = query.verify ? null : query.transport ? 'http' : 'catalog';
  const job = { ...Promise.withResolvers(), python, key, route, lane };
  const backlog = [...waiting].filter(item => item.lane === lane);
  if (backlog.length >= queueLimit) {
    const last = backlog.findLast(item => rankOf(item.route?.tier) > rankOf(route?.tier));
    if (!last) throw Object.assign(Error('gallery_busy'), { outcome: 'gallery_unavailable' });
    waiting.delete(last);
    last.reject(Object.assign(Error('gallery_busy'), { outcome: 'gallery_unavailable' }));
  }
  cancellation.cancel = () => {
    if (waiting.delete(job)) job.reject(Object.assign(Error('gallery_incomplete'), { outcome: 'gallery_unavailable' }));
  };
  waiting.add(job);
  dispatch(pool);
  return job.promise;
}

function dispatch(pool) {
  const { sessions, waiting, capacity } = pool;
  while (waiting.size) {
    let backgroundCount = 0;
    for (const session of sessions) {
      if (!session.expiry && !session.closing && session.background) backgroundCount++;
    }
    let job;
    let best = Infinity;
    for (const candidate of waiting) {
      const rank = rankOf(candidate.route?.tier);
      if (rank >= best) continue;
      if (rank > rankOf('preview') && backgroundCount >= pool.backgroundLimit) continue;
      best = rank;
      job = candidate;
    }
    if (!job) return;
    const idle = [...sessions].filter(item => item.expiry);
    let session = idle.find(item => item.key === job.key && item.retireAt > Date.now()
      && item.child.exitCode === null && item.child.signalCode == null && !item.child.killed);
    if (!session && sessions.size >= capacity) {
      if (idle.length && ![...sessions].some(item => item.closing)) retire(idle[0]);
      return;
    }
    waiting.delete(job);
    if (session) {
      clearTimeout(session.expiry);
      session.expiry = null;
      for (const handle of [session.child, session.child.stdin, session.child.stdout]) handle.ref();
    } else {
      try {
        session = openWorker(pool, job.python, job.key);
      } catch (error) {
        job.reject(error);
        continue;
      }
    }
    session.background = best > rankOf('preview');
    job.resolve(session);
  }
  if (!sessions.size) pools.delete(pool.id);
}

function retire(session) {
  session.retired = true;
  if (session.expiry) {
    clearTimeout(session.expiry);
    session.expiry = null;
    session.closing = true;
    session.child.ref();
    session.child.kill();
  }
}

export async function* extractGallery(query, route) {
  const { recorder, port, signal } = route ?? {};
  let token;
  function finishRequest(response) {
    if (token == null) return;
    recorder.done(token, response);
    token = undefined;
  }
  const clock = requestClock(query);
  const coordinator = clock.worker(route);
  let session;
  let completed = false;
  let expired = false;
  const cancellation = {};
  const timeoutMs = query.transport ? (query.timeoutMs ?? catalogIdleTimeout) : catalogIdleTimeout;
  let timer;
  const onTimeout = () => {
    expired = true;
    cancellation.cancel?.();
    coordinator.close();
    session?.child.kill();
  };
  if (signal?.aborted) throw Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' });
  signal?.addEventListener('abort', onTimeout, { once: true });
  const resetTimer = (duration = timeoutMs) => {
    if (expired) return;
    clearTimeout(timer);
    timer = setTimeout(onTimeout, duration);
  };
  resetTimer();
  try {
    if (!query.transport) {
      await coordinator.prepare();
      if (expired) throw Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' });
      if (!query.verify) resetTimer();
    }
    session = await lease(query, route, cancellation);
    if (expired) throw Object.assign(Error('gallery_incomplete'), { outcome: 'gallery_unavailable' });
    // Queueing is bounded separately from the worker's first response.
    if (!query.transport) resetTimer(query.verify ? 15000 : catalogIdleTimeout);
    const { child, closed, iterator } = session;
    const input = JSON.stringify(query) + '\n';
    child.stdin.write(input);
    for (;;) {
      const line = await iterator.next();
      if (expired) throw Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' });
      if (line.done) break;
      if (!query.transport && !query.verify) resetTimer();
      const row = line.value;
      if (row === null) {
        completed = true;
        return;
      } else if (row._requestStart) {
        finishRequest(null);
        await coordinator.permit();
        if (expired) throw Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' });
        if (!query.transport && !query.verify) resetTimer();
        token = recorder?.attempt(port ?? 0);
        child.stdin.write('null\n');
      } else if (row._rule34Lookup !== undefined) {
        const type = await coordinator.lookup(row._rule34Lookup);
        child.stdin.write(JSON.stringify(type) + '\n');
      } else if (Object.hasOwn(row, '_rule34Type')) {
        coordinator.finish(row._rule34Type);
      } else if (Object.hasOwn(row, '_requestStatus')) {
        finishRequest({ status: row._requestStatus, headers: { retryAfter: row.retryAfter } });
        route?.onProgress?.();
        if (row._requestStatus === 429) clock.cool(row.retryAfter);
      } else if (Object.hasOwn(row, '_retryAfter')) {
        // 消费 Bilibili 等控制帧中的退避时长并冷却 requestClock，不能把它当成作品行 yield 给上游。
        clock.cool(row._retryAfter);
      } else if (row?._workerError) {
        // worker 返回 http_429（含非 429 HTTP 状态的风控限流）时同步冷却本端口时钟，防止继续高频重试。
        if (row._workerError.outcome === 'http_429') clock.cool(row._workerError.retryAfter);
        throw Object.assign(new Error(row._workerError.message || 'gallery_worker_error'), {
          outcome: row._workerError.outcome, workerCode: row._workerError.code,
          retryAfter: row._workerError.retryAfter, status: row._workerError.status,
        });
      } else yield row;
    }
    const code = await closed;
    if (code === -1 || code === 26) {
      throw Object.assign(new Error('gallery_unavailable'), { outcome: 'gallery_unavailable' });
    }
    const outcome = ({ 27: 'connection', 28: 'timeout', 29: 'http_429', 30: 'auth_invalid' })[code];
    throw Object.assign(new Error('gallery_incomplete'), { outcome: outcome ?? 'read_failed' });
  } finally {
    signal?.removeEventListener('abort', onTimeout);
    coordinator.close();
    clearTimeout(timer);
    // Bluesky authenticate() caches its token for an hour inside the interpreter.
    const cachedLogin = query.verify && query.platform === 'BLUESKY';
    try {
      finishRequest(null);
    } finally {
      if (session) await releaseWorker(session, completed && !expired && !cachedLogin);
    }
  }
}

async function releaseWorker(session, reusable) {
  const { child, closed, pool } = session;
  const { sessions } = pool;
  const remaining = session.retireAt - Date.now();
  const alive = child.exitCode === null && child.signalCode == null && !child.killed;
  if (reusable && remaining > 0 && !session.retired && sessions.has(session) && alive) {
    // [选择] 仅空闲会话按归还顺序淘汰，活跃请求不消耗空闲预算。
    const idle = [...sessions].filter(item => item.expiry);
    if (idle.length >= idleCapacity) retire(idle[0]);
    sessions.delete(session);
    sessions.add(session);
    session.expiry = setTimeout(retire, Math.min(60000, remaining), session).unref();
    for (const handle of [child, child.stdin, child.stdout]) handle.unref();
    dispatch(pool);
  } else {
    session.closing = true;
    if (alive) child.kill();
    await closed;
  }
}
