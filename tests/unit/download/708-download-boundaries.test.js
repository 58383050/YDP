import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDownloadWorker } from '../../../src/server/download/worker.js';
import { createRunner } from '../../../src/server/download/runner.js';

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return entry.name.endsWith('.js') ? [path] : [];
  });
}

test('708 下载准入与执行器装配分离，生产面不保留测试控制或未消费成员', () => {
  const service = createDownloadUnitService({});
  const runner = createRunner({});
  const worker = createDownloadWorker({});
  const production = sources('src/server').map((file) => readFileSync(file, 'utf8')).join('\n');
  assert.deepEqual(Object.keys(service).sort(), ['requestCard', 'retryDeferred']);
  assert.deepEqual(Object.keys(runner).sort(), ['start', 'stop', 'wake']);
  assert.deepEqual(Object.keys(worker).sort(), ['start', 'stop', 'wake']);
  assert.equal(/\bservice\.start\b/.test(production), false);
  assert.equal(/\brunner\.stop\b/.test(production), true);
  assert.equal(/\brequestCard\b/.test(production), true);
  assert.equal(/\bretryDeferred\b/.test(production), true);
  assert.equal(/\bcreateDownloadRoutes\b[\s\S]*\bretryDeferred\b/.test(readFileSync('src/server/download/routes.js', 'utf8')), false);
});
