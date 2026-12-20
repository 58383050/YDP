import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fork, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { createBackupEnv } from './_backup-fixture.js';
import { dayKeyOf } from '../../../src/server/backup/format.js';

const count = Number(process.env.R275_TEST_PAIR_COUNT ?? 120000);
const heap = '--max-old-space-size=64';

function largeLibrary(context) {
  const env = createBackupEnv(context);
  env.db.exec(`WITH RECURSIVE pairs(num) AS (VALUES(1) UNION ALL SELECT num+1 FROM pairs WHERE num<${count})
    INSERT INTO similarity_pair(artist_id, work_id, peer_work_id, pair_result, pair_state, pair_origin, created_at)
    SELECT 1, num, num+1, 'no_match', 'completed', 'new', 1 FROM pairs`);
  env.db.close();
  return env;
}

function verify(file, hash) {
  const copy = new DatabaseSync(file, { readOnly: true });
  try {
    assert.equal(copy.prepare('SELECT count(*) AS total FROM similarity_pair').get().total, count);
    assert.equal(copy.prepare("SELECT value FROM _backup_meta WHERE key='data_hash'").get().value, hash);
  } finally {
    copy.close();
  }
}

test('781 手动备份受限堆保留全部相似关系', context => {
  const { dbFile, backupDir } = largeLibrary(context);
  const result = spawnSync(process.execPath, [heap, '--input-type=module', '-e', `
    import { DatabaseSync } from 'node:sqlite';
    import { createBackup } from './src/server/backup/create.js';
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    console.log(JSON.stringify(createBackup({ db, backupDir: process.argv[2] })));
    db.close();`, dbFile, backupDir], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const { file, meta } = JSON.parse(result.stdout);
  verify(file, meta.dataHash);
  context.diagnostic(`rows=${count} hash=${meta.dataHash}`);
});

test('781 受限堆跨日启动在备份发布前可访问，日备完整', async context => {
  const { libraryRoot, backupDir, dataDir } = largeLibrary(context);
  const state = path.join(dataDir, 'daily-backup-state.json');
  const today = dayKeyOf(Date.now());
  fs.writeFileSync(state, JSON.stringify({ lastSuccessDay: dayKeyOf(Date.now() - 86400000), lastSuccessDataHash: '0'.repeat(64) }));
  const started = Date.now();
  const published = Promise.withResolvers();
  const watcher = fs.watch(dataDir, (event, name) => {
    if (name === path.basename(state) && fs.existsSync(state) &&
      JSON.parse(fs.readFileSync(state)).lastSuccessDay === today) published.resolve();
  });
  const child = fork('src/server/main.js', [], {
    execArgv: [heap], silent: true,
    env: { ...process.env, R275_DATA_DIR: dataDir, R275_LIBRARY_ROOT: libraryRoot, R275_PORT: '0', R275_PLATFORM_BASE_URL: 'http://127.0.0.1:1' },
  });
  let errors = '';
  child.stderr.on('data', chunk => { errors += chunk; });
  child.stdout.resume();
  const closed = once(child, 'close');
  const failed = closed.then(([code]) => { throw new Error(`exit=${code} ${errors}`); });
  const signal = AbortSignal.timeout(240000);
  const deadline = once(signal, 'abort').then(() => { throw new Error(errors || 'timeout'); });
  try {
    const [url] = await Promise.race([once(child, 'message'), failed, deadline]);
    assert.equal((await fetch(`${url}api/health`, { signal })).status, 200);
    const page = await fetch(url, { signal });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /id="app"/);
    context.diagnostic(`${url} health=200 page=200 ready=${Date.now() - started}ms`);
    assert.notEqual(JSON.parse(fs.readFileSync(state)).lastSuccessDay, today);
    if (process.env.R275_TEST_BACKUP_CHROME === '1') {
      const { chromium } = await import('@playwright/test');
      const browser = await chromium.launch({ channel: 'chrome' });
      try {
        const tab = await browser.newPage();
        const faults = [];
        tab.on('pageerror', error => faults.push(error.message));
        await tab.goto(url);
        const text = await tab.evaluate(() => new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Vue mount timeout')), 30000);
          const observe = () => {
            const root = document.querySelector('.v-application');
            if (!root?.querySelector('[data-testid="notification-handle"]')) return;
            observer.disconnect();
            clearTimeout(timeout);
            resolve(root.innerText);
          };
          const observer = new MutationObserver(observe);
          observer.observe(document.body, { subtree: true, childList: true });
          observe();
        }));
        assert.ok(text?.trim());
        const toggled = await tab.evaluate(async () => {
          const control = name => document.querySelector(`[data-testid="notification-${name}"]`);
          control('handle').click();
          await Promise.resolve();
          control('close').click();
          await Promise.resolve();
          return !!control('handle');
        });
        assert.equal(toggled, true);
        assert.deepEqual(faults, []);
        context.diagnostic(`Chrome rendered=${Date.now() - started}ms notification=open/close errors=0`);
      } finally {
        await browser.close();
      }
    }
    await Promise.race([published.promise, failed, deadline]);
    const [name] = fs.readdirSync(backupDir);
    assert.match(name, /-daily\.sqlite$/);
    const { lastSuccessDataHash } = JSON.parse(fs.readFileSync(state));
    verify(path.join(backupDir, name), lastSuccessDataHash);
    context.diagnostic(`rows=${count} elapsed=${Date.now() - started}ms hash=${lastSuccessDataHash}`);
  } finally {
    watcher.close();
    child.kill();
    await closed;
  }
});
