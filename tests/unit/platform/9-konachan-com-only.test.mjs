// seq 9 的作品和账号目标域仍固定，画师建表按 2026-12-15 裁决单列。
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { KONACHAN_ORIGIN, createKonachanClient } from '../../../src/server/platform/adapters/konachan.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('9 K 目标域固定 konachan.com，数据库中的其它域不参与客户端构造', () => {
  const db = openDatabase(':memory:');
  migrate(db);
  db.prepare("UPDATE source_adapter SET target_domain = 'https://konachan.net' WHERE source = 'K'").run();
  const clientFor = createPlatformClientFactory(db);
  assert.equal(clientFor.originOf('K'), KONACHAN_ORIGIN);
  assert.equal(KONACHAN_ORIGIN, 'https://konachan.com');
  assert.notEqual(clientFor('K'), null);
  assert.notEqual(createKonachanClient(), null);
  db.close();
});

test('9 公开画师索引之外不允许备用域', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools/scan-konachan-net.mjs')], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.match(out, /PASS konachan-net hits=0/);
});
