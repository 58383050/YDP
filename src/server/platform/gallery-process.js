import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const worker = fileURLToPath(new URL('./gallery-worker.py', import.meta.url));

export async function galleryResponse(platform, url, options) {
  const [result] = await Array.fromAsync(extractGallery({ ...options, transport: true, platform, url }));
  const { status, headers, body, sessionAccountUid } = result;
  const response = new Response([204, 205, 304].includes(status) ? null : Buffer.from(body, 'base64'), { status, headers });
  return {
    url: result.url, status, sessionAccountUid, ok: response.ok, headers: response.headers,
    body: response.body, text: () => response.text(), arrayBuffer: () => response.arrayBuffer(),
  };
}

export async function* extractGallery(query) {
  const child = spawn(process.env.R275_PYTHON || 'python', ['-B', '-u', worker], {
    windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
  });
  const closed = new Promise(resolve => {
    child.once('error', () => resolve(-1));
    child.once('close', resolve);
  });
  child.stdin.on('error', () => child.kill());
  child.stdin.end(JSON.stringify(query));
  let completed = false;
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    child.kill();
  }, query.transport ? query.timeoutMs : 420000);
  try {
    for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
      timer.refresh();
      if (completed) throw new Error('gallery_trailing_data');
      const row = JSON.parse(line);
      if (row === null) completed = true;
      else yield row;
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
    clearTimeout(timer);
    if (child.exitCode === null) child.kill();
    await closed;
  }
}
