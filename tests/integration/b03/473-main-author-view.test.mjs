// 473 / G-CAND-494：合作作品在可信主要作者已定时只归主作者作品视图；其他已核实参与者
// 只得到指向同一作品的参与关联入口（association），不并入其个人作品列表；主作者未定时不指定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { applyOwnerDecision } from '../../../src/server/attribution/ownership.js';

// 一件合作作品：Y 来源 + P 来源（pid＝归属对象），发布行画师＝uploader。
function seedCoop(env, { uploader, pid }) {
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: `Y-${pid}`, postedAt: '2024-01-01T00:00:00Z' });
  env.db
    .prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', ?, 'available', '2024-02-01T00:00:00Z')",
    )
    .run(workId, String(pid));
  env.seed.release({ roundId: round.id, artistId: uploader, source: 'Y', workId });
  return workId;
}

function viewOf(env, artistIds) {
  return env.domain.orderProjection.orderKeys({ artistIds, clustersOf: () => [] });
}

test('473 可信主作者：作品只归主作者个人视图，其他参与者只出参与关联卡', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const main = env.seed.artist();
  const participant = env.seed.artist();
  const workId = seedCoop(env, { uploader: participant, pid: 1001 });
  applyOwnerDecision(env.attributionRepo, {
    pid: 1001,
    setMainArtist: main,
    addParticipants: [main, participant],
  });

  const mainCards = env.repository.cardsOf(main);
  assert.equal(mainCards.length, 1);
  assert.equal(mainCards[0].workId, workId);
  assert.equal(mainCards[0].association, false, '主作者视图是个人作品，不是关联入口');

  const participantCards = env.repository.cardsOf(participant);
  assert.deepEqual(participantCards, [], '参与者个人作品列表不得自动收录合作作品');

  const associations = env.repository.cardsOf(participant, { association: true });
  assert.equal(associations.length, 1);
  assert.equal(associations[0].workId, workId, '关联入口追溯到同一可信作品');
  assert.equal(associations[0].association, true);
});

test('473 可见瀑布流：主作者与参与者同时勾选时同一作品只出一张（不重复计数）', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const main = env.seed.artist();
  const participant = env.seed.artist();
  const workId = seedCoop(env, { uploader: participant, pid: 1002 });
  applyOwnerDecision(env.attributionRepo, {
    pid: 1002,
    setMainArtist: main,
    addParticipants: [main, participant],
  });

  const both = viewOf(env, [main, participant]);
  const same = both.filter((entry) => entry.card.workId === workId);
  assert.equal(same.length, 1, '同一作品身份只出一次');
  assert.equal(same[0].card.association, false, '优先以主作者的个人作品呈现');

  // 只勾选参与者时，作品仍可经关联入口到达（不消失、不冒充其个人作品）。
  const onlyParticipant = viewOf(env, [participant]);
  const reachable = onlyParticipant.filter((entry) => entry.card.workId === workId);
  assert.equal(reachable.length, 1);
  assert.equal(reachable[0].card.association, true);
});

test('473 主作者未可信确定：不按上传账号/顺序指定，旧视图行为保持不变', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const uploader = env.seed.artist();
  const other = env.seed.artist();
  const workId = seedCoop(env, { uploader, pid: 1003 });
  // 只落参与证据、不落主作者（原件禁止凭空指定）。
  applyOwnerDecision(env.attributionRepo, { pid: 1003, addParticipants: [uploader, other] });

  const uploaderCards = env.repository.cardsOf(uploader);
  assert.equal(uploaderCards.length, 1);
  assert.equal(uploaderCards[0].workId, workId);
  assert.equal(uploaderCards[0].association, false);
  assert.deepEqual(env.repository.cardsOf(other), [], '未被指定为主作者者不收作品');
  assert.deepEqual(env.repository.cardsOf(other, { association: true }), [], '主作者未定时不出关联入口');
});

test('473 无归属事实的作品仍按发布行画师出料（旧行为不回归）', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const artistId = env.seed.artist();
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: 'Y-plain' });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
  const cards = env.repository.cardsOf(artistId);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].workId, workId);
  assert.equal(cards[0].association, false);
});
