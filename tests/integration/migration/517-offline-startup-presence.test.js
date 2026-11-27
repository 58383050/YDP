// B07 M3 seq 517/519/520/55：图库根整体离线不是逐图丢失；单图真实丢失仍由启动核查标记；
// 启动核查归图库启动责任面，不挂在迁移装配上。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadStateOf } from '../../../src/server/library/download-state.js';
import { read, stripComments } from '../../unit/migration/_scan.js';
import { interrupted, migrationFixture, restart, settle } from './_fixture.js';

const states = (fx) => fx.services.repo.listAllFiles().map(downloadStateOf);

test('517 OFFLINE_STARTUP_PROJECTION：原盘离线时迁移停住，已下载记录不变成缺图', async (t) => {
  const fx = migrationFixture(t);
  await interrupted(fx);
  const offline = `${fx.libraryRoot}-offline`;
  fs.renameSync(fx.libraryRoot, offline);

  const blocked = await settle(restart(fx).status);
  await fx.services.verifyAtStartup();

  assert.equal(blocked.error.code, 'migration_source_unavailable');
  assert.deepEqual(states(fx), ['downloaded', 'downloaded']);

  fs.renameSync(offline, fx.libraryRoot);
  fs.rmSync(path.join(fx.libraryRoot, 'alice', '102 alice.jpg'));
  await fx.services.verifyAtStartup();
  assert.deepEqual(states(fx), ['downloaded', 'deleted']);
});

test('517 启动核查在组合根启动链调用；迁移装配只在切换后复查', () => {
  assert.match(read('src/server/main.js'), /library\.verifyAtStartup\(\);/);
  const wiring = stripComments(read('src/server/wiring/migration-domain.js'));
  assert.deepEqual(wiring.match(/verifyPresence/g), ['verifyPresence']);
  assert.match(wiring, /onSwitched: \(\) => presence\.verifyPresence\(\)/);
});
