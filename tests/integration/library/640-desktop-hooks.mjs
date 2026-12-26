import { isMainThread, BroadcastChannel, workerData, setEnvironmentData, getEnvironmentData } from 'node:worker_threads';
import { DatabaseSync } from 'node:sqlite';
import { registerHooks } from 'node:module';
import fs from 'node:fs';
if (isMainThread) {
  registerHooks({ resolve(specifier, context, next) {
    const parent = context.parentURL ?? '';
    if (parent.endsWith('/wiring/platform-clients.js') &&
        (specifier.endsWith('/gallery-process.js') || specifier.endsWith('/http-get.js'))) {
      return { shortCircuit: true, url: import.meta.url };
    }
    if ((parent.endsWith('/download/transfer.js') || parent.endsWith('/cover/fetcher.js')) &&
        specifier.endsWith('/http-get.js')) {
      return { shortCircuit: true, url: import.meta.url };
    }
    return next(specifier, context);
  } });
  const rename = fs.renameSync;
  fs.renameSync = (from, to) => {
    rename(from, to);
    if (to.endsWith('.png')) process.send({ saved: to, beforeCheckRelease: Atomics.load(gate, 0) === 0 });
  };
  const gate = new Int32Array(new SharedArrayBuffer(4));
  setEnvironmentData('gate', gate);
  const channel = new BroadcastChannel('check');
  channel.onmessage = () => process.send('waiting');
  process.once('message', () => { Atomics.store(gate, 0, 1); Atomics.notify(gate, 0); channel.close(); });
} else if (workerData?.quickCheckFile) {
  const prepare = DatabaseSync.prototype.prepare;
  DatabaseSync.prototype.prepare = function(sql) {
    if (sql === 'PRAGMA quick_check') {
      const channel = new BroadcastChannel('check');
      channel.postMessage('ready');
      channel.close();
      Atomics.wait(getEnvironmentData('gate'), 0, 0);
    }
    return prepare.call(this, sql);
  };
}

// 只在测试库检查放行后提供可核实的 Y 署名，启动期间不得外连真实站点。
export async function galleryGet(raw) {
  const url = new URL(raw);
  const id = Number(url.searchParams.get('tags')?.slice(3));
  const ready = Atomics.load(getEnvironmentData('gate'), 0) === 1;
  const body = ready && url.pathname === '/post.json' && id
    ? { posts: [{ id, tags: 'Reader' }], tags: { Reader: 'artist' } } : [];
  return { ok: true, status: 200, headers: {}, body: JSON.stringify(body) };
}

export async function* extractGallery({ url }) {
  const id = Number(new URL(url).searchParams.get('tags').slice(3));
  yield { id, file_url: 'https://yande.re/image/' + id + '.png',
    preview_url: 'https://yande.re/preview/' + id + '.png', width: 1700, height: 800 };
}

export async function httpGet(url, { onChunk }) {
  const body = fs.readFileSync(process.env.R275_DATA_DIR + '/original.png');
  await onChunk?.(body, body.length);
  return { ok: true, status: 200, headers: { contentType: 'image/png' }, body, contentLength: body.length };
}

export { httpGet as httpStream };
