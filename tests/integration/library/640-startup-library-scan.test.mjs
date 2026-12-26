import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { setImmediate as flushEvents } from 'node:timers/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { startServer } from '../../helpers/server-contract.mjs';
import { A, B, libraryFixture, makeFolder } from './_fixture.js';

const cases = [
  { folder: 'pixiv-artist', source: 'P', first: '101 p0 pixiv-artist.jpg', later: '102 p0 pixiv-artist.jpg' },
  { folder: 'yande-artist', source: 'Y', first: 'yande.re 101 yande-artist.jpg', later: 'yande.re 102 yande-artist.jpg' },
  { folder: 'danbooru-artist', source: 'D', first: 'D_101 danbooru-artist.jpg', later: 'D_102 danbooru-artist.jpg' },
];

function seed(root) {
  for (const { folder, first, later } of cases) {
    makeFolder(root, folder, { [first]: A, [later]: B });
  }
}

function slowReadPreload() {
  const source = `
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    import { setTimeout as delay } from 'node:timers/promises';
    const target = process.env.R275_TEST_SLOW_IMAGE;
    const matches = (file) => file === target;
    const syncRead = fs.readFileSync;
    fs.readFileSync = function (file, ...args) {
      if (matches(file)) {
        console.log('[slow-read] started');
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 31_000);
        console.log('[slow-read] finished');
      }
      return syncRead.call(this, file, ...args);
    };
    const asyncRead = fs.promises.readFile;
    fs.promises.readFile = async function (file, ...args) {
      if (!matches(file)) return asyncRead.call(this, file, ...args);
      console.log('[slow-read] started');
      await delay(5_000);
      const bytes = await asyncRead.call(this, file, ...args);
      console.log('[slow-read] finished');
      return bytes;
    };
    syncBuiltinESMExports();
  `;
  return `--import=data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
}

function desktopLauncher(request) {
  const batch = fs.readFileSync(new URL('../../../启动R275.bat', import.meta.url), 'ascii');
  const source = batch.split(/\r?\n:launcher_js\r?\n/)[1];
  const require = createRequire(import.meta.url);
  const server = new EventEmitter();
  const runtime = { execPath: process.execPath, env: { ComSpec: 'cmd.exe' } };
  const opened = [];
  const errors = [];
  const deadlines = [];
  let elapsed = 0;
  server.kill = () => { server.killed = true; };
  const commands = {
    spawn: () => server,
    execFile(command, args, options, callback) {
      opened.push(args.at(-1));
      callback(null);
    },
  };
  const httpStub = {
    get(address, options, callback) {
      if (typeof options === 'function') {
        callback = options;
        options = {};
      }
      const req = new EventEmitter();
      const signal = options?.signal;
      let settled = false;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        req.emit('error', err);
      };
      if (signal?.aborted) {
        queueMicrotask(() => fail(signal.reason));
        return req;
      }
      signal?.addEventListener('abort', () => fail(signal.reason), { once: true });
      Promise.resolve()
        .then(() => request(address, { redirect: 'manual', signal }))
        .then((response) => {
          if (settled) return;
          const res = new EventEmitter();
          res.statusCode = response.status;
          res.resume = () => {};
          callback(res);
          return Promise.resolve(response.arrayBuffer ? response.arrayBuffer() : undefined).then(() => {
            if (!settled) {
              settled = true;
              res.emit('end');
            }
          });
        })
        .catch(fail);
      return req;
    },
  };
  runInNewContext(source, {
    require: name => name === 'node:child_process' ? commands : name === 'node:http' ? httpStub : require(name),
    process: runtime,
    console: { log() {}, error: (...parts) => errors.push(parts.join(' ')) },
    fetch: request,
    queueMicrotask,
    AbortController,
    AbortSignal: {
      any: signals => AbortSignal.any(signals),
      timeout(ms) {
        const controller = new AbortController();
        deadlines.push({ at: elapsed + ms, controller });
        return controller.signal;
      },
    },
  });
  async function advance(ms) {
    elapsed += ms;
    for (const { at, controller } of deadlines) {
      if (at <= elapsed) controller.abort(new DOMException('timeout', 'TimeoutError'));
    }
    await flushEvents();
  }
  return { server, runtime, opened, errors, advance };
}

test('640 desktop launcher waits through slow initialization and opens only after the homepage body', async () => {
  const url = 'http://127.0.0.1:43210/';
  const body = Promise.withResolvers();
  const requests = [];
  const { server, runtime, opened, errors, advance } = desktopLauncher(async (address, options) => {
    requests.push([address, options.redirect]);
    return { status: 200, arrayBuffer: () => body.promise };
  });
  await advance(95_000);
  assert.ok(!server.killed, errors.join('\n'));
  assert.deepEqual(requests, []);
  server.emit('message', url);
  await flushEvents();
  assert.deepEqual(requests, [[url, 'manual']]);
  assert.deepEqual(opened, []);
  body.resolve(new ArrayBuffer(0));
  await flushEvents();
  assert.deepEqual(opened, [url]);
  server.emit('exit', 0, null);
  assert.equal(runtime.exitCode, 0);
});

test('640 desktop launcher gives HTTP its full 30 seconds after IPC', async () => {
  const { server, runtime, opened, errors, advance } = desktopLauncher((url, { signal }) =>
    new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))));
  await advance(20_000);
  server.emit('message', 'http://127.0.0.1:43210/');
  await flushEvents();
  await advance(29_999);
  assert.ok(!server.killed, errors.join('\n'));
  await advance(1);
  assert.equal(server.killed, true);
  assert.equal(runtime.exitCode, 1);
  assert.match(errors.join('\n'), /30 seconds/);
  assert.deepEqual(opened, []);
});

test('640 desktop launcher rejects non-200 and preserves child failures before IPC', async () => {
  const failed = desktopLauncher(async () => ({ status: 503 }));
  failed.server.emit('message', 'http://127.0.0.1:43210/');
  await flushEvents();
  assert.equal(failed.server.killed, true);
  assert.equal(failed.runtime.exitCode, 1);
  assert.match(failed.errors.join('\n'), /HTTP 503/);
  assert.deepEqual(failed.opened, []);
  for (const [event, value, expected] of [['exit', 7, 7], ['error', new Error('spawn failed'), 1]]) {
    const child = desktopLauncher(assert.fail);
    child.server.emit(event, value);
    await child.advance(95_000);
    assert.equal(child.runtime.exitCode, expected);
    assert.ok(!child.server.killed);
    assert.deepEqual(child.opened, []);
  }
});

async function fetchPage(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
  assert.equal(response.status, 200, String(url));
  return response.text();
}

test('640 homepage and its static module respond while startup is reading an original', {
  skip: !fs.existsSync(new URL('../../../dist/web/index.html', import.meta.url)),
  concurrency: true,
}, async (t) => {
  await Promise.all([
    t.test('direct Node startup', (t) => checkSlowStartup(t, false)),
    t.test('Windows batch startup after launcher probe', { skip: process.platform !== 'win32' },
      (t) => checkSlowStartup(t, true)),
  ]);
});

async function checkSlowStartup(t, batch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-startup-'));
  const libraryRoot = path.join(dir, 'library');
  const { folder, first } = cases[0];
  const artistDir = makeFolder(libraryRoot, folder, { [first]: A });
  const main = fileURLToPath(new URL('../../../src/server/main.js', import.meta.url));
  const child = spawn(batch ? process.env.ComSpec : process.execPath,
    batch ? ['/d', '/c', 'call', '启动R275.bat'] : [main], {
      env: {
        ...process.env,
        R275_DATA_DIR: dir,
        R275_LIBRARY_ROOT: libraryRoot,
        R275_PORT: '0',
        R275_TEST_SLOW_IMAGE: path.join(artistDir, first),
        NODE_OPTIONS: [process.env.NODE_OPTIONS, slowReadPreload()].filter(Boolean).join(' '),
        // Keep npm's build shell real while replacing the launcher's browser dispatch.
        ...(batch && { ComSpec: path.join(dir, 'no-browser.exe'), npm_config_script_shell: process.env.ComSpec }),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exited = once(child, 'exit');
  let url;
  let launcherReady = !batch;
  let reading = false;
  let finished = false;
  let stderr = '';
  child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
  const lines = createInterface({ input: child.stdout });
  let db;
  t.after(async () => {
    try {
      if (child.exitCode === null && child.signalCode === null) {
        if (url) {
          const exit = await fetch(new URL('/api/exit', url), { method: 'POST', signal: AbortSignal.timeout(35_000) });
          await exit.arrayBuffer();
        } else {
          child.kill();
        }
      }
      await exited;
    } finally {
      db?.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 50 });
    }
  });

  const events = async (match, timeout) => {
    const deadline = Date.now() + timeout;
    while (!match() && child.exitCode === null && child.signalCode === null && Date.now() < deadline) await delay(20);
    assert.ok(match(), stderr);
  };
  lines.on('line', (line) => {
    url ??= line.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
    if (line.startsWith('[R275] Opening ')) launcherReady = true;
    if (line === '[slow-read] started') reading = true;
    if (line === '[slow-read] finished') finished = true;
  });
  // The batch path builds dist/web before it starts the server. Measure HTTP while the read is still pending.
  await events(() => url && launcherReady && reading, batch ? 60_000 : 8000);
  assert.equal(finished, false);
  const started = performance.now();
  const homepage = await fetchPage(url);
  const homepageMs = Math.round(performance.now() - started);
  assert.match(homepage, /<html/i);
  const asset = homepage.match(/<script\b[^>]*\bsrc="(\/assets\/[^"]+\.js)"/i)?.[1];
  assert.ok(asset, 'homepage must reference the built JavaScript module');
  const assetStarted = performance.now();
  assert.ok((await fetchPage(new URL(asset, url))).length > 0);
  const assetMs = Math.round(performance.now() - assetStarted);
  assert.equal(finished, false, 'both responses must finish during the slow original read');
  t.diagnostic(`GET / HTTP 200 ${homepageMs} ms, GET ${asset} HTTP 200 ${assetMs} ms during original read`);

  db = new DatabaseSync(path.join(dir, 'r275.db'));
  const countFiles = () => db.prepare('SELECT COUNT(*) AS cnt FROM local_file').get().cnt;
  assert.equal(countFiles(), 0);
  const stream = await fetch(new URL('/api/artist-panel/stream', url), { signal: AbortSignal.timeout(35_000) });
  assert.equal(stream.status, 200);
  const reader = stream.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    let frames = '';
    while (!frames.includes('event: panel-changed\ndata: {"reason":"library_rescan"}\n\n')) {
      const { value, done } = await reader.read();
      assert.equal(done, false, 'panel must be notified when the startup scan completes');
      frames += value;
    }
    assert.equal(finished, true);
    assert.equal(countFiles(), 1);
  } finally {
    await reader.cancel();
  }

  const exit = await fetch(new URL('/api/exit', url), { method: 'POST', signal: AbortSignal.timeout(4000) });
  assert.equal(exit.status, 200);
  assert.deepEqual(await exit.json(), { ok: true });
  assert.deepEqual(await exited, [0, null]);
}

test('640 real server startup imports disk artists and images without auto-selecting by default', async (t) => {
  const srv = await startServer(t, {
    prefix: 'r275-640-startup-',
    prepare: ({ libraryRoot }) => seed(libraryRoot),
  });
  const db = srv.openDb();
  const deadline = Date.now() + 10_000;
  while (db.prepare('SELECT COUNT(*) AS cnt FROM local_file').get().cnt < cases.length * 2 && Date.now() < deadline) {
    await delay(20);
  }
  assert.deepEqual(db.prepare('SELECT artist_id FROM artist_selection').all(), []);
  for (const { folder, first, later } of cases) {
    const artist = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get(folder);
    assert.ok(artist, `startup must import ${folder}`);
    const current = db.prepare("SELECT name FROM artist_name WHERE artist_id = ? AND kind = 'current' AND is_falsified = 0 ORDER BY id DESC LIMIT 1").get(artist.artist_id)?.name;
    assert.equal(current, folder);
    const files = db.prepare('SELECT rel_path FROM local_file WHERE artist_id = ? ORDER BY rel_path').all(artist.artist_id).map(({ rel_path }) => rel_path);
    assert.deepEqual(files, [`${folder}/${first}`, `${folder}/${later}`]);
  }
});

test('640 startup scan still imports and verifies presence when an entry disappears', async (t) => {
  const artist = 'a-moved';
  const original = '101 p0 a-moved.jpg';
  const survivingOriginal = '103 p0 a-moved.jpg';
  const laterArtist = 'z-untouched';
  const laterOriginal = '102 p0 z-untouched.jpg';
  const scenarios = [
    { name: 'artist directory disappears before enumeration', operation: 'readdir', removed: artist },
    { name: 'artist directory disappears before original read', operation: 'readFile', removed: artist },
    { name: 'subdirectory disappears before enumeration', operation: 'readdir', removed: `${artist}/group` },
    { name: 'single original disappears before read', operation: 'readFile', removed: `${artist}/${original}` },
  ];
  for (const { name, operation, removed } of scenarios) {
    await t.test(name, async (t) => {
      let move;
      const fsOps = {
        ...fs,
        promises: {
          ...fs.promises,
          async [operation](target, ...args) {
            move?.(target);
            return fs.promises[operation](target, ...args);
          },
        },
      };
      const { dir, libraryRoot, services } = libraryFixture(t, { fsOps });
      const { repo } = services;
      const folderRemoved = removed === artist;
      const imageDir = removed.endsWith('/group') ? removed : artist;
      const relPath = `${imageDir}/${original}`;
      const survivingPath = `${artist}/${survivingOriginal}`;
      makeFolder(libraryRoot, imageDir, { [original]: A });
      await services.rescan();
      const { artist_id: artistId } = repo.findFolderByRelPath(artist);
      assert.equal(repo.getFile(artistId, relPath).present, 1);
      makeFolder(libraryRoot, laterArtist, { [laterOriginal]: B });
      if (!folderRemoved) makeFolder(libraryRoot, artist, { [survivingOriginal]: B });

      const targetPath = path.join(libraryRoot, operation === 'readFile' ? relPath : removed);
      if (operation === 'readFile') fs.appendFileSync(targetPath, 'changed');
      move = (target) => {
        if (target !== targetPath) return;
        move = undefined;
        fs.renameSync(path.join(libraryRoot, removed), path.join(dir, 'moved-entry'));
      };
      const result = await services.verifyAtStartup();
      assert.ok(fs.existsSync(path.join(dir, 'moved-entry')), 'entry was moved during startup scan');
      assert.ok(result, 'startup scan completed without swallowing an error');
      assert.deepEqual(result.scan.added, [laterArtist]);
      assert.deepEqual(result.scan.removedFolders, folderRemoved ? [artist] : []);
      const laterId = repo.findFolderByRelPath(laterArtist).artist_id;
      assert.equal(repo.getFile(laterId, `${laterArtist}/${laterOriginal}`).present, 1);
      if (folderRemoved) {
        assert.equal(repo.getFolder(artistId), null);
        assert.equal(repo.getFile(artistId, relPath), null);
      } else {
        assert.deepEqual(result.presence.updates, [{ relPath, present: false }]);
        assert.equal(repo.getFile(artistId, relPath).present, 0);
        assert.equal(repo.getFile(artistId, survivingPath).present, 1);
      }
    });
  }
});

test('640 PID, YID and DID lookups stop at the first verified folder match', async (t) => {
  const { libraryRoot, services, identityRepo } = libraryFixture(t);
  seed(libraryRoot);
  await services.rescan();
  const requests = [];
  const job = createStartupArtistRename({
    identityRepo,
    library: services,
    exists: async ({ name }) => ({ verdict: 'present', name }),
    resolveNames: async ({ source, workId }) => {
      requests.push([source, workId]);
      const { folder } = cases.find((item) => item.source === source);
      return source === 'P'
        ? { ok: true, uid: '42', observation: { verdict: 'present', name: folder } }
        : { ok: true, names: [{ source, name: folder }] };
    },
  });

  assert.deepEqual(await job.run(), { renamed: 0, skipped: [] });
  assert.deepEqual(requests.sort(), [['D', '101'], ['P', '101'], ['Y', '101']]);
});

test('640 an earlier nonmatch does not suppress a later verified folder match', async (t) => {
  const { libraryRoot, services, identityRepo } = libraryFixture(t);
  makeFolder(libraryRoot, 'correct-artist', {
    '101 p0 correct-artist.jpg': A,
    '102 p0 correct-artist.jpg': B,
    'D_103 correct-artist.jpg': A,
  });
  await services.rescan();
  const requests = [];
  const danbooru = [];
  const job = createStartupArtistRename({
    identityRepo,
    library: services,
    exists: async ({ name }) => ({ verdict: 'present', name }),
    resolveNames: async ({ source, workId }) => {
      if (source === 'D') {
        danbooru.push(workId);
        return { ok: true, names: [{ source, name: 'correct-artist' }] };
      }
      requests.push(workId);
      return {
        ok: true,
        uid: workId,
        observation: { verdict: 'present', name: workId === '101' ? 'other-artist' : 'correct-artist' },
      };
    },
  });

  assert.deepEqual(await job.run(), { renamed: 0, skipped: [] });
  assert.deepEqual(requests, ['101', '102']);
  assert.deepEqual(danbooru, ['103']);
});
