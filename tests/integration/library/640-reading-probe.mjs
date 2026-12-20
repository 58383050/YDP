import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { chromium } from '@playwright/test';
import { seedReading, holdLargeWal } from './640-scale-fixture.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-large-'));
console.log(dir);
await seedReading(dir, true);
const writer = holdLargeWal(dir);
const start = performance.now();
const mark = (name, value = '') => console.log(name, Math.round(performance.now() - start), value);
const child = spawn(process.env.ComSpec, ['/d', '/c', 'call', '启动R275.bat'], {
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, R275_PORT: '0', R275_DATA_DIR: dir, R275_LIBRARY_ROOT: path.join(dir, 'library'),
    ComSpec: path.join(dir, 'no-browser.exe'), npm_config_script_shell: path.join(dir, 'no-build.exe') },
});
const exit = once(child, 'exit');
const ready = Promise.withResolvers();
const opening = Promise.withResolvers();
child.stdout.setEncoding('utf8').on('data', line => {
  const match = line.match(/Opening (http:\/\/127\.0\.0\.1:\d+\/)/);
  if (match) opening.resolve(match[1]);
  if (line.includes('library startup scan started')) {
    mark('jobs');
    ready.resolve();
  }
});
child.stderr.setEncoding('utf8').on('data', line => {
  if (!line.includes('no-browser') && !line.includes('Could not open the browser')) console.error(line.trim());
});
let browser;
let url;
const failed = exit.then(() => assert.fail('server stopped before observation'));
try {
  url = await Promise.race([opening.promise, failed]);
  mark('launcher opening');
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  page.on('pageerror', error => console.error(error.message));
  page.on('response', response => {
    const route = new URL(response.url()).pathname;
    if (['/api/health', '/api/waterfall', '/api/artist-panel'].includes(route)) mark(route, response.status());
  });
  await page.addInitScript(() => {
    window.loadedCover = new Promise((resolve, reject) => {
      const deadline = setTimeout(() => reject(new Error('no visible cover')), 30000);
      document.addEventListener('load', event => {
        const image = event.target;
        if (image.matches?.('img[data-testid="card-cover"]') && image.naturalWidth &&
            image.getBoundingClientRect().top < innerHeight && image.getBoundingClientRect().bottom > 0) {
          clearTimeout(deadline);
          resolve(image.naturalWidth);
        }
      }, true);
    });
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const width = await page.evaluate(() => window.loadedCover);
  mark('cover width', width);
  const view = await page.evaluate(async () => {
    const element = document.querySelector('[data-wf-view]');
    window.scrollBy(0, 540);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { ...element.dataset, y: scrollY, cards: element.querySelectorAll('[data-work-id]').length };
  });
  mark('scroll', view);
  assert.ok(view.y > 0 && view.cards > 0);
  await Promise.race([ready.promise, failed]);
  const response = await fetch(new URL(`api/waterfall/page?viewId=${view.wfView}&version=${view.wfVersion}&page=2`, url));
  const next = await response.json();
  mark('after check', [response.status, next.page, next.items?.length]);
  assert.equal(next.page, 2);
  assert.equal((await (await fetch(new URL('api/health', url))).json()).status, 'ok');
} finally {
  await browser?.close();
  if (url && child.exitCode === null) {
    await Promise.race([ready.promise, failed]);
    const result = await fetch(new URL('api/exit', url), { method: 'POST' });
    assert.equal(result.status, 200);
  }
  await exit;
  writer.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
