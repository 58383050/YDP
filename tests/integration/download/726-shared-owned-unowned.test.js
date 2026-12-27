// 726/GM-207（二审 r7 §1「726 等键共享」／§5 根因 1）：等键已下载事实必须压过本卡在盘
// 但未取得的行；下载态、徽标与两个筛选消费同一状态，展示路径仍归本卡。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';
import { excludeDownloaded, onlyUndownloaded } from '../../../src/server/waterfall/filter.js';

const CONTENT_KEY = '1a52e8a6d1b8a505323e61811cc71de1';

test('726 等键本卡在盘未取得：下载态与两筛选随等键已下载事实', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const dWorkId = env.seed.work({ source: 'D', sourcePid: '301', postedAt: 500 });
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '302', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: dWorkId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  for (const workId of [dWorkId, yWorkId]) {
    env.db.prepare('UPDATE work_version SET content_key = ? WHERE work_id = ?').run(CONTENT_KEY, workId);
  }
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/D_301 画师甲.jpg',
    present: 1,
    owned: 1,
    contentKey: CONTENT_KEY,
  });
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/302 画师甲.jpg',
    present: 1,
    owned: 0,
    contentKey: CONTENT_KEY,
  });

  const cardOf = (workId) => env.repository.cardsOf(artistId).find((card) => card.workId === workId);
  const dCard = cardOf(dWorkId);
  const yCard = cardOf(yWorkId);
  assert.equal(dCard.downloadState, 'downloaded');
  assert.equal(yCard.downloadState, 'downloaded', '等键已下载事实压过本卡 present=1/owned=0 行');
  assert.equal(yCard.relPath, '画师甲/302 画师甲.jpg', '展示路径仍归本卡');
  assert.notEqual(yCard.relPath, dCard.relPath, '不借他卡路径');
  assert.equal(yCard.present, 1);
  assert.equal(yCard.owned, 1, '下载态取等键已取得文件');
  assert.deepEqual(statusBadge(yCard), { label: '✔ 已保存', kind: 'downloaded' });
  assert.equal(excludeDownloaded(yCard), false, '排除已下载：两卡一致排除');
  assert.equal(onlyUndownloaded(yCard), false, '只看未下载：两卡一致排除');
  assert.notEqual(env.repository.previewFacts(yWorkId, null).relPath, null, '预览可借等键在盘字节');
});
