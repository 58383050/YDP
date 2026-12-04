import { test } from 'node:test';
import assert from 'node:assert/strict';
import { A, B, makeFolder } from '../library/_fixture.js';
import { migrationFixture, restart, settle } from './_fixture.js';

for (const mode of ['copy', 'manual']) {
  test(`262 图库迁移 ${mode}：核验切换后自动导入目标独有画师并返回结果`, async (t) => {
    const fx = await migrationFixture(t);
    if (mode === 'manual') {
      makeFolder(fx.target, 'alice', { '101 alice.jpg': A, '102 alice.jpg': B });
    }
    makeFolder(fx.target, 'local-artist', {});
    const updates = [];
    const { wiring, status } = restart(fx, (detail) => updates.push(detail));
    const choice = { root: 'gallery', mode, target: fx.target };
    const check = wiring.routes.find(({ path }) => path === '/api/migration/check').handler;
    assert.equal((await check({ body: choice })).ok, true);
    assert.equal(fx.services.repo.findFolderByRelPath('local-artist'), null);
    const start = wiring.routes.find(({ path }) => path === '/api/migration/start').handler;
    await start({ body: { roots: [choice] } });
    const done = await settle(status);
    assert.equal(done.state, 'done');
    assert.equal(fx.services.pathConfig.root(), fx.target);
    assert.ok(fx.services.repo.findFolderByRelPath('local-artist'));
    assert.deepEqual(done.roots[0].scan, { added: 1, removed: 0 });
    assert.equal(updates.length, 1, '切换后通知画师列表重读');
    assert.deepEqual(restart(fx, (detail) => updates.push(detail)).status().roots[0].scan, done.roots[0].scan);
    assert.equal(updates.length, 1, '已完成的切换重启时不重复导入');
  });
}
