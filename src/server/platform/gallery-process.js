import { createHash } from 'node:crypto';
import { LIMITS } from './limits.js';
import { createRule34Requests } from './rule34-requests.js';
import { createSiteQueue } from './site-queue.js';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const worker = fileURLToPath(new URL('./gallery-worker.py', import.meta.url));

// @state-holder gallery-transport — Python leases by route and credentials, shared R34 pacing and tag lookups.
const sessions = new Set();
const rule34 = createRule34Requests();
const capacity = LIMITS.PORT_CANDIDATES.length * LIMITS.AJAX_CONCURRENCY_PER_PORT;
const schedule = createSiteQueue(capacity);

export function retireGalleryProxy(proxy) {
  for (const session of sessions) {
    if (session.proxy === proxy) retire(session);
  }
}

export async function galleryResponse(platform, url, options) {
  const query = { ...options, transport: true, platform, url };
  const deadline = Date.now() + options.timeoutMs;
  const execute = () => {
    query.timeoutMs = deadline - Date.now();
    if (query.timeoutMs <= 0) throw Object.assign(new Error('gallery_incomplete'), { outcome: 'timeout' });
    return Array.fromAsync(extractGallery(query));
  };
  const [result] = await (platform === 'P' && !options.binary ? schedule('P', execute) : execute());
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
  const session = { child, key, proxy, closed, iterator: lines[Symbol.asyncIterator]() };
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

export async function* extractGallery(query) {
  const session = lease(query);
  const { child, key, closed, iterator } = session;
  let coordinator;
  let completed = false;
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    coordinator?.close();
    child.kill();
  }, query.transport ? query.timeoutMs : 420000);
  try {
    const input = JSON.stringify(query) + '\n';
    if (key || query.platform === 'R34') child.stdin.write(input);
    else child.stdin.end(input);
    for (;;) {
      const line = await iterator.next();
      if (line.done) break;
      if (completed) throw new Error('gallery_trailing_data');
      const row = JSON.parse(line.value);
      if (row === null) {
        completed = true;
        if (key) return;
      } else if (row._rule34Interval !== undefined) {
        coordinator ??= rule34.worker();
        await coordinator.permit(row._rule34Interval);
        if (!query.transport) timer.refresh();
        child.stdin.write('null\n');
      } else if (row._rule34Lookup !== undefined) {
        const type = await coordinator.lookup(row._rule34Lookup);
        child.stdin.write(JSON.stringify(type) + '\n');
      } else if (Object.hasOwn(row, '_rule34Type')) {
        coordinator.finish(row._rule34Type);
      } else if (Object.hasOwn(row, '_rule34Cooldown')) {
        rule34.cool(row._rule34Cooldown);
      } else if (Object.hasOwn(row, '_retryAfter')) {
        throw Object.assign(new Error('gallery_incomplete'), { outcome: 'http_429', retryAfter: row._retryAfter });
      } else yield row;
    }
    const code = await closed;
    if (code === -1 || code === 26) {
      throw Object.assign(new Error('gallery_unavailable'), { outcome: 'gallery_unavailable' });
    }
    if (code !== 0 || !completed) {
      const outcome = expired ? 'timeout' : ({ 27: 'connection', 28: 'timeout', 29: 'http_429', 30: 'auth_invalid' })[code];
      throw Object.assign(new Error('gallery_incomplete'), { outcome: outcome ?? 'read_failed' });
    }
  } finally {
    coordinator?.close();
    clearTimeout(timer);
    if (completed && !expired && sessions.has(session) && child.exitCode === null) {
      // [选择] 仅空闲会话按归还顺序淘汰，活跃请求不消耗空闲预算。
      const idle = [...sessions].filter(item => item.expiry);
      if (idle.length >= capacity) retire(idle[0]);
      sessions.delete(session);
      sessions.add(session);
      session.expiry = setTimeout(retire, 60000, session).unref();
      for (const handle of [child, child.stdin, child.stdout]) handle.unref();
    } else {
      sessions.delete(session);
      if (child.exitCode === null) child.kill();
      await closed;
    }
  }
}
