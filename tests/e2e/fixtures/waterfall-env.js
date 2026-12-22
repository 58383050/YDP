// B05 M2 E2E 夹具（方案 §2.3/§14.2 waterfall-env.js）：进程内真实服务——真实 API
// （createHandler）+ 临时真库（migrate 全量至 016）+ dist/web 静态托管。装配与组合根
// main.js 同型（identity/panel/waterfall/dashboard-prefs/crawl 路由真装配）；播种经既有
// 域内真实写者（与 _waterfall-fixture 同口径，无一处直写 SQL 语义旁路）。reveal 的 spawn
// 为注入桩（本机动作不真开资源管理器），调用记录暴露给用例断言（seq 24 次落点）。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createSocietyServices } from '../../../src/server/identity/societies.js';
import { createLibraryRoutes, createLibraryServices } from '../../../src/server/library/routes.js';
import { createNotificationWiring } from '../../../src/server/wiring/notification-domain.js';
import { notificationFeed } from '../../../src/server/notifications/routes.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createDashboardServices } from '../../../src/server/crawl/dashboard-services.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createEventStream, COVER_READY, DOWNLOAD_CHANGED, IDENTITY_CHANGED, PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createArtistCrawlRead } from '../../../src/server/crawl/artist-panel-read.js';
import { createArtistNewSiteRead } from '../../../src/server/waterfall/new-site-ack.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createCrawlRoutes } from '../../../src/server/crawl/routes.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createMigrationWiring } from '../../../src/server/wiring/migration-domain.js';
import { isManaged } from '../../../src/server/crawl/scope.js';
import { createAccountHealthServices, createAccountHealthRoutes } from '../../../src/server/account-health/routes.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { buildClusters } from '../../../src/server/similarity/cluster.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { usableSession } from '../../../src/server/platform/sessions.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';
import { createPreviewRoutes } from '../../../src/server/preview/routes.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../../integration/_listen.js';

// 有效 PNG（2×2，RGB；测试侧常量，供 /api/preview/hd 返回真实可解码字节）。
export const PNG_2PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC',
  'base64',
);

const STATIC_ROOT = path.resolve(
  process.env.R275_E2E_WEB_ROOT ?? fileURLToPath(new URL('../../../dist/web', import.meta.url)),
);

export async function startWaterfallEnv({ now = 1700000000000, identifyBaseUrl, identityEvents = false } = {}) {
  const clock = () => now;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wf-e2e-'));
  const db = openDatabase(path.join(dir, 'e2e.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const libRoot = path.join(dir, 'lib-root');
  const library = createLibraryServices({ db, identityRepo, config: { libraryRoot: libRoot } });
  const libraryRepo = library.repo;
  const crawlRepo = createCrawlRepository(db);
  const stream = createEventStream();
  const migration = createMigrationWiring({
    dataDir: dir, library,
    importDomain: { registerWorker() {} },
    publishPanel: (detail) => stream.publish(PANEL_CHANGED, detail),
  });
  const health = createAccountHealthServices({
    db,
    clock,
    publish: (detail) => stream.publish(PANEL_CHANGED, detail),
    baseUrl: 'http://127.0.0.1:9', // 本面无平台出网路径（只读本地 /api），占位基址不被消费
  });
  // seq 24/696：spawn 注入桩——本机动作不真开资源管理器，调用记录供用例断言
  const spawnCalls = [];
  const spawn = (...args) => spawnCalls.push(args);
  const crawlVersions = createVersions(db);
  // B05 M4：域与 reveal 各构造一次（与组合根 §4.1 同型）；预览取图链 routes→cache→hd，
  // 远端适配器注入「离线如实失败」桩（本 env 只验本地原图与失败面，不触外网）。
  // 相似域读面（簇成员随卡片出料）：与组合根同型——域只收 read 面，不把仓库对象当读面。
  const similarityRepo = createSimilarityStores(db, { clock });
  const waterfallDomain = createWaterfallDomain({
    db,
    identityRepo,
    crawlRepo,
    libraryRepo,
    adapterRegistry: createAdapterRegistry(db),
    similarityRead: similarityRepo.ports.read,
    clock,
  });
  const reveal = createReveal({ libraryRoot: () => libRoot, spawn });
  const offlineClients = () => ({
    fetchPosts: async () => ({ ok: false, outcome: 'connection', works: [] }),
    fetchIllustPages: async () => ({ ok: false, outcome: 'connection', pages: [] }),
  });
  const { fetchPreview } = createHdFetcher({
      factsOf: waterfallDomain.repository.previewFacts,
      priority: createPriorityResolver(db),
      clients: offlineClients,
      session: usableSession,
      readBytes: (relPath) => fs.readFileSync(path.join(libRoot, relPath)),
  });
  const previewCache = createPreviewCache({ fetchPreview });
  const routes = [
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
    ...createLibraryRoutes({ services: library }),
    ...migration.routes,
    ...(identityEvents ? createNotificationWiring({
      db, repo: identityRepo, crawlRepo, clock,
      review: { listView: () => ({ items: [] }), sourceHref: () => null },
      faultNotices: () => [],
    }) : [notificationFeed(() => [])]),
    ...createIdentityRoutes({
      repo: identityRepo,
      publish: identityEvents ? detail => stream.publish(IDENTITY_CHANGED, detail) : undefined,
    }),
    ...createIdentifyRoutes({ repo: identityRepo, baseUrl: identifyBaseUrl, clientFor: createPlatformClientFactory(db) }),
    ...createPanelRoutes({
      repo: identityRepo, health: health.repo, stream, societies: createSocietyServices(identityRepo),
      readCrawl: () => createArtistCrawlRead(db),
      readNewSite: () => createArtistNewSiteRead(db),
      artistIdsForWork: libraryRepo.artistIdsForWork,
      platformBaseUrl: identifyBaseUrl,
      folderPaths: () => new Map(libraryRepo.listFolders().map(row => [row.artist_id, reveal.absolutePathOf(row.rel_path)])),
    }),
    ...createCrawlRoutes({
      observer: createPortObserver({ repository: crawlRepo, pool: createPortPool(), clock }),
      queue: createRescanQueue({ repository: crawlRepo, clock }),
      isManaged: (artistId) => isManaged(identityRepo.getFetchScope(artistId)),
    }),
    ...createAccountHealthRoutes({ services: health }),
    ...createDashboardServices({ db, repository: crawlRepo, listVersions: crawlVersions.listByWork, identity: identityRepo, clock }),
    ...createWaterfallRoutes({ domain: waterfallDomain, reveal, publishPanel: (detail) => stream.publish(PANEL_CHANGED, detail) }),
    ...createCoverRoutes({
      generator: {
        getCover: () => ({ contentType: 'image/png', bytes: PNG_2PX }),
        schedule: () => ({ scheduled: 0 }),
      },
      viewItemsOf: () => [],
    }),
    ...createPreviewRoutes({ cache: previewCache, fetchPreview }),
  ];
  const server = http.createServer(createHandler({ routes, staticRoot: STATIC_ROOT }));
  const port = await listenFree(server);
  const baseUrl = `http://127.0.0.1:${port}`;

  let batchSeq = 0;
  function writeLib(relPath, bytes) {
    const target = path.join(libRoot, relPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
  }
  const seed = {
    artist({ selected = true } = {}) {
      const artistId = identityRepo.createArtist({ status: 'confirmed' });
      if (selected) identityRepo.setSelection(artistId, true);
      return artistId;
    },
    round() {
      batchSeq += 1;
      return crawlRepo.createRound({ batchId: `batch-${batchSeq}`, kind: 'incremental', startedAt: clock() });
    },
    release({ roundId, artistId, source, workId }) {
      const row = crawlRepo.recordWork({ roundId, source, workId, artistId, releaseState: 'candidate', now: clock() });
      crawlRepo.setWorkReleaseState(row.id, 'released');
      return row.id;
    },
    work({ source = 'Y', sourcePid, originUrl = null, postedAt = null, tags = null, resolution = '800x600', pages = null }) {
      const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(clock()).lastInsertRowid;
      db.prepare(
        'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).run(workId, source, String(sourcePid), 'available', originUrl, postedAt);
      // pages＝多页作品（seq 646 一页一卡）：逐页登记版本行；缺省＝单页卡（page_key NULL）。
      const versions = pages ?? [{ pageKey: null, resolution }];
      for (const page of versions) {
        db.prepare(
          'INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run(workId, source, String(sourcePid), page.resolution ?? resolution, page.pageKey, null, clock());
      }
      if (tags) {
        db.prepare('INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, ?)').run(
          workId,
          JSON.stringify(tags),
          source,
          clock(),
        );
      }
      return workId;
    },
    localFile({ artistId, relPath, present = 1, owned = 0, bytes = null, versionId = null }) {
      libraryRepo.upsertFile({ artistId, relPath, present, owned, versionId });
      if (bytes) writeLib(relPath, bytes); // 记录与盘上文件同源播种（预览读字节的真实前提）
    },
    versionIdOf(workId, pageKey = null) {
      return crawlVersions.versionRows(workId).find((version) => version.pageKey === pageKey).id;
    },
    // 相似簇：经 017 域唯一写者落一轮已完成事实（同轮全部成员一簇，成员两两 match）。
    cluster({ artistId, workIds }) {
      const cards = workIds.map((workId) => ({ workId, pageKey: null, qualifiedNew: 0 }));
      const { roundId } = similarityRepo.rounds.startRound({ artistId, cards, relatedRoundId: null });
      for (let i = 1; i < cards.length; i += 1) {
        similarityRepo.pairs.savePairFact({
          artistId,
          roundId,
          workId: cards[0].workId,
          pageKey: null,
          peerWorkId: cards[i].workId,
          peerPageKey: null,
          pairResult: 'match',
          pairState: 'completed',
          pairOrigin: 'new',
        });
      }
      const facts = similarityRepo.pairs.listPairFacts(roundId);
      const clusters = buildClusters({ artistId, pages: cards, pairFacts: facts });
      similarityRepo.commit.materializeRunningClusters({ roundId, build: () => clusters });
      similarityRepo.commit.completeRound({ roundId, build: () => clusters, decide: () => false });
      return { roundId, clusterId: clusters[0]?.id ?? null };
    },
    // 盘上文件单独播种（不经 local_file 记录的场景，如命名不匹配的文件）
    writeLib,
  };

  return {
    baseUrl,
    db,
    dir,
    libRoot, // seq 24 断言面：reveal 目标＝library_root＋rel_path 唯一解析
    identityRepo,
    libraryRepo,
    crawlRepo,
    seed,
    coverReady: (detail) => stream.publish(COVER_READY, detail),
    downloadChanged: () => stream.publish(DOWNLOAD_CHANGED, { kind: 'changed' }),
    spawnCalls, // seq 24 断言面（服务端 spawn 注入桩的调用记录）
    async close() {
      // 浏览器 keep-alive 连接会让 server.close 一直等：主动断开现存连接后再收尾。
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
      db.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    },
  };
}

// 标准播种：1 位勾选画师 + 1 轮 + N 张已发布作品（比例/标签/下载态/来源直达覆盖 M2 断言面）。
// postedAt 递增（旧→新排序可见）；sourcePid 递增（同时间并列打破可见）。
export async function seedWaterfall(env, { count = 12, linkLocalVersions = false, localOwned = 1 } = {}) {
  const artistId = env.seed.artist();
  const round = env.seed.round();
  const firstSourcePid = 100;
  const workIds = [];
  for (let i = 0; i < count; i += 1) {
    const sourcePid = firstSourcePid + i;
    const resolution = i % 3 === 0 ? '800x600' : i % 3 === 1 ? '600x900' : '900x500';
    const tags = ['touhou', 'hakurei_reimu', `tag_${i % 4}`];
    const workId = env.seed.work({
      source: 'Y',
      sourcePid,
      originUrl: `https://yande.re/post/show/${sourcePid}`,
      postedAt: 1700000000000 + i * 60000,
      tags,
      resolution,
    });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
    workIds.push(workId);
  }
  function writeLocalFiles(owned) {
    // 第 0 张在盘（真实 PNG），第 1 张已删除（GM-026）。依赖下载态的用例显式关联版本。
    for (let i = 0; i < 2; i += 1) {
      const present = i === 0 ? 1 : 0;
      const workId = workIds[i];
      env.seed.localFile({
        artistId,
        relPath: `artistA/${firstSourcePid + i} artistA.png`,
        present,
        owned,
        bytes: present ? PNG_2PX : null,
        versionId: linkLocalVersions && workId !== undefined ? env.seed.versionIdOf(workId) : null,
      });
    }
  }
  writeLocalFiles(localOwned);
  return {
    artistId, roundId: round.id, workIds,
    updateLocalOwnership(owned) {
      writeLocalFiles(owned);
      env.downloadChanged();
    },
  };
}
