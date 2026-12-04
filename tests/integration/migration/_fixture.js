// 迁移集成夹具：真实图库目录与真实文件 I/O。composeJob 供需要注入中断/容量事实的用例拼装，
// restart 走生产装配（构造即续传）。
import fs from 'node:fs';
import path from 'node:path';
import { createCheckpoint } from '../../../src/server/migration/checkpoint.js';
import { createCopier } from '../../../src/server/migration/copy.js';
import { createMigrationJob } from '../../../src/server/migration/job.js';
import { createPreflight } from '../../../src/server/migration/preflight.js';
import { createMigrationSwitch } from '../../../src/server/migration/switch.js';
import { createMigrationWiring } from '../../../src/server/wiring/migration-domain.js';
import { A, B, libraryFixture, makeFolder } from '../library/_fixture.js';

export async function migrationFixture(t, options) {
  const lib = libraryFixture(t, options);
  makeFolder(lib.libraryRoot, 'alice', { '101 alice.jpg': A, '102 alice.jpg': B });
  await lib.services.scanner.scan();
  return { ...lib, dataDir: path.join(lib.dir, 'data'), target: path.join(lib.dir, 'moved') };
}

// 图库与包目录两根都配置好的作业夹具；roots 为两根受控复制的请求。
export async function twoRoots(t) {
  const fx = await migrationFixture(t);
  const packageRoot = path.join(fx.dir, 'mpkg');
  const packageTarget = path.join(fx.dir, 'mpkg-moved');
  makeFolder(packageRoot, 'alice', {
    '101 alice.mpkg': Buffer.from([0, 255, 1]),
    '102 alice.bin': Buffer.from([2, 0, 3]),
  });
  fx.services.pathConfig.setPackageRoot(packageRoot);
  const roots = [
    { root: 'gallery', mode: 'copy', target: fx.target },
    { root: 'package', mode: 'copy', target: packageTarget },
  ];
  return { ...fx, packageRoot, packageTarget, roots };
}

export function composeJob(fx, { copyFile, statfs, savers = [], switcher } = {}) {
  const { pathConfig, presence, repo } = fx.services;
  const checkpoint = createCheckpoint({ dataDir: fx.dataDir });
  const preflight = createPreflight({ pathConfig, libraryRepo: repo, statfs });
  const job = createMigrationJob({
    checkpoint,
    preflight,
    copier: createCopier({ copyFile }),
    switcher: switcher ?? createMigrationSwitch({ pathConfig }),
    saversBusy: () => savers.some((s) => s.busyCount() > 0),
    resumeSavers: () => savers.forEach((s) => s.resume()),
    onSwitched: async () => {
      await presence.verifyPresence();
      return { added: 0, removed: 0 };
    },
  });
  return { checkpoint, preflight, job };
}

export function restart(fx, publishPanel = () => {}) {
  const wiring = createMigrationWiring({
    dataDir: fx.dataDir,
    library: fx.services,
    publishPanel,
    importDomain: { isImportPending: () => false, registerWorker() {} },
  });
  const status = wiring.routes.find((r) => r.path === '/api/migration/status').handler;
  return { wiring, status };
}

export async function settle(status) {
  for (let i = 0; i < 1000; i += 1) {
    const current = status();
    if (!['copying', 'verifying', 'switching'].includes(current.state)) return current;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('migration did not settle');
}

// 第 failAt 次复制时模拟磁盘断开（默认第一个文件完成后），留下可续传的检查点。
export async function interrupted(fx, roots = [{ root: 'gallery', mode: 'copy', target: fx.target }], failAt = 2) {
  let copies = 0;
  const { job } = composeJob(fx, {
    copyFile: async (from, to) => {
      copies += 1;
      if (copies >= failAt) throw Object.assign(new Error('disconnected'), { code: 'EIO' });
      await fs.promises.copyFile(from, to);
    },
  });
  await job.start({ roots });
  return settle(job.status);
}
