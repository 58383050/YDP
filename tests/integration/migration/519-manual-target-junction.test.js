// B07 M3 seq 519 MANUAL_TARGET_JUNCTION：原图库已搬走、只能按管理记录核对时，
// 目标内经目录联接借来的内容（另一根或库外目录）不能作为切换依据。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, B, listTree, makeFolder } from '../library/_fixture.js';
import { composeJob, migrationFixture } from './_fixture.js';

for (const [label, configureAsPackage] of [['未选的包目录', true], ['库外目录', false]]) {
  test(`519 MANUAL_TARGET_JUNCTION：画师目录联接到${label}且字节一致，仍不切换`, async (t) => {
    const fx = await migrationFixture(t);
    const other = path.join(fx.dir, 'other');
    makeFolder(other, 'alice', { '101 alice.jpg': A, '102 alice.jpg': B });
    if (configureAsPackage) fx.services.pathConfig.setPackageRoot(other);
    fs.renameSync(fx.libraryRoot, `${fx.libraryRoot}-away`);
    fs.mkdirSync(fx.target);
    fs.symlinkSync(path.join(other, 'alice'), path.join(fx.target, 'alice'), 'junction');
    const before = listTree(other);
    const { preflight, job } = composeJob(fx);
    const request = { root: 'gallery', mode: 'manual', target: fx.target };

    const report = await preflight.check(request);
    assert.deepEqual(report.risks.map((r) => r.code), ['migration_index_mismatch']);
    await assert.rejects(job.start({ roots: [request] }), /migration_index_mismatch/);

    assert.equal(fx.services.pathConfig.root(), fx.libraryRoot);
    assert.deepEqual(listTree(other), before);
  });
}
