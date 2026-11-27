// 736/702/GM-162（二审 r7 §1「K4 删档可用性」／§5 根因 2）：有无内容键都必须只认
// present=1 的盘上文件；已删行不得把预览钉在本机、挡住远端取图。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { downloadIntegrationFixture } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';

const MISSING = 'X/910 X.jpg';
const CONTENT_KEY = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

function seedReleased(t, contentKey) {
  const f = downloadIntegrationFixture(t, { resolveCard: async () => null });
  const clock = () => 1700000000000;
  f.db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'audit', kind: 'incremental', startedAt: clock() });
  const workId = f.db.prepare('INSERT INTO work (created_at) VALUES (?)').run(clock()).lastInsertRowid;
  f.db
    .prepare('INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, ?, ?, ?, ?)')
    .run(workId, 'Y', '910', 'available', clock());
  const versionId = f.db
    .prepare('INSERT INTO work_version (work_id, source, source_pid, content_key, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(workId, 'Y', '910', contentKey, clock()).lastInsertRowid;
  const cw = crawlRepo.recordWork({ roundId: round.id, source: 'Y', workId, artistId: 1, releaseState: 'candidate', now: clock() });
  crawlRepo.setWorkReleaseState(cw.id, 'released');
  const domain = createWaterfallDomain({
    db: f.db,
    identityRepo: f.identityRepo,
    crawlRepo,
    libraryRepo: f.library.repo,
    adapterRegistry: createAdapterRegistry(f.db),
    clock,
  });
  f.library.repo.upsertFile({ artistId: 1, relPath: MISSING, present: 0, owned: 1, contentKey, versionId });
  return { f, domain, workId };
}

for (const [label, contentKey] of [['无内容键', null], ['有内容键', CONTENT_KEY]]) {
  test(`736 已删行（${label}）不是可用文件：预览走远端且不读盘`, async (t) => {
    const { f, domain, workId } = seedReleased(t, contentKey);
    const card = domain.repository.cardsOf(1)[0];
    assert.equal(card.downloadState, 'deleted');
    assert.equal(card.relPath, MISSING, '展示与重下仍认本卡该行');
    assert.equal(domain.repository.previewFacts(workId, null).relPath, null, '已删行不得充当预览本地命中');

    let localReads = 0;
    let upstreamCalls = 0;
    const { fetchPreview } = createHdFetcher({
      factsOf: domain.repository.previewFacts,
      priority: { pick: (_kind, usable) => ['Y'].find(usable) },
      readBytes: () => {
        localReads += 1;
        return readFileSync(join(f.libraryRoot, MISSING));
      },
      clients: () => ({
        fetchPosts: async () => {
          upstreamCalls += 1;
          return { ok: false, outcome: 'http_403' };
        },
      }),
    });
    const reply = await fetchPreview({ workId });
    assert.deepEqual(reply, { ok: false, reason: 'fetch_failed', outcome: 'http_403' });
    assert.equal(localReads, 0, '不得读已删文件');
    assert.equal(upstreamCalls, 1, '必须向远端取图');
  });
}
