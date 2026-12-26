// 1030/R14-4：Y 站 tags 参数链端到端入账——card-resolver 注入 tags → service
// resolveCardUnit → admission → downloadFileName 生成带完整标签表的 target_rel_path。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture } from './_fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';

const TAGS = ['banana_oekaki', 'blue_archive', 'halo', 'utazumi_sakurako', 'wet'];

test('1030 tags 参数链端到端：card→service→admission→task 目标路径含完整标签表', async (t) => {
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '1063243',
      url: 'https://files.yande.re/image/1063243.png',
      contentKey: null,
      tags: TAGS,
    }),
    transfer: async () => ({ bytes: Buffer.from('1030-tags-chain-bytes') }),
  });
  f.db.exec("INSERT OR IGNORE INTO artist(id,status) VALUES(1,'confirmed')");
  f.library.repo.upsertFolder({ artistId: 1, relPath: '画师甲' });
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({
    batchId: '1030-tags-chain', kind: 'incremental', startedAt: 1700000000000,
  });
  const workId = Number(
    f.db.prepare('INSERT INTO work (created_at) VALUES (?)').run(1700000000000).lastInsertRowid,
  );
  f.db.prepare(
    'INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, ?, ?, ?, ?)',
  ).run(workId, 'Y', '1063243', 'available', 1700000000000);
  f.db.prepare(
    'INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(workId, 'Y', '1063243', '2000x1000', null, null, null, 1700000000000);
  crawlRepo.recordWork({
    roundId: round.id, source: 'Y', workId, artistId: 1,
    releaseState: 'candidate', now: 1700000000000,
  });

  const result = await f.service.requestCard({ workId, pageKey: null });
  assert.equal(result.created, true, 'Y 站 tags 卡片应建任务');
  assert.equal(
    result.task.target_rel_path,
    '画师甲/yande.re 1063243 banana_oekaki blue_archive halo utazumi_sakurako wet 画师甲.png',
    '目标路径须含完整标签表',
  );
});
