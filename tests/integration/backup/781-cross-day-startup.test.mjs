import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startServer } from '../../helpers/server-contract.mjs';
import { createBackupEnv, dayKeyOf } from './_backup-fixture.js';

const count = Number(process.env.R275_TEST_PAIR_COUNT ?? 120000);
const heapEnv = { NODE_OPTIONS: '--max-old-space-size=64' };

async function largeLibrary(context) {
  const env = await createBackupEnv(context);
  env.db.exec(`WITH RECURSIVE pairs(num) AS (VALUES(1) UNION ALL SELECT num+1 FROM pairs WHERE num<${count})
    INSERT INTO similarity_pair(artist_id, work_id, peer_work_id, pair_result, pair_state, pair_origin, created_at)
    SELECT 1, num, num+1, 'no_match', 'completed', 'new', 1 FROM pairs`);
  env.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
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

test('781 手动备份受限堆保留全部相似关系', async (context) => {
  const { dir, dataDir, libraryRoot, trackCleanup } = await largeLibrary(context);
  const srv = await startServer(null, {
    dir, dataDir, libraryRoot, env: heapEnv, readyTimeoutMs: 60000,
  });
  trackCleanup(() => srv.cleanup());
  const res = await srv.request('POST', '/api/backup/run');
  assert.equal(res.status, 200, res.text);
  const { file, meta } = res.body;
  verify(file, meta.dataHash);
  context.diagnostic(`rows=${count} hash=${meta.dataHash}`);
});

test('781 受限堆跨日启动在备份发布前可访问，日备完整', async (context) => {
  const { dir, libraryRoot, backupDir, dataDir, trackCleanup } = await largeLibrary(context);
  const state = path.join(dataDir, 'daily-backup-state.json');
  const today = dayKeyOf(Date.now());
  fs.writeFileSync(state, JSON.stringify({ lastSuccessDay: dayKeyOf(Date.now() - 86400000), lastSuccessDataHash: '0'.repeat(64) }));
  const started = Date.now();
  const published = Promise.withResolvers();
  const watcher = fs.watch(dataDir, (_event, name) => {
    if (name === path.basename(state) && fs.existsSync(state)) {
      try {
        if (JSON.parse(fs.readFileSync(state, 'utf8')).lastSuccessDay === today) published.resolve();
      } catch { /* partial write */ }
    }
  });
  trackCleanup(() => watcher.close());

  const srv = await startServer(null, {
    dir, dataDir, libraryRoot, env: heapEnv, waitForHealth: false, readyTimeoutMs: 60000,
  });
  trackCleanup(() => srv.cleanup());
  const health = await srv.request('GET', '/api/health');
  assert.equal(health.status, 200);
  const page = await srv.request('GET', '/');
  assert.equal(page.status, 200);
  assert.match(page.text, /id="app"/);
  context.diagnostic(`${srv.baseUrl} health=200 page=200 ready=${Date.now() - started}ms`);
  assert.notEqual(JSON.parse(fs.readFileSync(state, 'utf8')).lastSuccessDay, today);

  let timer = null;
  try {
    await Promise.race([
      published.promise,
      new Promise((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(srv.stderr || 'daily backup timeout')), 120000);
        timer.unref?.();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    watcher.close();
  }
  const [name] = fs.readdirSync(backupDir).filter((n) => n.endsWith('-daily.sqlite'));
  assert.match(name, /-daily\.sqlite$/);
  const { lastSuccessDataHash } = JSON.parse(fs.readFileSync(state, 'utf8'));
  verify(path.join(backupDir, name), lastSuccessDataHash);
  context.diagnostic(`rows=${count} elapsed=${Date.now() - started}ms hash=${lastSuccessDataHash}`);
});
