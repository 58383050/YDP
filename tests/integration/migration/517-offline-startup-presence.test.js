// B07 M3 seq 517/519/520/55：图库根整体离线不是逐图丢失；单图真实丢失仍由启动核查标记；
// 启动核查由真实服务启动链执行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { interrupted, migrationFixture } from './_fixture.js';

function downloadStateOf(file) {
  if (file == null) return 'not_downloaded';
  if (file.present === 0) return 'deleted';
  if (file.owned === 1) return 'downloaded';
  return 'not_downloaded';
}

async function waitForBlocked(srv, expectedCode) {
  const deadline = Date.now() + 5000;
  let status;
  while (Date.now() < deadline) {
    status = (await srv.request('GET', '/api/migration/status')).body;
    if (status.state === 'blocked' && (!expectedCode || status.error?.code === expectedCode)) return status;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`migration did not reach blocked(${expectedCode}), last=${JSON.stringify(status)}`);
}

async function waitForStates(srv, expected) {
  const deadline = Date.now() + 5000;
  let actual;
  while (Date.now() < deadline) {
    const db = srv.openDb({ readOnly: true });
    actual = db.prepare('SELECT present, owned FROM local_file ORDER BY rel_path').all().map(downloadStateOf);
    db.close();
    if (JSON.stringify(actual) === JSON.stringify(expected)) return actual;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.deepEqual(actual, expected);
}

test('517 OFFLINE_STARTUP_PROJECTION：原盘离线时迁移停住，已下载记录不变成缺图；恢复在线删单图后启动核查标记缺失', async (t) => {
  const fx = await migrationFixture(t);
  await interrupted(fx);
  // Copy fixture's test.db into the server's dataDir/r275.db with WAL flushed.
  fx.services.repo.listAllFiles();
  fs.mkdirSync(fx.dataDir, { recursive: true });
  const srcDb = path.join(fx.dir, 'test.db');
  const { DatabaseSync } = await import('node:sqlite');
  const tmp = new DatabaseSync(srcDb);
  tmp.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  tmp.close();
  fs.copyFileSync(srcDb, path.join(fx.dataDir, 'r275.db'));

  const offline = `${fx.libraryRoot}-offline`;
  fs.renameSync(fx.libraryRoot, offline);

  const srv = await startServer(null, {
    dir: fx.dir,
    dataDir: fx.dataDir,
    libraryRoot: fx.libraryRoot,
    createLibraryRoot: false,
    prefix: 'r275-517-',
  });

  try {
    const blocked = await waitForBlocked(srv, 'migration_source_unavailable');
    assert.equal(blocked.error.code, 'migration_source_unavailable');
    await waitForStates(srv, ['downloaded', 'downloaded']);

    // 清除未完成迁移检查点后，仍在原盘离线状态下走真实启动核查：冻结扫描，不误标缺图。
    await srv.stop();
    fs.rmSync(path.join(fx.dataDir, 'migration'), { recursive: true, force: true });
    await srv.restart();
    assert.equal((await srv.request('GET', '/api/migration/status')).body.state, 'idle');
    await waitForStates(srv, ['downloaded', 'downloaded']);

    // 恢复原盘在线并删除单图，真实启动核查标记该图为缺失。
    await srv.stop();
    fs.renameSync(offline, fx.libraryRoot);
    fs.rmSync(path.join(fx.libraryRoot, 'alice', '102 alice.jpg'));

    await srv.restart();
    await waitForStates(srv, ['downloaded', 'deleted']);
  } finally {
    await srv.cleanup();
  }
});
