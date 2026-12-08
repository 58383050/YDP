// B06 M4 补回域集成夹具：真实库服务 + 真实下载仓储/执行器/嗅探准入 + 真实待确认登记，
// 手工调度、不连网。图片字节由 sharp 现场生成；取件与卡片身份解析由用例注入。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createRestoreRoutes } from '../../../src/server/restore/routes.js';
import { listenFree } from '../_listen.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryServices } from '../../../src/server/library/routes.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDownloadWorker } from '../../../src/server/download/worker.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { assertOriginalAdmission } from '../../../src/server/download/size-admission.js';
import { freeNameOf } from '../../../src/server/download/occupancy.js';
import { createRestoreWiring } from '../../../src/server/wiring/restore-domain.js';

export const tick = () => new Promise((resolve) => setImmediate(resolve));

export async function until(done) {
  for (let i = 0; i < 800 && !done(); i += 1) {
    await tick();
    // 真实传输/编码在 libuv 线程池完成，纯 setImmediate 连转会在结果回来前耗尽轮次。
    if (i % 10 === 9) await new Promise((resolve) => setTimeout(resolve, 2));
  }
}

export const NOT_IMAGE = Buffer.from('<html>blocked</html>');
export const goodImage = (width = 1800, height = 800) =>
  sharp({ create: { width, height, channels: 3, background: '#fff' } }).png().toBuffer();

export function restoreFixture(t, { transfer, cards = [], artists = 1 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06m4-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  let db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const queue = [];
  const schedule = (fn) => queue.push(fn);
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot }, schedule, download: { abortForArtist: () => ({}) } });
  const repo = createDownloadRepository(db);
  const clock = () => Date.now();
  const published = [];
  let service = null;
  let deferred = null;
  let wake = () => {};
  let activeCount = () => 0;
  const resolveCard = async (card) => {
    const page = /^p(\d+)$/.exec(card.pageKey ?? '')?.[1] ?? '0';
    return {
      artistId: 1,
      artistName: '画师甲',
      sourcePid: String(card.workId),
      url: `https://i.pximg.net/img-original/img/2024/01/01/00/00/00/${card.workId}_p${page}.png`,
    };
  };
  let restore;
  service = createDownloadUnitService({
    wake: () => wake(),
    repo,
    libraryRepo: library.repo,
    rootOf: () => library.pathConfig.root(),
    resolveCard,
    clock,
    runEpoch: 1,
    onDeferredAdmitted: (member) => restore?.pending.bindMemberTask(member),
    deferred: {
      hold: (c) => deferred.hold(c),
      release: (c) => {
        if (deferred.release(c)) restore?.pending.onTaskSettled();
      },
    },
  });
  deferred = createDeferredRequests({ repo, schedule, request: service.retryDeferred });
  restore = createRestoreWiring({
    db,
    library,
    identityRepo,
    waterfallOf: () => ({ cardsOf: (artistId) => cards.filter((card) => card.artistId === artistId) }),
    clock,
    publish: (detail) => published.push(detail),
    pendingDir: path.join(dir, 'restore-pending'),
    requestCard: (card) => service.requestCard(card),
    freeNameFor: (relPath) => freeNameOf({ root: libraryRoot, relPath, repo, libraryRepo: library.repo }),
    isMemberInFlight: (member) => repo.isMemberInFlight(member),
    completeTask: (taskId, meta) => repo.completeConfirmed(taskId, { ...meta, runEpoch: 1 }),
  });
  for (let i = 0; i < artists; i += 1) identityRepo.createArtist();
  const runner = createDownloadWorker({
    repo,
    rootOf: () => library.pathConfig.root(),
    libraryRepo: library.repo,
    transfer: transfer ?? (async () => ({ bytes: await goodImage() })),
    verifyOriginal: assertOriginalAdmission,
    schedule,
    clock,
    runEpoch: 1,
    onUnreadable: restore.pending.intake,
    onTaskSettled: () => restore.pending.onTaskSettled(),
    observeActivity: (fn) => {
      activeCount = fn;
    },
  });
  wake = runner.wake;
  runner.start();
  t.after(async () => {
    await until(
      () =>
        activeCount() === 0 &&
        repo.listTasks().every((task) => !['pending', 'running'].includes(task.status)),
    );
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { dir, libraryRoot, db, repo, library, service, restore, queue, published, pendingDir: path.join(dir, 'restore-pending') };
}

export async function serveRestore(t, f) {
  const server = http.createServer(createHandler({ routes: createRestoreRoutes(f.restore), staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => server.close());
  return (method, url, body) =>
    fetch(`http://127.0.0.1:${port}${url}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
}

export const pngCard = (overrides = {}) => ({
  workId: 8201,
  pageKey: 'p0',
  artistId: 1,
  sources: [{ source: 'P', sourcePid: '8201', originUrl: 'https://www.pixiv.net/artworks/8201', status: 'ok', postedAt: 1 }],
  relPath: null,
  owned: null,
  present: null,
  downloadState: 'not_downloaded',
  ...overrides,
});
