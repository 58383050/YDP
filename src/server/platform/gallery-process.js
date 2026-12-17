import { createHash } from 'node:crypto';
import { requestClock } from './request-lanes.js';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const worker = fileURLToPath(new URL('./gallery-worker.py', import.meta.url));

// @state-holder gallery-transport — Python leases by route and credentials.
const sessions = new Set();
const idleCapacity = 24;
const catalogDeadline = 420000;

export function retireGalleryProxy(proxy) {
  for (const session of sessions) {
    if (session.proxy === proxy) retire(session);
  }
}

export async function galleryResponse(platform, url, options) {
  const query = { ...options, transport: true, platform, url };
  const [result] = await Array.fromAsync(extractGallery(query));
  const { status, headers, body, sessionAccountUid } = result;
  const response = new Response([204, 205, 304].includes(status) ? null : Buffer.from(body, 'base64'), { status, headers });
  return {
    url: result.url, status, sessionAccountUid, ok: response.ok, headers: response.headers,
    body: response.body, text: () => response.text(), arrayBuffer: () => response.arrayBuffer(),
  };
}

function openWorker(python, key, proxy) {
  const child = spawn(python, ['-B', '-u', worker, ...(key ? ['--session'] : [])], {
    windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
  });
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  const closed = new Promise(resolve => {
    child.once('error', () => resolve(-1));
    child.once('close', resolve);
  });
  const session = { child, key, proxy, closed, retireAt: Date.now() + catalogDeadline, iterator: lines[Symbol.asyncIterator]() };
  if (key) sessions.add(session);
  child.stdin.on('error', () => child.kill());
  closed.then(() => {
    clearTimeout(session.expiry);
    sessions.delete(session);
    lines.close();
  });
  return session;
}

function lease(query) {
  const python = process.env.R275_PYTHON || 'python';
  if (query.verify) return openWorker(python);
  const key = createHash('sha256').update(JSON.stringify([
    python, process.env.R275_GALLERY_CONFIG, query.transport, query.platform, query.binary,
    query.proxy === undefined ? 'environment' : query.proxy, query.headers, query.auth, new URL(query.url).origin,
  ])).digest('hex');
  for (const session of sessions) {
    if (!session.expiry || session.child.exitCode !== null) continue;
    if (session.key !== key) continue;
    if (session.retireAt <= Date.now()) {
      retire(session);
      continue;
    }
    clearTimeout(session.expiry);
    session.expiry = null;
    for (const handle of [session.child, session.child.stdin, session.child.stdout]) handle.ref();
    return session;
  }
  return openWorker(python, key, query.proxy);
}

function retire(session) {
  sessions.delete(session);
  if (session.expiry) {
    clearTimeout(session.expiry);
    session.child.stdin.end();
  }
}

export async function* extractGallery(query, { recorder, port } = {}) {
  let token;
  function finishRequest(response) {
    if (token == null) return;
    recorder.done(token, response);
    token = undefined;
  }
  const clock = requestClock(query);
  const coordinator = clock.worker();
  let session;
  let completed = false;
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    coordinator.close();
    session?.child.kill();
  }, query.transport ? query.timeoutMs : catalogDeadline);
  try {
    if (!query.transport) await coordinator.prepare();
    session = lease(query);
    const { child, key, closed, iterator } = session;
    const input = JSON.stringify(query) + '\n';
    child.stdin.write(input);
    for (;;) {
      const line = await iterator.next();
      if (expired) throw Object.assign(Error('gallery_incomplete'), { outcome: 'timeout' });
      if (line.done) break;
      if (completed) throw new Error('gallery_trailing_data');
      const row = JSON.parse(line.value);
      if (row === null) {
        completed = true;
        if (key) return;
      } else if (row._requestStart) {
        finishRequest(null);
        await coordinator.permit();
        token = recorder?.attempt(port ?? 0);
        child.stdin.write('null\n');
      } else if (row._rule34Lookup !== undefined) {
        const type = await coordinator.lookup(row._rule34Lookup);
        child.stdin.write(JSON.stringify(type) + '\n');
      } else if (Object.hasOwn(row, '_rule34Type')) {
        coordinator.finish(row._rule34Type);
      } else if (Object.hasOwn(row, '_requestStatus')) {
        finishRequest({ status: row._requestStatus, headers: { retryAfter: row.retryAfter } });
        if (row._requestStatus === 429) clock.cool(row.retryAfter);
      } else if (Object.hasOwn(row, '_retryAfter')) {
        if (query.platform === 'BILIBILI') clock.cool(row._retryAfter);
        throw Object.assign(new Error('gallery_incomplete'), { outcome: 'http_429', retryAfter: row._retryAfter });
      } else yield row;
    }
    const code = await closed;
    if (code === -1 || code === 26) {
      throw Object.assign(new Error('gallery_unavailable'), { outcome: 'gallery_unavailable' });
    }
    if (code !== 0 || !completed) {
      const outcome = ({ 27: 'connection', 28: 'timeout', 29: 'http_429', 30: 'auth_invalid' })[code];
      throw Object.assign(new Error('gallery_incomplete'), { outcome: outcome ?? 'read_failed' });
    }
  } finally {
    finishRequest(null);
    coordinator.close();
    clearTimeout(timer);
    if (session) await releaseWorker(session, completed && !expired);
  }
}

async function releaseWorker(session, reusable) {
  const { child, closed } = session;
  const remaining = session.retireAt - Date.now();
  if (reusable && remaining > 0 && sessions.has(session) && child.exitCode === null) {
    // [选择] 仅空闲会话按归还顺序淘汰，活跃请求不消耗空闲预算。
    const idle = [...sessions].filter(item => item.expiry);
    if (idle.length >= idleCapacity) retire(idle[0]);
    sessions.delete(session);
    sessions.add(session);
    session.expiry = setTimeout(retire, Math.min(60000, remaining), session).unref();
    for (const handle of [child, child.stdin, child.stdout]) handle.unref();
  } else {
    sessions.delete(session);
    if (child.exitCode === null) child.kill();
    await closed;
  }
}
