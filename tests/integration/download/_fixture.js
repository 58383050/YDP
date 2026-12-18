// B06 集成夹具：真实库服务 + 下载域接线（不启动网络，不访问外站）。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryWithScanner } from '../library/_library-with-scanner.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDownloadWorker } from '../../../src/server/download/worker.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadReadModel } from '../../../src/server/download/read-model.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { downloadSourceOf } from '../../../src/server/download/source-of.js';
import { extensionOfUrl } from '../../../src/server/download/naming.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

export async function tick() {
  await new Promise((resolve) => setImmediate(resolve));
}

async function settleQueue(queue) {
  const deadline = Date.now() + 2000;
  while (queue.length && Date.now() < deadline) {
    const next = queue.shift();
    if (typeof next === 'function') next();
    await tick();
  }
}

export function downloadIntegrationFixture(t, options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06i-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  let service = null;
  const queue = [];
  const schedule = options.schedule ?? ((fn, ms) => queue.push(typeof ms === 'number' && ms > 0 ? { fn, ms } : fn));
  const library = createLibraryWithScanner({
    db,
    identityRepo,
    config: { libraryRoot },
    schedule: (fn) => queue.push(fn),
    download: {
      abortForArtist: (artistId) => ({ aborted: repo.abortForArtist(artistId, clockNow()) }),
    },
  });
  const repo = createDownloadRepository(db);
  const runEpoch = 1;
  const readModel = createDownloadReadModel({ repo, runEpoch });
  const versions = createVersions(db);
  const clockNow = options.clock ?? (() => Date.now());
  const stopped = { value: false };
  let wake = () => {};
  let deferred = null;
  service = createDownloadUnitService({
    wake: () => wake(),
    repo,
    libraryRepo: library.repo,
    rootOf: () => library.pathConfig.root(),
    resolveCard: async (card) => {
      if (card.__unit) return card.__unit;
      const resolve = options.resolveCard ?? (async (card) => {
        const page = /^p(\d+)$/.exec(card.pageKey ?? '')?.[1] ?? '0';
        return {
          artistId: 1,
          artistName: '画师甲',
          sourcePid: String(card.workId),
          url: `https://i.pximg.net/img-original/img/2024/01/01/00/00/00/${card.workId}_p${page}.jpg`,
        };
      });
      return resolve(card);
    },
    clock: clockNow,
    runEpoch,
    versionIdOf: ({ workId, source, sourcePid, pageKey }) =>
      versions.versionIdBefore({ workId, source, sourcePid, pageKey }),
    archiveFolderOf: options.archiveFolderOf ?? (() => null),
    deferred: {
      hold: (c) => deferred.hold(c),
      release: (c) => deferred.release(c),
    },
  });
  deferred = createDeferredRequests({
    repo,
    schedule,
    request: service.retryDeferred,
  });
  const runner = createDownloadWorker({
    repo,
    rootOf: () => library.pathConfig.root(),
    libraryRepo: library.repo,
    transfer: options.transfer ?? (async () => ({ bytes: Buffer.from([1, 2, 3]) })),
    verifyOriginal: options.verifyOriginal ?? (async () => {}),
    schedule,
    clock: clockNow,
    runEpoch,
  });
  const stop = () => { stopped.value = true; };
  const resume = () => { stopped.value = false; wake(); };
  const activeCount = () => repo.listTasks().filter((task) => task.status === 'running').length;
  let draining = false;
  async function drainScheduled() {
    if (draining) return;
    draining = true;
    const deadline = Date.now() + 2000;
    while (queue.length && Date.now() < deadline) {
      const next = queue.shift();
      const fn = typeof next === 'function' ? next : next?.fn;
      if (typeof fn !== 'function') continue;
      await new Promise((resolve) => setTimeout(resolve, typeof next === 'object' ? next.ms : 0));
      fn();
      await tick();
    }
    draining = false;
  }
  wake = () => {
    if (!stopped.value) runner.wake();
  };
  t.after(async () => {
    stop();
    await settleQueue(queue);
    await drainScheduled();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return {
    dir,
    libraryRoot,
    db,
    identityRepo,
    library,
    repo,
    service: {
      requestCard: service.requestCard,
      abortForArtist: service.abortForArtist,
      start: runner.start,
    },
    panel: readModel.panel,
    history: readModel.history,
    controls: {
      request: (input) => service.requestCard(cardOf(input)),
      stop,
      resume,
      activeCount,
    },
  };
}

function cardOf(input) {
  if (!input || typeof input !== 'object') return input;
  if (Array.isArray(input.items)) return input;
  if (!(typeof input.url === 'string' && typeof input.targetRelPath === 'string')) return input;
  const slash = input.targetRelPath.replace(/\\/g, '/').lastIndexOf('/');
  const fileName = slash >= 0 ? input.targetRelPath.slice(slash + 1) : input.targetRelPath;
  const yande = /^yande\.re\s+(\S+)/.exec(fileName);
  const danbooru = /^D_(\S+)/.exec(fileName);
  const pixiv = /^(\d+)\s+p(\d+)\s+/.exec(fileName);
  const extension = extensionOfUrl(input.url) ?? input.ext;
  const sourcePid = String(
    input.sourcePid ?? (yande ? yande[1] : danbooru ? danbooru[1] : pixiv ? pixiv[1] : input.workId),
  );
  const source = downloadSourceOf(input.url);
  const url = source != null
    ? input.url
    : yande
      ? `https://files.yande.re/image/${sourcePid}.${extension}`
      : danbooru
        ? `https://cdn.donmai.us/original/ab/cd/${sourcePid}.${extension}`
        : `https://i.pximg.net/img-original/img/2024/01/01/00/00/00/${sourcePid}_p${input.pageIndex ?? 0}.${extension}`;
  return {
    workId: input.workId,
    pageKey: input.pageKey == null || input.pageKey === '' ? null : String(input.pageKey),
    __unit: {
      ...input,
      artistName: input.artistName ?? (slash >= 0 ? input.targetRelPath.slice(0, slash) : '画师甲'),
      sourcePid,
      url,
      ext: extension,
      tags: input.tags ?? [],
    },
  };
}

export function makeFolder(root, name, files) {
  const folder = path.join(root, name);
  fs.mkdirSync(folder, { recursive: true });
  for (const [file, bytes] of Object.entries(files)) fs.writeFileSync(path.join(folder, file), bytes);
}
