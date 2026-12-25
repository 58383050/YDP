// B06 M1 下载域夹具：临时库 + 临时图库目录 + 手工调度，不启动网络。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDownloadWorker } from '../../../src/server/download/worker.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadReadModel } from '../../../src/server/download/read-model.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { extensionOfUrl } from '../../../src/server/download/naming.js';
import { pageIndexOf } from '../../../src/server/platform/page-key.js';
import { downloadSourceOf } from '../../../src/server/download/source-of.js';
import { badRequest } from '../../../src/server/errors.js';

export function manualScheduler() {
  const queue = [];
  return {
    queue,
    schedule: (fn) => queue.push(fn),
    flush: async () => {
      let n = 0;
      while (queue.length && n < 64) {
        queue.shift()();
        n += 1;
        await tick();
      }
    },
    get size() {
      return queue.length;
    },
  };
}

export async function tick() {
  await new Promise((resolve) => setImmediate(resolve));
}

export function downloadFixture(t, options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(path.join(libraryRoot, '画师甲'), { recursive: true });
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const libraryRepo = createLibraryRepository(db);
  const schedule = options.schedule ?? manualScheduler();
  const transfers = [];
  const transfer =
    options.transfer ??
    ((task) =>
      new Promise((resolve, reject) => {
        transfers.push({ task, resolve, reject });
      }));
  let now = 1700000000000;
  const stopped = { value: false };
  const clock = () => {
    now += 1;
    return now;
  };
  const makeService = (overrides = {}) => {
    const repo = createDownloadRepository(db);
    const runEpoch = overrides.runEpoch ?? options.runEpoch ?? 1;
    const readModel = createDownloadReadModel({ repo, runEpoch });
    let wake = () => {};
    let deferred = null;
    const service = createDownloadUnitService({
      wake: () => wake(),
      repo,
      libraryRepo,
      rootOf: () => libraryRoot,
      resolveCard: async (card) => {
        if (card.__unit) return card.__unit;
        const resolve = overrides.resolveCard ?? options.resolveCard;
        return typeof resolve === 'function' ? resolve(card) : null;
      },
      versionIdOf: overrides.versionIdOf ?? options.versionIdOf,
      clock,
      runEpoch,
      deferred: {
        hold: (c) => deferred.hold(c),
        release: (c) => deferred.release(c),
      },
    });
    deferred = createDeferredRequests({
      repo,
      schedule: schedule.schedule,
      request: service.retryDeferred,
    });
    const runner = createDownloadWorker({
      repo,
      rootOf: () => libraryRoot,
      libraryRepo,
      transfer: overrides.transfer ?? transfer,
      verifyOriginal: overrides.verifyOriginal ?? options.verifyOriginal ?? (async () => {}),
      schedule: schedule.schedule,
      clock,
      runEpoch,
      concurrency: overrides.concurrency ?? options.concurrency ?? 4,
    });
    const activeCount = () => repo.listTasks().filter((task) => task.status === 'running').length;
    wake = () => {
      if (!stopped.value) runner.wake();
    };
    return {
      ...service,
      abortForArtist: (artistId) => ({ aborted: repo.abortForArtist(artistId, clock()) }),
      start: runner.start,
      stopTask: (taskId) => {
        const stopped = repo.abortTask(Number(taskId), clock());
        runner.stop(Number(taskId));
        return { stopped };
      },
      repo,
      panel: readModel.panel,
      history: readModel.history,
      controls: {
        request: (input) => service.requestCard(cardOf(normalizeUnit(input))),
        activeCount,
        stop: () => { stopped.value = true; schedule.queue.length = 0; },
        resume: () => { stopped.value = false; },
      },
    };
  };
  const service = makeService();
  const repo = service.repo;
  t.after(() => {
    service.controls.stop();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  function seedLocal(relPath, bytes) {
    const abs = path.join(libraryRoot, relPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, bytes);
    libraryRepo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1 });
    return abs;
  }

  return { dir, libraryRoot, db, libraryRepo, repo, service, restart: makeService, controls: service.controls, schedule, transfers, seedLocal, clock };
}

export function request(overrides = {}) {
  return {
    artistId: 1,
    workId: 144510338,
    pageIndex: 0,
    ext: 'jpg',
    url: 'https://example.test/144510338.jpg',
    targetRelPath: '画师甲/144510338 p0 画师甲.jpg',
    ...overrides,
  };
}

function normalizeUnit(input) {
  const source = downloadSourceOf(input.url);
  const ext = input.ext ?? 'jpg';
  if (source != null) return input;
  const page = input.pageKey || `p${input.pageIndex ?? 0}`;
  return {
    ...input,
    url: `https://i.pximg.net/img-original/img/2024/01/01/00/00/00/${input.workId}_p${input.pageIndex ?? 0}.${ext}`,
    ext,
    targetRelPath: `画师甲/${input.workId} ${page} 画师甲.${ext}`,
  };
}

function cardOf(unit) {
  const slash = String(unit.targetRelPath ?? '').replace(/\\/g, '/').lastIndexOf('/');
  const fileName = slash >= 0 ? String(unit.targetRelPath).slice(slash + 1) : String(unit.targetRelPath ?? '');
  const yande = /^yande\.re\s+(\S+)/.exec(fileName);
  const danbooru = /^D_(\S+)/.exec(fileName);
  const pixiv = /^(\d+)[_ ]p(\d+)[. ]/.exec(fileName);
  const sourcePid = String(
    unit.sourcePid ?? (yande ? yande[1] : danbooru ? danbooru[1] : pixiv ? pixiv[1] : unit.workId),
  );
  const pageKey = unit.pageKey == null || unit.pageKey === '' ? null : String(unit.pageKey);
  return {
    workId: unit.workId,
    pageKey,
    force: unit.force === true,
    tier: unit.tier ?? null,
    angle: unit.angle ?? 0,
    __unit: {
      ...unit,
      artistId: unit.artistId,
      artistName: unit.artistName ?? (slash >= 0 ? String(unit.targetRelPath).slice(0, slash) : '画师甲'),
      sourcePid,
      url: downloadSourceOf(unit.url) != null
        ? unit.url
        : yande
          ? `https://files.yande.re/image/${sourcePid}${extensionOfUrl(unit.url) ? `.${extensionOfUrl(unit.url)}` : ''}`
          : danbooru
            ? `https://cdn.donmai.us/original/ab/cd/${sourcePid}.${extensionOfUrl(unit.url) ?? unit.ext}`
            : unit.url,
      ext: unit.ext,
      tags: unit.tags ?? [],
    },
  };
}
