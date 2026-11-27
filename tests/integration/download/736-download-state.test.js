// 736/GM-299：服务端读面对每张卡片给出确定「已下载／未下载」值，不用 null 兼表多义。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { downloadStateOf } from '../../../src/server/library/download-state.js';

test('736 单卡下载态只由本地文件事实推出，三态互斥且无 null', () => {
  assert.equal(downloadStateOf({ present: 1, owned: 1 }), 'downloaded');
  assert.equal(downloadStateOf({ present: 0, owned: 1 }), 'deleted');
  assert.equal(downloadStateOf(null), 'not_downloaded');
  for (const input of [{ present: 1, owned: 1 }, { present: 0, owned: 1 }, null]) {
    assert.notEqual(downloadStateOf(input), null, '不得以 null 表示下载态');
  }
});

test('736 同作品各页卡各自出下载态，未下载卡不得继承已下载卡', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '900', postedAt: 500, pages: 2 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  env.seed.localFile({
    artistId,
    relPath: '画师甲/900 p0 画师甲.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(workId, 'p0'),
  });

  const cards = env.view.buildView({}).items.filter((card) => card.workId === workId);
  const byPage = Object.fromEntries(cards.map((card) => [card.pageKey, card]));
  assert.equal(byPage.p0.downloadState, 'downloaded');
  assert.equal(byPage.p1.downloadState, 'not_downloaded', '未下载卡有确定值');
  assert.notEqual(byPage.p1.downloadState, byPage.p0.downloadState, '两卡状态可区分');
});
