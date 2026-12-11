// B05 集成夹具：临时真库（migrate 全量至 016）+ 既有域工厂真装配（与组合根同型）。
// 只做装配与播种；642 写入链用例的生产构造链在 view.test.js 内经假站点真 HTTP 走
// adapter → recordFetcher → backfill → admission 唯一写库，不在本夹具直插 work_source。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createReleasedFacts } from '../../../src/server/waterfall/released-facts.js';
import { createRecovery } from '../../../src/server/waterfall/recovery.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';

export function createWaterfallEnv(t, { now = 1700000000000, withAttribution = false } = {}) {
  const clock = () => now;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wf-'));
  const db = openDatabase(path.join(dir, 'wf.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  const identityRepo = createIdentityRepository(db);
  const libraryRepo = createLibraryRepository(db);
  libraryRepo.ensureConfig('/lib-root', '/lib-backup');
  const crawlRepo = createCrawlRepository(db);
  // 域装配与组合根同型（B05 M4 §4.1）：repository/view 经 createWaterfallDomain 构造一次，
  // 站点事实取自同一 adapterRegistry（迁移种子已给 P/Y/D 的 target_domain）。
  const adapterRegistry = createAdapterRegistry(db);
  // 473/479/486：归属读面只在用例要求时装配（与组合根同一注入形状：仓储→域内唯一工厂）。
  const attributionRepo = withAttribution ? createAttributionRepository(db) : null;
  const domain = createWaterfallDomain({ db, identityRepo, crawlRepo, libraryRepo, adapterRegistry, clock, attributionRepo });
  const { repository, view } = domain;
  // 补回是独立事实（756）：域返回面不再携带它，用例按同一工厂、同一依赖另建一份只读面。
  const recovery = createRecovery({
    released: createReleasedFacts({
      db,
      gates: createGates({ repository: crawlRepo, clock }),
      roundIds: () => crawlRepo.listRoundIds(),
    }),
    crawlRepo,
  });
  const prefs = createUiPrefs(db);
  // 用例直读序表用（与域内解析器同一工厂、同一 009 落盘序列；无状态、无第二份事实）。
  const priority = createPriorityResolver(db);

  let batchSeq = 0;
  const seed = {
    // 画师（confirmed＋按需勾选；artist_name 不影响本批读模型）
    artist({ selected = true } = {}) {
      const artistId = identityRepo.createArtist({ status: 'confirmed' });
      if (selected) identityRepo.setSelection(artistId, true);
      return artistId;
    },
    round() {
      batchSeq += 1;
      return crawlRepo.createRound({ batchId: `batch-${batchSeq}`, kind: 'incremental', startedAt: clock() });
    },
    // 已发布登记（crawl_work 行；发布状态机本体属 B04，夹具按 released 终态播种）
    release({ roundId, artistId, source, workId }) {
      const row = crawlRepo.recordWork({ roundId, source, workId, artistId, releaseState: 'candidate', now: clock() });
      crawlRepo.setWorkReleaseState(row.id, 'released');
      return row.id;
    },
    // work 侧事实（身份行只由 admission 创建的生产语义；夹具沿其唯一写者插入）
    // originUrl＝内容回链（Y/D 常指 Pixiv，也可能为空）；站点事实另由 source_adapter.target_domain 出料。
    work({ source, sourcePid, postedAt = null, tags = null, pages = 0, resolution = '800x600', originUrl = null }) {
      const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(clock()).lastInsertRowid;
      db.prepare(
        'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).run(workId, source, String(sourcePid), 'available', originUrl, postedAt);
      if (pages > 0) {
        for (let i = 0; i < pages; i += 1) {
          db.prepare(
            'INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          ).run(workId, source, String(sourcePid), resolution, `p${i}`, 'pages_response', clock());
        }
      } else {
        db.prepare(
          'INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run(workId, source, String(sourcePid), resolution, null, null, clock());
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
    localFile({ artistId, relPath, present = 1, owned = 0, contentKey = null, versionId = null }) {
      libraryRepo.upsertFile({ artistId, relPath, present, owned, contentKey, versionId });
    },
    // 该作品某页当前版本行的 id（新版本事实）；用例播种本地文件时须带上归属。
    versionIdOf(workId, pageKey = null) {
      const page = pageKey == null || pageKey === '' ? null : String(pageKey);
      const row =
        page === null
          ? db
              .prepare('SELECT id FROM work_version WHERE work_id = ? AND page_key IS NULL ORDER BY id DESC LIMIT 1')
              .get(workId)
          : db
              .prepare('SELECT id FROM work_version WHERE work_id = ? AND page_key = ? ORDER BY id DESC LIMIT 1')
              .get(workId, page);
      return row?.id ?? null;
    },
  };

  return {
    db,
    dir,
    identityRepo,
    libraryRepo,
    crawlRepo,
    adapterRegistry,
    attributionRepo,
    domain,
    repository,
    pageDates: domain.pageDates,
    postedAt: domain.postedAt,
    recovery,
    view,
    prefs,
    priority,
    seed,
    clock,
  };
}

// 端点装配（与组合根同型）：域与 reveal 各构造一次，路由只取现成依赖；spawn 为注入桩。
export function waterfallRoutesOf(env, { spawn = () => {} } = {}) {
  const reveal = createReveal({ libraryRoot: () => env.libraryRepo.getConfig().libraryRoot, spawn });
  return createWaterfallRoutes({ domain: env.domain, reveal });
}
