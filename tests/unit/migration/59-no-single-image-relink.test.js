// B07 M3 seq 59（G-CAND-64）：无单图改径/重链、无库外图片收编；整库迁移是唯一路径变更面。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { A, libraryFixture, makeFolder } from '../../integration/library/_fixture.js';
import { hits, read } from './_scan.js';

test('59 无单图改径/重链端点与界面入口；迁移端点只接受整根目录', () => {
  const route = /path:\s*['"`][^'"`]*(relink|set-path|setpath|change-path|repath|import-image|external-file)/i;
  assert.deepEqual(hits('src/server', route), []);
  assert.deepEqual(hits('src/web', /重新指定(文件)?路径|重新链接|重链原图|手动指定新路径/), []);
  assert.match(read('src/server/migration/preflight.js'), /MIGRATION_ROOTS = Object\.freeze\(\['gallery', 'package'\]\)/);
});

test('59 库外图片不被吸收：扫描只记图库根内文件', async (t) => {
  const { dir, libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, 'alice', { '101 alice.jpg': A });
  makeFolder(path.join(dir, 'outside'), 'alice', { '999 alice.jpg': A });

  await services.scanner.scan();

  assert.deepEqual(services.repo.listAllFiles().map((f) => f.rel_path), ['alice/101 alice.jpg']);
});
