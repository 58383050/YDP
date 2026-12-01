// B12 M5 857（PF-029 / B12-DEBT-09）：暂缓提醒不影响抓取判断。
// 证据走真实读面：暂缓写入真实 source_reminder_snooze 后，启动登记仍按
// artist_fetch_scope 为同一画师建抓取任务；暂缓与抓取集合互不影响。
import test from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createSnoozeRepository } from '../../../src/server/notifications/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';
import { isManaged } from '../../../src/server/crawl/scope.js';

function env(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const identityRepo = createIdentityRepository(db);
  const crawlRepo = createCrawlRepository(db);
  const scheduler = createScheduler({
    repository: crawlRepo,
    isSelected: (artistId) => identityRepo.isSelected(artistId),
    clock: () => 1,
  });
  const rounds = createRounds({ repository: crawlRepo, clock: () => 1, listVersions: () => [] });
  const queue = createRescanQueue({ repository: crawlRepo, clock: () => 1 });
  const startup = createCrawlStartup({
    db, rounds, identityRepo, scheduler, queue, publish: () => {},
  });
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setCurrentName(artistId, '画师甲', 'manual');
  identityRepo.addAccount({ artistId, platform: 'Y', accountUid: '202' });
  identityRepo.addFetchScope(artistId);
  identityRepo.setSelection(artistId, true);
  return { db, identityRepo, crawlRepo, startup, artistId };
}

function queuedArtists(crawlRepo) {
  return crawlRepo.listTasksByStatus(['queued']).map((task) => task.artist_id);
}

test('857 暂缓提醒后同一画师仍在抓取面（真实启动登记建任务）', (t) => {
  const ctx = env(t);
  const snooze = createSnoozeRepository(ctx.db);
  snooze.upsert({ artistId: ctx.artistId, platform: 'D', count: 1, until: 9_999_999_999_999 });
  assert.deepEqual({ ...snooze.get(ctx.artistId, 'D') }, { count: 1, until: 9_999_999_999_999 });

  ctx.startup.register();

  assert.deepEqual(queuedArtists(ctx.crawlRepo), [ctx.artistId]);
  assert.equal(isManaged(ctx.identityRepo.getFetchScope(ctx.artistId)), true);
});

test('857 抓取读面不是恒真：移出抓取集合后同一画师不再建任务', (t) => {
  const ctx = env(t);
  ctx.identityRepo.removeFetchScope(ctx.artistId);
  ctx.startup.register();
  assert.deepEqual(queuedArtists(ctx.crawlRepo), []);
  assert.equal(isManaged(ctx.identityRepo.getFetchScope(ctx.artistId)), false);
});
