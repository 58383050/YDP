// 708 + 第三阶段裁决第 3 项：数字档移动失败必须整次回滚——图片、.mpkg、目录与数据库记录保持原样，
// 不留下半搬状态、临时文件或第二份副本。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture } from './_fixture.js';
import { createLocalPlacement } from '../../../src/server/download/local-placement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

const WORK_ID = 907;
const FILE_NAME = 'yande.re 907 画师甲 tag.jpg';

function setup(t) {
  const f = downloadIntegrationFixture(t);
  f.db.prepare('INSERT INTO work (id, created_at) VALUES (?, 1)').run(WORK_ID);
  const versions = createVersions(f.db);
  const versionId = versions.insertVersion({
    workId: WORK_ID,
    source: 'Y',
    sourcePid: '907',
    resolution: '2000x1000',
    pageKey: null,
    pageBasis: null,
    now: 2,
  });
  f.library.repo.upsertFolder({ artistId: 1, relPath: '画师甲' });
  const pkgRoot = path.join(f.dir, 'packages');
  fs.mkdirSync(pkgRoot, { recursive: true });
  f.library.pathConfig.setPackageRoot(pkgRoot);
  const placeLocal = createLocalPlacement({ library: f.library, versions, repo: f.repo, publish: () => {} });
  return { f, pkgRoot, versionId, placeLocal };
}

function seedImage(f, relPath, bytes, versionId) {
  const abs = path.join(f.libraryRoot, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
  f.library.repo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1, versionId });
  return abs;
}

test('708 local-placement 回滚：重复副本 .mpkg 内容冲突时图片、包与 DB 全部还原', (t) => {
  const { f, pkgRoot, versionId, placeLocal } = setup(t);
  const bytes = Buffer.from('same-image-two-copies');
  const rootRel = `画师甲/${FILE_NAME}`;
  const dupRel = `画师甲/2/${FILE_NAME}`;
  const rootAbs = seedImage(f, rootRel, bytes, versionId);
  const dupAbs = seedImage(f, dupRel, bytes, versionId);
  const pkgName = `${path.parse(FILE_NAME).name}.mpkg`;
  const rootPkg = path.join(pkgRoot, '画师甲', pkgName);
  const dupPkg = path.join(pkgRoot, '画师甲/2', pkgName);
  fs.mkdirSync(path.dirname(rootPkg), { recursive: true });
  fs.mkdirSync(path.dirname(dupPkg), { recursive: true });
  fs.writeFileSync(rootPkg, 'PKG-PRIMARY');
  fs.writeFileSync(dupPkg, 'PKG-DUPLICATE-DIFFERENT');

  assert.throws(
    () => placeLocal({ workId: WORK_ID, pageKey: null, artistId: 1, artistName: '画师甲', tier: 5 }),
    (err) => err.status === 409 && /target_conflict/.test(err.message),
    '目标包已存在且内容不同必须拒绝',
  );

  assert.deepEqual(fs.readFileSync(rootAbs), bytes, '根目录原图未被移动');
  assert.deepEqual(fs.readFileSync(dupAbs), bytes, '数字目录副本未被丢弃');
  assert.equal(fs.existsSync(path.join(f.libraryRoot, '画师甲/5')), false, '目标档目录被回滚移除');
  assert.equal(fs.readFileSync(rootPkg, 'utf8'), 'PKG-PRIMARY', '主 .mpkg 回到原位置');
  assert.equal(fs.readFileSync(dupPkg, 'utf8'), 'PKG-DUPLICATE-DIFFERENT', '副本 .mpkg 保持原样');
  assert.equal(fs.existsSync(path.join(pkgRoot, '画师甲/5')), false, '包目标目录被回滚移除');
  assert.deepEqual(
    f.library.repo.listFiles(1).map((file) => [file.rel_path, file.present]).sort(),
    [[dupRel, 1], [rootRel, 1]].sort(),
    '数据库记录保持原样',
  );
  const leftovers = fs.readdirSync(path.join(f.libraryRoot, '画师甲')).filter((name) => name.includes('.tmp') || name.includes('.part-'));
  assert.deepEqual(leftovers, [], '不留下临时文件');
});

test('708 local-placement 回滚：目标档位被同名文件占用时拒绝且原图与 DB 不变', (t) => {
  const { f, versionId, placeLocal } = setup(t);
  const bytes = Buffer.from('root-image');
  const rootRel = `画师甲/${FILE_NAME}`;
  const rootAbs = seedImage(f, rootRel, bytes, versionId);
  const blocker = path.join(f.libraryRoot, '画师甲/5');
  fs.writeFileSync(blocker, 'not-a-directory');

  assert.throws(
    () => placeLocal({ workId: WORK_ID, pageKey: null, artistId: 1, artistName: '画师甲', tier: 5 }),
    (err) => err.status === 409 && /target_conflict/.test(err.message),
  );
  assert.deepEqual(fs.readFileSync(rootAbs), bytes);
  assert.equal(fs.readFileSync(blocker, 'utf8'), 'not-a-directory');
  assert.deepEqual(f.library.repo.listFiles(1).map((file) => [file.rel_path, file.present]), [[rootRel, 1]]);
});
// 708 + 第三阶段裁决第 3 项：移动已落盘、但数据库转移写入失败时，同一事务与操作日志
// 必须把文件、目录与数据库全部还原，不允许半搬或第二份。
test('708 local-placement 回滚：文件已移动后 DB 转移失败同样整次还原', (t) => {
  const { f, versionId } = setup(t);
  const bytes = Buffer.from('db-failure-image');
  const rootRel = `画师甲/${FILE_NAME}`;
  const rootAbs = seedImage(f, rootRel, bytes, versionId);
  const failingRepo = {
    ...f.library.repo,
    transferFile() {
      throw new Error('db_transfer_failed');
    },
  };
  const placeLocal = createLocalPlacement({
    library: { ...f.library, repo: failingRepo },
    versions: createVersions(f.db),
    repo: f.repo,
    publish: () => {},
  });

  assert.throws(
    () => placeLocal({ workId: WORK_ID, pageKey: null, artistId: 1, artistName: '画师甲', tier: 5 }),
    /db_transfer_failed/,
  );
  assert.deepEqual(fs.readFileSync(rootAbs), bytes, '原图回到原路径且内容不变');
  assert.equal(fs.existsSync(path.join(f.libraryRoot, '画师甲/5')), false, '新建目标目录被回滚移除');
  assert.deepEqual(
    f.library.repo.listFiles(1).map((file) => [file.rel_path, file.present]),
    [[rootRel, 1]],
    '数据库事务回滚，行仍在原路径',
  );
  const leftovers = fs.readdirSync(path.join(f.libraryRoot, '画师甲')).filter((name) => name.includes('.tmp') || name.includes('.part-'));
  assert.deepEqual(leftovers, [], '不留下临时文件');
});
