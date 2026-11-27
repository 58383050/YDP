// 756/DPY：页键与发布日期的唯一出处是发布事实与版本页事实；
// 本卡原图选档是另一问题，撤掉本地文件读面不得让页日期读面失效。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';

test('756 页日期读面不依赖本地文件选档', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '7101', postedAt: 100, pages: 2 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });

  const query = { artistId, source: 'P' };
  assert.equal(Object.hasOwn(env.repository, 'pagesOf'), false, '页日期不再由卡片本地文件模块导出');
  const before = env.pageDates.pagesOf(query);
  assert.deepEqual(
    before.map(({ pageKey, postedAt }) => ({ pageKey, postedAt })),
    [{ pageKey: 'p0', postedAt: 100 }, { pageKey: 'p1', postedAt: 100 }],
  );

  const admittedBefore = env.repository.admittedPagesOf(artistId);
  env.libraryRepo.listFiles = () => {
    throw new Error('local selection absent');
  };
  assert.deepEqual(env.pageDates.pagesOf(query), before);
  assert.deepEqual(env.repository.admittedPagesOf(artistId), admittedBefore);
});

test('756 本卡原图选档与页日期读面互不牵连：有卡片时页面日期仍只取发布事实', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: '302', postedAt: 200 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  env.seed.localFile({ artistId, relPath: '画师/302 画师.jpg', present: 1, owned: 1 });

  assert.equal(env.repository.cardsOf(artistId).length, 1);
  assert.deepEqual(env.pageDates.pagesOf({ artistId, source: 'Y' }), [
    { workId, pageKey: null, postedAt: 200 },
  ]);
});
