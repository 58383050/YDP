// B07 M3 seq 518 SOURCE_CHANGED_REAL_HTTP／OTHER_ROOT_CHANGED_REAL_HTTP：经真实 HTTP 路由核查后
// 改任一根的当前目录，旧结果（含迟到的旧响应）不再对应；重新核查的结果照实展示。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { currentChecks } from '../../../src/web/settings/migration-model.js';
import { A, C, call, makeFolder, startServer } from '../library/_fixture.js';
import { migrationFixture, restart } from './_fixture.js';

// 页面侧三件事：发核查、读当前两根、按同一判定过滤。
async function page(t, fx, request) {
  const base = await startServer(t, [...fx.routes, ...restart(fx).wiring.routes]);
  const unselected = { selected: false, mode: 'copy', target: '' };
  const drafts = { gallery: unselected, package: unselected, [request.root]: { ...request, selected: true } };
  return {
    check: async () => ({
      request,
      report: (await call(base, '/api/migration/check', { method: 'POST', body: request })).body,
    }),
    visible: async (entries) => {
      const { body } = await call(base, '/api/library/status');
      return currentChecks(entries, drafts, { gallery: body.status.root, package: body.status.packageRoot });
    },
    savePackageRoot: (dir) => call(base, '/api/library/package-root', { method: 'POST', body: { dir } }),
  };
}

test('518 保存新的包目录后旧源核验通过立即失效，迟到响应不覆盖当前实况', async (t) => {
  const fx = await migrationFixture(t);
  const [sourceA, sourceB, target] = ['pkg-a', 'pkg-b', 'pkg-target'].map((name) => path.join(fx.dir, name));
  makeFolder(sourceA, 'alice', { '101 alice.mpkg': A });
  makeFolder(sourceB, 'alice', { '101 alice.mpkg': C });
  makeFolder(target, 'alice', { '101 alice.mpkg': A });
  fx.services.pathConfig.setPackageRoot(sourceA);
  const ui = await page(t, fx, { root: 'package', mode: 'copy', target });

  const old = await ui.check();
  assert.equal(old.report.ok, true);
  assert.equal((await ui.visible([old])).length, 1);

  await ui.savePackageRoot(sourceB);
  // 旧响应此刻才到与此前已在页面上是同一判定。
  assert.deepEqual(await ui.visible([old]), []);

  const fresh = await ui.check();
  assert.deepEqual(fresh.report.risks.map((r) => r.code), ['migration_conflict']);
  assert.deepEqual(await ui.visible([fresh, old]), [fresh]);
});

test('518 把图库的目标目录存成包目录后旧结果失效，重新核查报路径冲突', async (t) => {
  const fx = await migrationFixture(t);
  fs.mkdirSync(fx.target);
  const ui = await page(t, fx, { root: 'gallery', mode: 'copy', target: fx.target });

  const old = await ui.check();
  assert.equal(old.report.ok, true);
  assert.equal((await ui.visible([old])).length, 1);

  await ui.savePackageRoot(fx.target);
  assert.deepEqual(await ui.visible([old]), []);

  const fresh = await ui.check();
  assert.deepEqual(fresh.report.risks.map((r) => r.code), ['migration_target_inside_source']);
  assert.deepEqual(await ui.visible([fresh, old]), [fresh]);
});
