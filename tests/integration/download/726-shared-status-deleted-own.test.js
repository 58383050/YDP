// 726/GM-207（二审 r6 §1「等键冲突」）：本卡当前版文件已删除、同画师等键文件仍在盘时，
// 两卡共享「已下载」状态；本卡路径仍归本卡（不借他卡路径），筛选与徽标消费同一状态。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';
import { excludeDownloaded, onlyUndownloaded } from '../../../src/server/waterfall/filter.js';

const CONTENT_KEY = '1a52e8a6d1b8a505323e61811cc71de1';

test('726 本卡已删但等键文件在盘：两卡同出已下载，本卡路径不借他卡', (t) => {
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
    present: 0,
    owned: 1,
    contentKey: CONTENT_KEY,
  });

  const cardOf = (workId) => env.repository.cardsOf(artistId).find((card) => card.workId === workId);
  const dCard = cardOf(dWorkId);
  const yCard = cardOf(yWorkId);
  assert.equal(dCard.downloadState, 'downloaded');
  assert.equal(yCard.downloadState, 'downloaded', '等键文件在盘＝当前内容仍在本地，共享已下载');
  assert.equal(yCard.relPath, '画师甲/302 画师甲.jpg', '本卡路径仍归本卡');
  assert.notEqual(yCard.relPath, dCard.relPath, '不借他卡路径');
  assert.equal(yCard.present, 1, '共享文件的在盘事实用于可用性');
  assert.equal(yCard.owned, 1);
  assert.deepEqual(statusBadge(yCard), { label: '✔ 已保存', kind: 'downloaded' });
  assert.equal(excludeDownloaded(yCard), false, '排除已下载：两张卡一致排除');
  assert.equal(onlyUndownloaded(yCard), false, '只看未下载：两张卡一致排除');
});
