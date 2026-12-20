// 708 + 第三阶段裁决第 3 项：已有图片点 2/3/4/5 只做一次本地移动（含画师根目录、数字目录与 old），
// 不重新下载、不产生第二份；.rot / .mpkg 配套文件与数据库记录同步，其他文件不动。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture } from './_fixture.js';
import { createLocalPlacement } from '../../../src/server/download/local-placement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { rotationSidecarOf } from '../../../src/server/library/naming.js';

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

test('708 local-placement 画师根目录已有图点 5：移动到 5 目录，.rot/.mpkg 随行，DB 同步', (t) => {
  const { f, pkgRoot, versionId, placeLocal } = setup(t);
  const bytes = Buffer.from('root-original-bytes');
  const sourceRel = `画师甲/${FILE_NAME}`;
  const sourceAbs = seedImage(f, sourceRel, bytes, versionId);
  fs.writeFileSync(rotationSidecarOf(sourceAbs), '90');
  const packageRel = `画师甲/${path.parse(FILE_NAME).name}.mpkg`;
  const packageAbs = path.join(pkgRoot, packageRel);
  fs.mkdirSync(path.dirname(packageAbs), { recursive: true });
  fs.writeFileSync(packageAbs, 'PKG-907');
  const otherAbs = path.join(f.libraryRoot, '画师甲/other.jpg');
  fs.writeFileSync(otherAbs, 'other');

  const target = placeLocal({ workId: WORK_ID, pageKey: null, artistId: 1, artistName: '画师甲', tier: 5 });
  assert.equal(target, `画师甲/5/${FILE_NAME}`);

  const targetAbs = path.join(f.libraryRoot, target);
  assert.deepEqual(fs.readFileSync(targetAbs), bytes, '原图字节不变');
  assert.equal(fs.existsSync(sourceAbs), false, '根目录不留第二份');
  assert.equal(fs.readFileSync(rotationSidecarOf(targetAbs), 'utf8'), '90', '.rot 随图移动');
  assert.equal(fs.existsSync(rotationSidecarOf(sourceAbs)), false, '旧 .rot 不残留');
  assert.equal(
    fs.readFileSync(path.join(pkgRoot, '画师甲/5', `${path.parse(FILE_NAME).name}.mpkg`), 'utf8'),
    'PKG-907',
    '.mpkg 随图进入同号包目录',
  );
  assert.equal(fs.existsSync(packageAbs), false, '旧 .mpkg 不残留');
  assert.equal(fs.readFileSync(otherAbs, 'utf8'), 'other', '同目录其他文件不动');
  const files = f.library.repo.listFiles(1);
  assert.equal(files.length, 1);
  assert.equal(files[0].rel_path, target);
  assert.equal(files[0].present, 1);
  assert.equal(f.repo.listTasks().length, 0, '移动不新建下载任务');
});

test('708 local-placement old 内已有图点 3：old 也移动，不重下不产生第二份', (t) => {
  const { f, versionId, placeLocal } = setup(t);
  const bytes = Buffer.from('old-original-bytes');
  const sourceRel = `画师甲/old/${FILE_NAME}`;
  const sourceAbs = seedImage(f, sourceRel, bytes, versionId);

  const target = placeLocal({ workId: WORK_ID, pageKey: null, artistId: 1, artistName: '画师甲', tier: 3 });
  assert.equal(target, `画师甲/3/${FILE_NAME}`);
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, target)), bytes);
  assert.equal(fs.existsSync(sourceAbs), false, 'old 内旧位置不再保留');
  assert.deepEqual(fs.readdirSync(path.join(f.libraryRoot, '画师甲/old')), [], 'old 目录搬空');
  assert.equal(f.repo.listTasks().length, 0, '不重新下载');
  assert.deepEqual(
    f.library.repo.listFiles(1).map((file) => [file.rel_path, file.present]),
    [[target, 1]],
  );
});

test('708 local-placement 根目录与数字目录存在相同内容副本：点 4 合并为一份', (t) => {
  const { f, versionId, placeLocal } = setup(t);
  const bytes = Buffer.from('same-bytes-both-copies');
  const rootAbs = seedImage(f, `画师甲/${FILE_NAME}`, bytes, versionId);
  const dupAbs = seedImage(f, `画师甲/2/${FILE_NAME}`, bytes, versionId);

  const target = placeLocal({ workId: WORK_ID, pageKey: null, artistId: 1, artistName: '画师甲', tier: 4 });
  assert.equal(target, `画师甲/4/${FILE_NAME}`);
  assert.deepEqual(fs.readdirSync(path.join(f.libraryRoot, '画师甲/4')), [FILE_NAME], '目标档只留一份');
  assert.equal(fs.existsSync(rootAbs), false);
  assert.equal(fs.existsSync(dupAbs), false);
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, target)), bytes);
  const present = f.library.repo.listFiles(1).filter((file) => file.present === 1);
  assert.equal(present.length, 1, '数据库只保留一条在盘记录');
  assert.equal(present[0].rel_path, target);
  assert.equal(f.library.repo.listFiles(1).length, 2, '被合并副本只标 present=0，不删历史行');
});

test('708 local-placement 已在目标档位：原样返回，不产生临时文件或二次移动', (t) => {
  const { f, versionId, placeLocal } = setup(t);
  const bytes = Buffer.from('already-in-tier');
  const relPath = `画师甲/5/${FILE_NAME}`;
  seedImage(f, relPath, bytes, versionId);

  const target = placeLocal({ workId: WORK_ID, pageKey: null, artistId: 1, artistName: '画师甲', tier: 5 });
  assert.equal(target, relPath);
  assert.deepEqual(fs.readdirSync(path.join(f.libraryRoot, '画师甲/5')), [FILE_NAME]);
  assert.deepEqual(f.library.repo.listFiles(1).map((file) => [file.rel_path, file.present]), [[relPath, 1]]);
});
