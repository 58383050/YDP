// B07 M3 seq 37（G-CAND-42）：免安装便携版不是产品能力、无开机自启入口；普通图库迁移照常可用。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMigrationRoutes } from '../../../src/server/migration/routes.js';
import { hits, read } from './_scan.js';

test('37 服务端与界面无便携版、开机自启入口，依赖清单无自启组件', () => {
  const pattern = /portable|autostart|auto[-_]start|auto[-_]?launch|开机自启|开机自动启动|便携版|免安装版/i;
  assert.deepEqual(hits('src', pattern), []);
  const manifest = JSON.parse(read('package.json'));
  const names = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
  assert.deepEqual(names.filter((name) => pattern.test(name)), []);
});

test('37 普通图库迁移不受影响：预检、启动、状态三个入口在场', () => {
  const routes = createMigrationRoutes({ preflight: {}, job: {} }).map((r) => `${r.method} ${r.path}`);
  assert.deepEqual(routes, [
    'POST /api/migration/check',
    'POST /api/migration/start',
    'GET /api/migration/status',
  ]);
});
