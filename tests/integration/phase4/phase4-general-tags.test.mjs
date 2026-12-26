// 第4阶段（用户 2026-12-19 裁决）：站点标签完整抓取并存储，包括 general；
// 详情默认隐藏 general，但隐藏只发生在展示层，存储与卡片出料不得丢标签。
// 真 SQLite + 真元数据写入者 + 真瀑布流仓储，不触网。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';

test('第4阶段 标签：general 与 circle 一并存储，并由卡片带出来源分类', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const roundId = env.seed.round().id;
  const workId = env.seed.work({ source: 'Y', sourcePid: '7001', postedAt: 100 });
  env.seed.release({ roundId, artistId, source: 'Y', workId });
  const tags = ['circle_name', 'artist_name', 'copyright_name', 'character_name', 'general_name'];
  const tagTypes = {
    circle_name: 'circle',
    artist_name: 'artist',
    copyright_name: 'copyright',
    character_name: 'character',
    general_name: 'general',
  };

  createMetadata(env.db).applyVisit({ workId, source: 'Y', tags, tagTypes });
  const facts = createMetadata(env.db).tagFactsOf(workId, { withSource: true });
  assert.deepEqual(facts, { source: 'Y', tags, types: tagTypes }, '完整分类必须原样落库');

  const card = env.repository.cardsOf(artistId).find((entry) => entry.workId === workId);
  assert.equal(card.tagSource, 'Y', '卡片标签来源必须是实际抓取站点');
  assert.deepEqual(card.tags, tags, '卡片不得丢掉 general 标签');
  assert.deepEqual(card.tagTypes, tagTypes, '卡片分类必须与存储同源');
});
