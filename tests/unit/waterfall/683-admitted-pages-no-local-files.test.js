// 683（二审 r7 §2「准入页与本地选择共灭不成立」／§5 根因 3）：准入页身份并集只由
// 已发布页事实与候选行决定，本地文件读取失效不得改变它。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';

test('683 本地文件读取失效：准入页身份并集不变', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '7101', postedAt: 100, pages: 2 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });

  const expected = env.repository.admittedPagesOf(artistId);
  assert.deepEqual(expected.map((page) => page.pageKey).sort(), ['p0', 'p1']);

  env.libraryRepo.listFiles = () => {
    throw new Error('local selection touched');
  };
  assert.throws(() => env.repository.cardsOf(artistId), /local selection touched/);
  assert.deepEqual(env.repository.admittedPagesOf(artistId), expected, '页身份不依赖本地文件选择');
});
