// 721/726/735：最新版与首扫归版是两个问题。
// 「最新」只回答现在哪一行是当前版；「归版」只回答盘上这些字节属于哪一行。
// 两者都经同一版本行投影，但不得互相冒充：旧字节不能因「最新」而被认成当前版。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

function freshDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06-versions-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('721/726/735 最新版与首扫归版是两个问题：最新只答当前行，归版只答字节属于哪行', async (t) => {
  const db = freshDb(t);
  const versions = createVersions(db);
  const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(1).lastInsertRowid;
  const v1 = versions.insertVersion({
    workId, source: 'Y', sourcePid: '1', resolution: '1000x1000', contentKey: 'key-one', now: 1,
  });
  const v2 = versions.insertVersion({
    workId, source: 'Y', sourcePid: '1', resolution: '2000x2000', contentKey: 'key-two', now: 2,
  });
  const query = { workId, source: 'Y', sourcePid: '1', pageKey: null };
  assert.equal(versions.versionIdBefore(query), v2, '当前版本＝最新行（同一 latestVersionRows）');
  assert.equal(
    versions.versionIdOfContent({ source: 'Y', sourcePid: '1', pageKey: null, contentKey: 'key-one' }),
    v1,
    '盘上旧字节按内容键归旧版本行，不冒认当前版',
  );
  assert.equal(
    versions.versionIdOfContent({ source: 'Y', sourcePid: '1', pageKey: null, contentKey: 'key-unknown' }),
    null,
    '无内容键可对版的字节不登记归属',
  );
  assert.equal(
    versions.versionIdOfContent({ source: 'Y', sourcePid: '1', pageKey: null, contentKey: null }),
    null,
  );
});
