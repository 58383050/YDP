// 683/646（二审 r8 §2「共灭：卡片与准入」／§5 根因 2）：准入页身份与卡片本地选档是两个问题。
// 未经本模块出料的前者必须自成一模块；移走本地选档时卡片/预览/定位一起失效，准入页并集照常。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';
import { createPageIdentity } from '../../../src/server/waterfall/page-identity.js';
import { createWaterfallRepository } from '../../../src/server/waterfall/repository.js';
import { createPageDates } from '../../../src/server/waterfall/page-dates.js';

test('683 准入页身份不在卡片本地文件模块的导出面', (t) => {
  const env = createWaterfallEnv(t);
  const moduleFace = createWaterfallRepository({
    db: env.db,
    released: { listReleased: () => [], sourcesOf: () => [] },
    libraryRepo: env.libraryRepo,
    priority: env.priority,
    pageIdentity: createPageIdentity({ db: env.db }),
  });
  assert.deepEqual(
    Object.keys(moduleFace).sort(),
    ['cardsOf', 'previewFacts', 'revealTarget'],
    '卡片模块只有本地文件三输出，不含准入页并集与页日期',
  );
  assert.equal(typeof env.repository.admittedPagesOf, 'function', '准入页身份自成一模块并对外出料');
  assert.equal(typeof env.pageDates.pagesOf, 'function', '页日期自成一模块并对外出料');
  assert.equal(Object.hasOwn(env.domain, 'admittedPagesOf'), false, '域读面只经 repository 一个出口');
});

test('683 本地选档失效：卡片/预览/定位一起失效，准入页身份照常出料', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '7101', postedAt: 100, pages: 2 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  const expected = env.repository.admittedPagesOf(artistId);
  assert.deepEqual(expected.map((page) => page.pageKey).sort(), ['p0', 'p1']);
  const pagesBefore = env.pageDates.pagesOf({ artistId, source: 'P' });
  assert.deepEqual(pagesBefore.map((page) => page.pageKey).sort(), ['p0', 'p1']);

  env.libraryRepo.listFiles = () => {
    throw new Error('local selection gone');
  };
  assert.throws(() => env.repository.cardsOf(artistId), /local selection gone/);
  assert.throws(() => env.repository.previewFacts(workId), /local selection gone/);
  assert.throws(() => env.repository.revealTarget(workId), /local selection gone/);
  assert.deepEqual(env.repository.admittedPagesOf(artistId), expected, '页身份不读本地文件');
  assert.deepEqual(env.pageDates.pagesOf({ artistId, source: 'P' }), pagesBefore, '页日期不读本地文件');
});

test('683 页身份失效：卡片三输出一起失效，准入页并集照常出料', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '7102', postedAt: 100, pages: 2 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  const expected = env.repository.admittedPagesOf(artistId);

  const identityGone = () => {
    throw new Error('identity gone');
  };
  const moduleFace = createWaterfallRepository({
    db: env.db,
    released: {
      listReleased: () => [{ workId, artistId }],
      sourcesOf: () => [{ source: 'P', sourcePid: '7102', status: 'available' }],
    },
    libraryRepo: env.libraryRepo,
    priority: env.priority,
    pageIdentity: { versionRowsOf: identityGone, pageKeysOf: identityGone },
  });
  const pageDates = createPageDates({
    released: {
      listReleased: () => [{ workId, artistId }],
      sourcesOf: () => [{ source: 'P', sourcePid: '7102', status: 'available' }],
    },
    pageIdentity: { versionRowsOf: identityGone, pageKeysOf: identityGone },
  });
  assert.throws(() => moduleFace.cardsOf(artistId), /identity gone/);
  assert.throws(() => pageDates.pagesOf({ artistId, source: 'P' }), /identity gone/);
  assert.throws(() => moduleFace.previewFacts(workId), /identity gone/);
  assert.throws(() => moduleFace.revealTarget(workId), /identity gone/);
  assert.deepEqual(env.repository.admittedPagesOf(artistId), expected, '准入页并集不依赖卡片选档');
});
