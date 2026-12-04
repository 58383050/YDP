// B07 M3 seq 55（G-CAND-60）：不提供单张原图的手动完整性/可读性检查；启动与手动刷新的存在性核查仍生效。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, libraryFixture, makeFolder } from '../../integration/library/_fixture.js';
import { hits } from './_scan.js';

test('55 无单图完整性/可读性检查的端点与界面入口', () => {
  const route = /path:\s*['"`]\/api\/(library|waterfall|download|restore|preview|cover)[^'"`]*(integrity|verify|checksum|readab)/i;
  assert.deepEqual(hits('src/server', route), []);
  assert.deepEqual(hits('src/web', /(原图|图片|此图|单图)(的)?(内容)?(完整性|可读性)(检查|校验)|检查此图|校验原图/), []);
});

test('55 既有存在性核查仍生效：缺失文件只标状态，记录保留', async (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  const dir = makeFolder(libraryRoot, 'alice', { '101 alice.jpg': A });
  await services.scanner.scan();
  fs.rmSync(path.join(dir, '101 alice.jpg'));

  await services.presence.verifyPresence();

  const [row] = services.repo.listAllFiles();
  assert.equal(row.present, 0);
  assert.equal(row.owned, 1);
});
