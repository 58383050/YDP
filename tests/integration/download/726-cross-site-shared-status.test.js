// 726/GM-207：同画师跨平台来源原始文件可按内容键全等共享已下载状态；
// 无内容证据或内容不同则各自管理，跨站文件不得冒充本卡路径。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

const CONTENT_KEY = '1a52e8a6d1b8a505323e61811cc71de1';

function setVersionContentKey(env, workId, contentKey) {
  env.db
    .prepare('UPDATE work_version SET content_key = ? WHERE work_id = ?')
    .run(contentKey, workId);
}

function cardsOfWork(env, workId) {
  return env.view.buildView({ strict: null }).items.filter((card) => card.workId === workId);
}

test('726 同画师 D/Y 同内容键：两卡共享已下载状态，路径仍归本卡', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const dWorkId = env.seed.work({ source: 'D', sourcePid: '910', postedAt: 500 });
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: dWorkId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  setVersionContentKey(env, dWorkId, CONTENT_KEY);
  setVersionContentKey(env, yWorkId, CONTENT_KEY);
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/D_910 画师甲.jpg',
    present: 1,
    owned: 1,
    contentKey: CONTENT_KEY,
  });

  const [dCard] = cardsOfWork(env, dWorkId);
  const yCard = env.repository.cardsOf(artistId).find(card => card.workId === yWorkId);
  assert.deepEqual(env.view.buildView().items.map(card => card.workId), [dWorkId],
    '共享下载状态保留，瀑布流只展示实际持有原图的 D 卡');
  assert.equal(dCard.present, 1);
  assert.equal(dCard.downloadState, 'downloaded');
  assert.equal(yCard.downloadState, 'downloaded', '同内容已下载状态跨站共享');
  assert.equal(dCard.relPath, '画师甲/D_910 画师甲.jpg');
  assert.equal(yCard.relPath, null, '跨站文件不得冒充本卡路径');
  assert.equal(yCard.present, 1, '共享文件事实用于下载状态');
  assert.equal(yCard.owned, 1);
});

test('726 同号但无内容键证据：不共享已下载状态', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const dWorkId = env.seed.work({ source: 'D', sourcePid: '910', postedAt: 500 });
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: dWorkId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  env.seed.localFile({
    artistId,
    relPath: '画师甲/D_910 画师甲.jpg',
    present: 1,
    owned: 1,
    versionId: env.seed.versionIdOf(dWorkId),
  });

  const [dCard] = cardsOfWork(env, dWorkId);
  const [yCard] = cardsOfWork(env, yWorkId);
  assert.equal(dCard.downloadState, 'downloaded');
  assert.equal(yCard.downloadState, 'not_downloaded');
});

test('726 内容键不同的版本：各自管理下载状态', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const dWorkId = env.seed.work({ source: 'D', sourcePid: '910', postedAt: 500 });
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: dWorkId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  setVersionContentKey(env, dWorkId, CONTENT_KEY);
  setVersionContentKey(env, yWorkId, 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb');
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/D_910 画师甲.jpg',
    present: 1,
    owned: 1,
    contentKey: CONTENT_KEY,
  });

  const [dCard] = cardsOfWork(env, dWorkId);
  const [yCard] = cardsOfWork(env, yWorkId);
  assert.equal(dCard.downloadState, 'downloaded');
  assert.equal(yCard.downloadState, 'not_downloaded');
});
