// 696/GM-114（二审 r8 §1「696 实测」／§5 根因 1）：同一张卡的同键两行里只有仍在盘的那行
// 才是「本地原始文件」。卡片展示路径、预览本地命中与资源管理器定位必须同指该行；
// 只剩已删行时如实无目标（404），不得拿已删路径报成功。
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { downloadIntegrationFixture } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';

const BYTES = Buffer.from('same-key-original-bytes');
const CONTENT_KEY = crypto.createHash('md5').update(BYTES).digest('hex');
const DELETED = 'X/910 X.png';
const LIVE = 'X/910 X-1.png';

function seedCard(t, files) {
  const f = downloadIntegrationFixture(t, { resolveCard: async () => null });
  const clock = () => 1700000000000;
  f.db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run();
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({ batchId: 'r8', kind: 'incremental', startedAt: clock() });
  const workId = f.db.prepare('INSERT INTO work (created_at) VALUES (?)').run(clock()).lastInsertRowid;
  f.db
    .prepare('INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, ?, ?, ?, ?)')
    .run(workId, 'Y', '910', 'available', clock());
  f.db
    .prepare('INSERT INTO work_version (work_id, source, source_pid, content_key, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(workId, 'Y', '910', CONTENT_KEY, clock());
  const row = crawlRepo.recordWork({ roundId: round.id, source: 'Y', workId, artistId: 1, releaseState: 'candidate', now: clock() });
  crawlRepo.setWorkReleaseState(row.id, 'released');
  for (const file of files) {
    f.library.repo.upsertFile({ artistId: 1, relPath: file.relPath, present: file.present, owned: 1, contentKey: CONTENT_KEY });
  }
  const domain = createWaterfallDomain({
    db: f.db,
    identityRepo: f.identityRepo,
    crawlRepo,
    libraryRepo: f.library.repo,
    adapterRegistry: createAdapterRegistry(f.db),
    clock,
  });
  return { f, domain, workId };
}

test('696 同键两行：卡片、预览与定位同指仍在盘的原图', (t) => {
  const { f, domain, workId } = seedCard(t, [
    { relPath: DELETED, present: 0 },
    { relPath: LIVE, present: 1 },
  ]);
  mkdirSync(join(f.libraryRoot, 'X'));
  writeFileSync(join(f.libraryRoot, LIVE), BYTES);

  const card = domain.repository.cardsOf(1).find((entry) => entry.workId === workId);
  assert.equal(card.downloadState, 'downloaded');
  assert.equal(card.present, 1, '下载态取在盘行');
  assert.equal(card.relPath, LIVE, '卡片路径不得停在已删行');
  assert.equal(domain.repository.previewFacts(workId, null).relPath, LIVE, '预览命中在盘原图');

  const target = domain.repository.revealTarget(workId, null);
  assert.deepEqual(target, { workId, relPath: LIVE }, '定位与预览同源，不指已删行');

  const seen = [];
  const reveal = createReveal({
    libraryRoot: () => f.libraryRoot,
    spawn: (command, args) => seen.push([command, args[0], existsSync(args[1])]),
  });
  const result = reveal.revealByRelPath(target.relPath);
  assert.equal(result.ok, true);
  assert.deepEqual(seen, [['explorer', '/select,', true]], 'spawn 目标是盘上真实文件');
});

test('696 只剩已删行：不定位已删路径，如实无目标', (t) => {
  const { domain, workId } = seedCard(t, [{ relPath: DELETED, present: 0 }]);
  const card = domain.repository.cardsOf(1).find((entry) => entry.workId === workId);
  assert.equal(card.downloadState, 'deleted');
  assert.equal(card.relPath, DELETED, '记录与重下身份仍保留本卡该行');
  assert.equal(domain.repository.previewFacts(workId, null).relPath, null, '已删行不供预览本地命中');
  assert.equal(domain.repository.revealTarget(workId, null), null, '已删行不得作为定位目标');
});
