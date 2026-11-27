// 726/GM-207（一审 r13 §2.1 726／§2.5 I4）：P 源版本行无原生内容键时，
// 「本卡本地文件的实际字节摘要与同画师他站文件全等」仍是可靠内容证据：
// 两卡共享已下载状态，本卡路径仍归本卡；无键分支不得整段跳过共享。
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

const KEY = crypto.createHash('md5').update(Buffer.from('same-original-bytes')).digest('hex');
const P_OWN = '画师甲/910 p0 画师甲.jpg';
const Y_OWN = '画师甲/302 画师甲.jpg';

test('726 P 版本行无内容键：本卡字节摘要与他站等键文件全等即共享已下载状态', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '302', postedAt: 400 });
  const pWorkId = env.seed.work({ source: 'P', sourcePid: '910', postedAt: 300, pages: 1 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId: pWorkId });
  // Y 版本行有平台内容键；P 版本行保持无键（pixiv 适配器只给宽高）。
  env.db.prepare('UPDATE work_version SET content_key = ? WHERE work_id = ?').run(KEY, yWorkId);
  const pVersionId = env.db.prepare('SELECT id FROM work_version WHERE work_id = ? ORDER BY id LIMIT 1').get(pWorkId).id;
  env.libraryRepo.upsertFile({ artistId, relPath: Y_OWN, present: 1, owned: 1, contentKey: KEY });
  env.libraryRepo.upsertFile({ artistId, relPath: P_OWN, present: 0, owned: 1, contentKey: KEY, versionId: pVersionId });

  const pCard = env.repository.cardsOf(artistId).find((card) => card.workId === pWorkId);
  assert.equal(pCard.downloadState, 'downloaded', '等键文件在盘＝当前内容仍在本地');
  assert.equal(pCard.present, 1, '共享文件的在盘事实用于可用性');
  assert.equal(pCard.owned, 1);
  assert.equal(pCard.relPath, P_OWN, '本卡路径仍归本卡，不借他卡路径');
});

