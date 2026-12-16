// 736：同作品各图片页按自身下载事实出料，状态不按整组统一。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';

test('736 同作品 p0 已下载、p1 未下载时两张卡状态各异', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({
    source: 'P',
    sourcePid: '900',
    postedAt: 500,
    pages: 2,
    resolution: '800x1200',
  });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  env.seed.localFile({
    artistId,
    relPath: '画师甲/900 p0 画师甲.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(workId, 'p0'),
  });

  const { items } = env.view.buildView({});
  const [p0, p1] = items
    .filter((card) => card.workId === workId)
    .sort((a, b) => a.pageKey.localeCompare(b.pageKey));

  assert.equal(p0.pageKey, 'p0');
  assert.equal(p1.pageKey, 'p1');
  assert.equal(p0.owned, 1, 'p0 自身下载事实成立');
  assert.equal(p1.owned, null, 'p1 无本地文件事实');
  assert.deepEqual(statusBadge(p0), { label: '✔ 已保存', kind: 'downloaded' });
  assert.equal(statusBadge(p1), null, 'p1 不继承 p0 的已下载标记');
  assert.notDeepEqual(statusBadge(p0), statusBadge(p1), '两卡状态不得统一');
});
