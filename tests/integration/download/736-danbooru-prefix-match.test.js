// 736/1030：D 站命名保留 D_ 前缀，匹配时按平台 pid 归一；归一只有一处。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';

test('736/1030 D 站 D_ 前缀文件归一后显示已下载，P 站对照仍成立', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const danbooru = env.seed.work({ source: 'D', sourcePid: '10704654', postedAt: 500 });
  const pixiv = env.seed.work({ source: 'P', sourcePid: '900', postedAt: 600, pages: 2 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: danbooru });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId: pixiv });
  env.seed.localFile({
    artistId,
    relPath: '画师甲/D_10704654 画师甲.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(danbooru),
  });
  env.seed.localFile({
    artistId,
    relPath: '画师甲/900 p0 画师甲.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(pixiv, 'p0'),
  });

  const { items } = env.view.buildView({});
  const dCard = items.find((card) => card.workId === danbooru);
  const pCard = items.find((card) => card.workId === pixiv && card.pageKey === 'p0');
  assert.equal(dCard.pageKey, null);
  assert.equal(dCard.owned, 1, 'D_ 前缀不得让该卡永不匹配');
  assert.deepEqual(statusBadge(dCard), { label: '✔ 已保存', kind: 'downloaded' });
  assert.deepEqual(statusBadge(pCard), { label: '✔ 已保存', kind: 'downloaded' }, 'P 站对照');
});

test('736 同画师同 PID 的 D/Y 独立作品各按真实文件归属', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const dWork = env.seed.work({ source: 'D', sourcePid: '910', postedAt: 500 });
  const yWork = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 600 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: dWork });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWork });
  env.seed.localFile({
    artistId,
    relPath: '画师甲/D_910 画师甲.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(dWork),
  });

  const { items } = env.view.buildView({});
  const dCard = items.find((card) => card.workId === dWork);
  const yCard = items.find((card) => card.workId === yWork);
  assert.equal(dCard.owned, 1, 'D 文件归属 D 作品');
  assert.equal(dCard.downloadState, 'downloaded');
  assert.equal(yCard.owned, null, 'Y 同号作品不得被 D 文件标记');
  assert.equal(yCard.downloadState, 'not_downloaded');

  const owners = env.repository
    .cardsOf(artistId)
    .filter((card) => card.relPath === '画师甲/D_910 画师甲.jpg');
  assert.equal(owners.length, 1, '缺失路径重下只定位唯一正确卡');
  assert.equal(owners[0].workId, dWork);
});
