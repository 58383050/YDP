// 486 / G-CAND-507：争议 P 关联在前台不作为可信来源展示（展示行、取件行、预览行同一谓词）。
// 原件义务：有争议的 P 链接/作者/图源标识不得展示为已确认正确图源；原 Y 作品与证据保留；
// 真正纠正后恢复可信展示。判据对原件，不读散文方案。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { applyOwnerDecision } from '../../../src/server/attribution/ownership.js';
import { isUsableSource } from '../../../src/server/waterfall/display-source.js';

function seedTwoSource(env, other = 'Y') {
  const artistId = env.seed.artist();
  const round = env.seed.round();
  const workId = env.seed.work({ source: other, sourcePid: other + '-1', postedAt: '2024-01-01T00:00:00Z' });
  env.db
    .prepare(
      "INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', '9001', 'available', '2024-02-01T00:00:00Z')",
    )
    .run(workId);
  env.seed.release({ roundId: round.id, artistId, source: other, workId });
  return { artistId, workId };
}

function cardOfView(env, artistId) {
  const view = env.view.buildView({ strict: false, artistId });
  return env.view.itemsOf(view.viewId);
}

test('486 无争议时 P 优先于 D（基线，证明判定确实由争议位驱动）', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const { artistId } = seedTwoSource(env, 'D');
  const [card] = cardOfView(env, artistId);
  assert.equal(card.displaySource, 'P');
  assert.equal(card.sources[card.displayRowIndex].source, 'P');
});

test('486 争议 P 关联：保留优先展示的 Y，P 行保留且不可用，原 Y 作品不变', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const { artistId, workId } = seedTwoSource(env);
  applyOwnerDecision(env.attributionRepo, { pid: 9001, setPLinkState: 'disputed' });
  const card = cardOfView(env, artistId).find((entry) => entry.workId === workId);
  assert.ok(card, '原作品仍在瀑布流中（不因争议删除）');
  assert.equal(card.displaySource, 'Y', '展示来源不得是有争议的 P');
  assert.equal(card.sources[card.displayRowIndex].source, 'Y');
  const pRow = card.sources.find((row) => row.source === 'P');
  assert.ok(pRow, '争议 P 关联行与证据仍保留（append-only）');
  assert.equal(isUsableSource(pRow), false, '争议 P 行不得作为可信来源参与展示/取件');
  assert.equal(isUsableSource(card.sources.find((row) => row.source === 'Y')), true);
});

test('486 真正纠正后恢复可信展示（同一读面，不重建第二套状态）', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const { artistId } = seedTwoSource(env, 'D');
  applyOwnerDecision(env.attributionRepo, { pid: 9001, setPLinkState: 'disputed' });
  assert.equal(cardOfView(env, artistId)[0].displaySource, 'D');
  applyOwnerDecision(env.attributionRepo, { pid: 9001, setPLinkState: 'linked' });
  const restored = cardOfView(env, artistId)[0];
  assert.equal(restored.displaySource, 'P');
  assert.equal(isUsableSource(restored.sources.find((row) => row.source === 'P')), true);
});

test('486/F-03 多 P 行：争议位逐 PID 行判定，一条争议不连带另一条，也不改画师归属', (t) => {
  const env = createWaterfallEnv(t, { withAttribution: true });
  const uploader = env.seed.artist();
  const wrongOwner = env.seed.artist();
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'Y', sourcePid: 'Y-1', postedAt: '2024-01-01T00:00:00Z' });
  for (const pid of ['9001', '9002']) {
    env.db
      .prepare(
        "INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'P', ?, 'available', '2024-02-01T00:00:00Z')",
      )
      .run(workId, pid);
  }
  env.seed.release({ roundId: round.id, artistId: uploader, source: 'Y', workId });
  // 9001 被标争议且挂着错误的候选主作者；9002 已确认、主作者仍是上传画师。
  applyOwnerDecision(env.attributionRepo, { pid: 9001, setPLinkState: 'disputed', setMainArtist: wrongOwner });
  applyOwnerDecision(env.attributionRepo, { pid: 9002, setMainArtist: uploader });

  const card = env.repository.cardsOf(uploader).find((entry) => entry.workId === workId);
  assert.ok(card, '正确行仍在原画师视图');
  assert.deepEqual(
    card.sources.map((row) => [row.sourcePid, row.disputed]),
    [['Y-1', false], ['9001', true], ['9002', false]],
    '争议位只落在 9001 这一行，9002 不受连带',
  );
  assert.equal(isUsableSource(card.sources.find((row) => row.sourcePid === '9002')), true);
  assert.equal(card.association, false, '错误行不得把作品改判给错误主作者');
  // 错误主作者视图不因争议行拿到该作品。
  assert.equal(env.repository.cardsOf(wrongOwner).some((entry) => entry.workId === workId), false);
});
