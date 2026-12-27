// 726/GM-207：同内容跨站共享状态必须在徽标与筛选消费端生效；历史同键不得冒充当前版本。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';
import {
  excludeDownloaded,
  onlyUndownloaded,
} from '../../../src/server/waterfall/filter.js';

const CONTENT_KEY = '1a52e8a6d1b8a505323e61811cc71de1';
const OTHER_KEY = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

function setVersionContentKey(env, workId, contentKey) {
  env.db
    .prepare('UPDATE work_version SET content_key = ? WHERE work_id = ?')
    .run(contentKey, workId);
}

function appendVersion(env, { workId, source, sourcePid, contentKey }) {
  env.db
    .prepare(
      `INSERT INTO work_version
         (work_id, source, source_pid, resolution, content_key, source_work_id, page_key, page_basis, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(workId, source, String(sourcePid), '2000x1000', contentKey, null, null, null, env.clock());
}

function cardOf(env, artistId, workId) {
  return env.repository.cardsOf(artistId).find((card) => card.workId === workId);
}

function consumers(card) {
  return {
    state: card.downloadState,
    badge: statusBadge(card),
    strictKeeps: excludeDownloaded(card),
    lenientKeeps: onlyUndownloaded(card),
  };
}

test('726 同内容跨站共享：两卡的徽标与两筛选都消费共享状态', (t) => {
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

  const dCard = cardOf(env, artistId, dWorkId);
  const yCard = cardOf(env, artistId, yWorkId);
  assert.deepEqual(consumers(dCard), {
    state: 'downloaded',
    badge: { label: '✔ 已保存', kind: 'downloaded' },
    strictKeeps: false,
    lenientKeeps: false,
  });
  assert.deepEqual(consumers(yCard), {
    state: 'downloaded',
    badge: { label: '✔ 已保存', kind: 'downloaded' },
    strictKeeps: false,
    lenientKeeps: false,
  });
  assert.equal(yCard.relPath, null);
  assert.equal(yCard.present, 1);
  assert.equal(yCard.owned, 1);
});

test('726 内容不同：Y 卡徽标与筛选仍按未下载处理', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const dWorkId = env.seed.work({ source: 'D', sourcePid: '910', postedAt: 500 });
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: dWorkId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  setVersionContentKey(env, dWorkId, CONTENT_KEY);
  setVersionContentKey(env, yWorkId, OTHER_KEY);
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/D_910 画师甲.jpg',
    present: 1,
    owned: 1,
    contentKey: CONTENT_KEY,
  });

  const historical = cardOf(env, artistId, yWorkId);
  assert.deepEqual(consumers(historical), {
    state: 'not_downloaded',
    badge: null,
    strictKeeps: true,
    lenientKeeps: true,
  });
  assert.equal(historical.relPath, null);
  assert.equal(historical.present, null);
  assert.equal(historical.owned, null);
});

test('726 历史同键：新版本不得借用旧版本内容键共享状态', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const dWorkId = env.seed.work({ source: 'D', sourcePid: '910', postedAt: 500 });
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'D', workId: dWorkId });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  setVersionContentKey(env, dWorkId, CONTENT_KEY);
  setVersionContentKey(env, yWorkId, CONTENT_KEY);
  appendVersion(env, { workId: yWorkId, source: 'Y', sourcePid: '910', contentKey: OTHER_KEY });
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/D_910 画师甲.jpg',
    present: 1,
    owned: 1,
    contentKey: CONTENT_KEY,
  });

  const historical = cardOf(env, artistId, yWorkId);
  assert.deepEqual(consumers(historical), {
    state: 'not_downloaded',
    badge: null,
    strictKeeps: true,
    lenientKeeps: true,
  });
  assert.equal(historical.relPath, null);
  assert.equal(historical.present, null);
  assert.equal(historical.owned, null);
});

test('726 历史同键：本卡旧文件不得把新版本标为已下载', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  setVersionContentKey(env, yWorkId, CONTENT_KEY);
  appendVersion(env, { workId: yWorkId, source: 'Y', sourcePid: '910', contentKey: OTHER_KEY });
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/910 画师甲.jpg',
    present: 1,
    owned: 1,
    contentKey: CONTENT_KEY,
  });

  const historical = cardOf(env, artistId, yWorkId);
  assert.deepEqual(consumers(historical), {
    state: 'not_downloaded',
    badge: null,
    strictKeeps: true,
    lenientKeeps: true,
  });
  assert.equal(historical.relPath, '画师甲/910 画师甲.jpg');
  assert.equal(historical.present, null);
  assert.equal(historical.owned, null);
});

test('726 历史同键：当前版本无内容键时不得回认旧键文件', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const yWorkId = env.seed.work({ source: 'Y', sourcePid: '910', postedAt: 400 });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: yWorkId });
  setVersionContentKey(env, yWorkId, CONTENT_KEY);
  appendVersion(env, { workId: yWorkId, source: 'Y', sourcePid: '910', contentKey: null });
  env.libraryRepo.upsertFile({
    artistId,
    relPath: '画师甲/910 画师甲.jpg',
    present: 1,
    owned: 1,
    contentKey: CONTENT_KEY,
  });

  const historical = cardOf(env, artistId, yWorkId);
  assert.deepEqual(consumers(historical), {
    state: 'not_downloaded',
    badge: null,
    strictKeeps: true,
    lenientKeeps: true,
  });
  assert.equal(historical.relPath, '画师甲/910 画师甲.jpg');
  assert.equal(historical.present, null);
  assert.equal(historical.owned, null);
});
