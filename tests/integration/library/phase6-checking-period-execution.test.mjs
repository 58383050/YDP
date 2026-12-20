// 第6阶段性能基线（B03）：检查期点击的真实行为。
// 用户 2026-12-19 裁决：检查期立即接受下载并展示待处理，检查通过/归属确定后执行；
// 检查失败明确提示。本文件用真实桌面子进程复现该路径，不启动生产服务、不读生产数据。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import sharp from 'sharp';
import { openDatabase } from '../../../src/server/db.js';
import { seedReading } from './640-scale-fixture.mjs';

async function launch(context, corrupt) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-checking-'));
  await seedReading(dataDir);
  const original = await sharp({ create: { width: 1700, height: 800, channels: 3, background: 'red' } }).png().toBuffer();
  fs.writeFileSync(path.join(dataDir, 'original.png'), original);
  if (corrupt) {
    const db = openDatabase(path.join(dataDir, 'r275.db'));
    db.exec(`CREATE TABLE broken(value INTEGER CHECK(value > 0));
      PRAGMA ignore_check_constraints = ON; INSERT INTO broken VALUES(-1)`);
    db.close();
  }
  const child = fork('src/server/main.js', ['--desktop'], {
    execArgv: ['--import=' + new URL('./640-desktop-hooks.mjs', import.meta.url).href],
    env: { ...process.env, R275_DATA_DIR: dataDir, R275_LIBRARY_ROOT: path.join(dataDir, 'library'), R275_PORT: '0' },
    silent: true,
  });
  const exit = once(child, 'exit');
  const waiting = Promise.withResolvers();
  const address = Promise.withResolvers();
  const finished = Promise.withResolvers();
  child.on('message', message => {
    if (message.saved) child.emit('saved', message.saved);
    else if (message === 'waiting') waiting.resolve();
    else address.resolve(message);
  });
  const log = corrupt ? child.stderr : child.stdout;
  log.setEncoding('utf8').on('data', line => {
    if (line.includes(corrupt ? 'database check failed' : 'library startup scan started')) finished.resolve();
  });
  context.after(async () => {
    child.kill();
    await exit;
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  const failure = exit.then(() => assert.fail('early exit'));
  const [url] = await Promise.race([Promise.all([address.promise, waiting.promise]), failure]);
  const get = async route => (await fetch(new URL(route, url))).json();
  return {
    url, get, dataDir, child,
    nextFile: () => once(child, 'saved').then(([target]) => target),
    finish() { child.send('continue'); return Promise.race([finished.promise, failure]); },
  };
}

function click(url, workId) {
  return fetch(new URL('api/download/request', url), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workId, tier: 2, angle: 0 }),
  });
}

test('phase6 checking period accepts click and shows waiting before verification', { timeout: 30000 }, async context => {
  const { url, get } = await launch(context, false);
  const view = await get('api/waterfall');
  const response = await click(url, view.items[0].workId);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.accepted, true, JSON.stringify(result));
  assert.equal(result.created, false, JSON.stringify(result));
  assert.equal(result.reason, 'source_deferred', JSON.stringify(result));
  const panel = await get('api/download/panel');
  assert.equal(panel.running.length, 1, JSON.stringify(panel.running));
  assert.equal(panel.running[0].status, 'waiting', '检查期只展示待处理，检查通过后才执行');
});

test('phase6 checking period does not execute download before verification', { timeout: 30000 }, async context => {
  const { url, get, nextFile } = await launch(context, false);
  const view = await get('api/waterfall');
  let saved = false;
  nextFile().then(() => { saved = true; }, () => {});
  assert.equal((await click(url, view.items[0].workId)).status, 200);
  await new Promise(resolve => setTimeout(resolve, 1500));
  assert.equal(saved, false, '检查通过前不得写盘执行下载');
});

test('phase6 failed check reports failure and never completes the held click', { timeout: 30000 }, async context => {
  const { url, get, finish, nextFile, dataDir } = await launch(context, true);
  const view = await get('api/waterfall');
  let saved = false;
  nextFile().then(() => { saved = true; }, () => {});
  const response = await click(url, view.items[0].workId);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.accepted, true, JSON.stringify(result));
  assert.equal(result.created, false, JSON.stringify(result));
  assert.equal(result.reason, 'source_deferred', JSON.stringify(result));
  const writer = openDatabase(path.join(dataDir, 'r275.db'));
  writer.exec('UPDATE broken SET value = 1');
  writer.close();
  await finish();
  assert.equal((await get('api/health')).status, 'db_corrupt');
  assert.equal((await fetch(new URL('api/download/panel', url))).status, 404, '检查失败须明确报错');
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal(saved, false, '检查失败后暂缓任务不得被执行成完成');
});
