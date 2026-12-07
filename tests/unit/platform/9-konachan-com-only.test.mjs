// seq 9（G-CAND-09）：K 只使用 konachan.com；不提供 .net 自动或手动备用入口，
// 失败按既有错误/恢复路径处理，不静默换域。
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

test('9 src/ 内 konachan.net 出现次数为 0（不提供备用/辅助站点入口）', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools/scan-konachan-net.mjs')], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.match(out, /PASS konachan-net hits=0/);
});
