import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const sourceOf = (rel) => readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8');

test('F3 目标目录占用名只有一份实现，准入与回落路径共同消费', () => {
  const service = sourceOf('src/server/download/service.js');
  const worker = sourceOf('src/server/download/worker.js');
  const occupancy = sourceOf('src/server/download/occupancy.js');

  assert.equal(/function\s+targetPathForUnit\s*\(/.test(service), false, 'service 不再自持占用名算法');
  assert.equal(/function\s+takenNamesOf\s*\(/.test(worker), false, 'worker 不再复制占用名算法');
  assert.equal(/export function freeNameOf\s*\(/.test(occupancy), true, '唯一权威占用实现必须可复用');
  assert.equal(/freeNameOf\s*\(/.test(service), true, '准入路径消费唯一权威');
  assert.equal(/freeNameOf\s*\(/.test(worker), true, '替代版证伪回落消费唯一权威');
});

test('F2 服务模块只导出请求准入公开面，不保留旧名别名', () => {
  const service = sourceOf('src/server/download/service.js');
  const oldRunner = `createDownload${'Runner'}`;
  const oldService = `createDownload${'Service'}`;
  assert.equal(service.includes(oldRunner), false);
  assert.equal(service.includes(oldService), false);
  assert.equal(/from '\.\/worker\.js'/.test(service), false);
});
