import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryServices } from '../../../src/server/library/routes.js';

// 第6阶段真实异常补证：启动扫描带 onIndexed 时，routes.js 先做一次
// presence.verifyPresence，随后返回结果时又做一次。真实图库约 190710 个封面/原图，
// 这不是简单的重复请求，而是同一启动轮对同一批本地文件做两次全量存在性核查。
// 测试用虚拟 150 文件图库，逐次记录 stat 和 listAllFiles，不读取生产文件。
const FILE_COUNT = 150;

function dirent(name, directory) {
  return {
    name,
    isDirectory: () => directory,
    isFile: () => !directory,
  };
}

function virtualLibrary({ onIndexed }) {
  const db = openDatabase(':memory:');
  migrate(db);
  const identity = createIdentityRepository(db);
  const artistId = identity.createArtist();
  const root = path.resolve('virtual-phase6-library');
  const folder = 'artist';
  const names = Array.from({ length: FILE_COUNT }, (_, index) => `${101 + index} p0 ${folder}.jpg`);
  const filePaths = new Set(names.map(name => path.join(root, folder, name)));
  let fileStats = 0;
  let listCalls = 0;

  const promises = {
    async stat(target) {
      if (filePaths.has(target)) {
        fileStats += 1;
        return { isFile: () => true, isDirectory: () => false };
      }
      return { isFile: () => false, isDirectory: () => true };
    },
    async readdir(target) {
      if (target === root) return [dirent(folder, true)];
      if (target === path.join(root, folder)) return names.map(name => dirent(name, false));
      const error = new Error('not_found');
      error.code = 'ENOENT';
      throw error;
    },
    async readFile() {
      return Buffer.from([1, 2, 3, 4]);
    },
  };
  const fsOps = {
    promises,
    statSync: target => {
      if (filePaths.has(target)) return { isFile: () => true, isDirectory: () => false };
      return { isFile: () => false, isDirectory: () => true };
    },
    readdirSync: target => target === root ? [dirent(folder, true)] : names.map(name => dirent(name, false)),
    readFileSync: () => Buffer.from([1, 2, 3, 4]),
    existsSync: () => true,
    realpathSync: { native: target => target },
    writeFileSync() {},
    rmSync() {},
  };

  const services = createLibraryServices({
    db,
    identityRepo: identity,
    config: { libraryRoot: root },
    fsOps,
    schedule: fn => setImmediate(fn),
    attributionRepo: null,
    repairApproval: null,
    download: null,
    crawl: null,
  });
  services.repo.upsertFolder({ artistId, relPath: folder });
  for (let index = 0; index < FILE_COUNT; index += 1) {
    services.repo.upsertFile({
      artistId,
      relPath: `${folder}/${names[index]}`,
      present: 1,
      owned: 1,
      contentKey: `content-${index}`,
      versionId: null,
      stamp: null,
    });
  }
  const originalList = services.repo.listAllFiles.bind(services.repo);
  services.repo.listAllFiles = () => {
    listCalls += 1;
    return originalList();
  };
  return {
    db,
    services,
    onIndexed,
    counters: () => ({ fileStats, listCalls }),
  };
}

test('phase6 live 启动带待核样本时不得对同一图库做两次全量存在性核查（红态）', async context => {
  const fixture = virtualLibrary({ onIndexed: async () => {} });
  context.after(() => fixture.db.close());
  const result = await fixture.services.verifyAtStartup(fixture.onIndexed);
  const counts = fixture.counters();
  context.diagnostic(`phase6 startup presence counts ${JSON.stringify(counts)}`);

  assert.ok(result && !result.scan.frozen, '启动扫描必须在非冻结状态下完成');
  assert.equal(result.presence.checked, FILE_COUNT, '最终核查仍应覆盖全部在盘文件');
  assert.ok(
    counts.listCalls <= 1,
    `一次启动核查不得重复列全量 local_file；实际 listAllFiles=${counts.listCalls}，`
      + `stat=${counts.fileStats}`,
  );
  assert.ok(
    counts.fileStats <= FILE_COUNT * 2 + 4,
    `扫描后只应再核查一次全部文件；实际 stat=${counts.fileStats}，`
      + `扫描+一次核查上限=${FILE_COUNT * 2}`,
  );
});

test('phase6 live 无待核样本的启动扫描只核查一次（绿态对照）', async context => {
  const fixture = virtualLibrary({ onIndexed: undefined });
  context.after(() => fixture.db.close());
  const result = await fixture.services.verifyAtStartup();
  const counts = fixture.counters();
  assert.ok(result && !result.scan.frozen);
  assert.equal(result.presence.checked, FILE_COUNT);
  assert.equal(counts.listCalls, 1, '无 onIndexed 路径不得重复列全量');
  assert.ok(counts.fileStats <= FILE_COUNT * 2 + 4, '无 onIndexed 路径只允许一次最终核查');
});
