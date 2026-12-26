import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { REPO_ROOT, startMockHttp, startServer } from '../../helpers/server-contract.mjs';
import { seedReading } from '../library/640-scale-fixture.mjs';

const shell = path.join(REPO_ROOT, 'dist/desktop/r275-desktop.exe');
const skip = process.platform !== 'win32' || !fs.existsSync(shell);
if (process.env.R275_REQUIRE_DESKTOP) assert.ok(!skip, 'build the Windows desktop package first');
const options = { skip, timeout: 60000 };

function launch(t, executable, args, dataDir, env = {}) {
  const child = spawn(executable, args, {
    cwd: REPO_ROOT, windowsHide: true,
    env: {
      ...process.env, R275_DATA_DIR: dataDir, R275_PORT: '0',
      R275_LIBRARY_ROOT: path.join(dataDir, 'library'), R275_PLATFORM_BASE_URL: 'http://127.0.0.1:1',
      WEBVIEW2_USER_DATA_FOLDER: path.join(dataDir, 'webview'),
      ...env,
    },
  });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8').on('data', chunk => { output += chunk; });
  }
  const closed = once(child, 'close').then(([code]) => code);
  t.after(async () => {
    if (!child.stdin.writableEnded) child.stdin.end();
    if (child.exitCode === null) child.kill();
    await closed;
    fs.rmSync(dataDir, { recursive: true, force: true, maxRetries: 20 });
  });
  return { child, closed, output: () => output };
}

const temporary = () => fs.mkdtempSync(path.join(os.tmpdir(), 'r275 desktop-'));

test('823/1105 closing a desktop event stream leaves the gallery running until explicit S12', async t => {
  const app = await startServer(t, { args: ['--desktop'], env: { R275_PORT: '0' } });
  assert.equal(app.announcedUrl, 'http://127.0.0.1:' + app.port + '/');
  const stream = await app.openSse();
  stream.close();
  const page = await app.request('GET', '/api/waterfall');
  assert.equal(page.status, 200);
  assert.equal(page.body.page, 1);
  const exit = await app.request('POST', '/api/exit');
  assert.equal(exit.status, 200);
  assert.deepEqual(exit.body, { ok: true });
  assert.equal((await app.exited).code, 0);
});

test('desktop rejects remote, credentialed and non-home launch URLs before navigation', options, async t => {
  const sink = await startMockHttp(t, (_, res) => res.end());
  for (const url of ['https://example.invalid/', 'http://127.0.0.1@localhost:' + sink.port + '/',
    'http://user@127.0.0.1:' + sink.port + '/', sink.baseUrl + '/api/exit']) {
    const app = launch(t, shell, [url], temporary());
    assert.equal(await app.closed, 2, app.output());
  }
});

test('WebView2 renders the supplied loopback home, blocks cross-origin navigation and exits on owner EOF',
  options, async t => {
    const rendered = Promise.withResolvers();
    // WebView2 may begin the HTTP request before NavigationStarting is
    // cancelled. Distinguish that from committing a foreign document.
    const other = await startMockHttp(t, (req, res) => {
      if (req.url === '/committed') rendered.resolve('foreign document');
      res.setHeader('content-type', 'text/html');
      res.end("<script>fetch('/committed')</script>");
    });
    const page = await startMockHttp(t, (req, res) => {
      if (req.url === '/') {
        res.setHeader('content-type', 'text/html');
        res.end(`<script>
          location.assign("${other.baseUrl}/away");
          setTimeout(() => location.assign('/retained'), 750);
        </script>`);
      } else if (req.url === '/retained') {
        res.setHeader('content-type', 'text/html');
        res.end("<script>fetch('/still-here')</script>");
      } else {
        if (req.url === '/still-here') rendered.resolve('original document');
        res.end();
      }
    });
    const app = launch(t, shell, [page.baseUrl + '/'], temporary());
    const document = await Promise.race([
      rendered.promise,
      app.closed.then(() => assert.fail(app.output())),
      delay(15000, 'no navigation result', { ref: false }),
    ]);
    assert.equal(document, 'original document');
    app.child.stdin.end();
    assert.equal(await app.closed, 0, app.output());
  });

function shortcut(t, data, env) {
  const app = launch(t, process.env.ComSpec, ['/d', '/c', 'call', '启动R275.bat'], data, env);
  app.child.stdin.end();
  return app;
}

test('80 shortcut reports decoder rejection without opening a window or listening', options, async t => {
  const data = temporary();
  const app = shortcut(t, data, { R275_JXL_DECODER: path.join(data, 'absent.exe') });
  assert.equal(await app.closed, 1, app.output());
  assert.match(app.output(), /JXL_DECODER_UNAVAILABLE/);
  assert.doesNotMatch(app.output(), /Opening |http:\/\/127\.0\.0\.1:\d+\//);
});

test('shortcut renders a cached waterfall on the assigned port and S12 releases the entire session',
  options, async t => {
    const data = temporary();
    await seedReading(data);
    const app = shortcut(t, data);
    const diagnostics = path.join(data, 'perf-diagnostics/runtime.ndjson');
    const deadline = Date.now() + 42000;
    let url;
    try {
      let marks = [];
      while (Date.now() < deadline && app.child.exitCode === null) {
        url ??= app.output().match(/Opening (http:\/\/127\.0\.0\.1:\d+\/)/)?.[1];
        if (url && fs.existsSync(diagnostics)) {
          marks = fs.readFileSync(diagnostics, 'utf8').split('\n').slice(0, -1)
            .map(JSON.parse).filter(row => row.event.startsWith('desktop.'));
          if (marks.some(row => row.event === 'desktop.frame')) break;
        }
        await delay(50);
      }
      assert.ok(url, app.output());
      assert.deepEqual(marks.map(row => row.event), ['desktop.listening', 'desktop.waterfall', 'desktop.frame'], app.output());
      assert.equal(marks[2].detail.action, 'reuse');
      t.diagnostic(JSON.stringify(marks.map(row => [row.event, row.detail.elapsedMs])));
      const view = await (await fetch(url + 'api/waterfall')).json();
      assert.equal(view.items.length, 40);
      const cover = await fetch(url + 'api/cover/' + view.items[0].workId + '?variant=thumb');
      assert.equal(cover.status, 200);
      assert.ok((await cover.arrayBuffer()).byteLength > 0);
    } finally {
      if (url) {
        const exit = await fetch(url + 'api/exit', { method: 'POST' });
        assert.equal(exit.status, 200);
        assert.deepEqual(await exit.json(), { ok: true });
      }
    }
    assert.equal(await app.closed, 0, app.output());
    await assert.rejects(fetch(url + 'api/health'));
  });
