// B06 M1 整改 r3-K3：展示来源「哪一行」只在 waterfall/display-source.js 判定一次（含可用性），
// 卡片随出料带该行下标（displayRowIndex），前端只按下标取行——不重判 P>Y>D、不重判有效性、
// 不以「该平台第一行」兜底。反证：前端若退回按平台重选，旧行（unavailable_confirmed）在前即红。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displaySourceRow, sourceIdDisplay } from '../../../src/web/waterfall/source-display.js';
import { tagHref, postPageHref, sourceWorkHref } from '../../../src/web/waterfall/external-links.js';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';

const oldRow = {
  source: 'Y',
  sourcePid: '111',
  status: 'unavailable_confirmed',
  siteOrigin: 'https://yande.re',
  originUrl: 'https://yande.re/post/show/111',
  postedAt: 100,
};
const newRow = {
  source: 'Y',
  sourcePid: '222',
  status: 'available',
  siteOrigin: 'https://yande.re',
  originUrl: 'https://www.pixiv.net/artworks/9',
  postedAt: 200,
};
const card = { displaySource: 'Y', displayRowIndex: 1, sources: [oldRow, newRow] };

test('726 同平台失效旧行在前：站点简称／三类外链全取服务端选中的可用行', () => {
  assert.equal(displaySourceRow(card), newRow);
  assert.equal(sourceIdDisplay(card), 'Y');
  assert.equal(postPageHref(card), 'https://yande.re/post/show/222');
  assert.equal(tagHref(card, 'blue sky'), 'https://yande.re/post?tags=blue%20sky');
  assert.equal(sourceWorkHref(card), 'https://www.pixiv.net/artworks/9');
});

test('726 前端不自行选行：无服务端下标即无展示行，不按平台重选、不以首行兜底', () => {
  assert.equal(displaySourceRow({ ...card, displayRowIndex: undefined }), null);
  assert.equal(sourceIdDisplay({ ...card, displayRowIndex: null }), null);
  assert.equal(postPageHref({ ...card, displayRowIndex: undefined }), null);
  assert.equal(sourceWorkHref({ ...card, displayRowIndex: undefined }), null);
});

test('726 下标指到哪行就出哪行（下标是唯一依据，不补选）', () => {
  const selected = { ...card, displayRowIndex: 0 };
  assert.equal(displaySourceRow(selected), oldRow);
  assert.equal(sourceIdDisplay(selected), 'Y');
});

test('726 同源两行（旧失效＋新可用）：下标、排序键、准入页与页日期同取可用行', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist();
  const round = env.seed.round();
  env.crawlRepo.createTask({ roundId: round.id, artistId, tier: 1, scope: 'incremental', now: env.clock() });
  const workId = env.seed.work({ source: 'Y', sourcePid: '111', postedAt: 100 });
  const row = env.crawlRepo.recordWork({
    roundId: round.id,
    source: 'Y',
    workId,
    artistId,
    releaseState: 'candidate',
    now: env.clock(),
  });
  env.crawlRepo.setWorkReleaseState(row.id, 'released');
  env.db
    .prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE work_id = ? AND source_pid = '111'")
    .run(workId);
  env.db
    .prepare(
      'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(workId, 'Y', '222', 'available', 'https://www.pixiv.net/artworks/9', 200);

  const [released] = env.view.buildView({}).items;
  assert.equal(released.displaySource, 'Y');
  assert.equal(released.sources[released.displayRowIndex].sourcePid, '222');
  assert.equal(sourceIdDisplay(released), 'Y');
  assert.equal(postPageHref(released), 'https://yande.re/post/show/222');
  assert.equal(sourceWorkHref(released), 'https://www.pixiv.net/artworks/9');

  assert.equal(env.postedAt.postedAtOf(workId), 200, '展示来源日期取可用行');
  assert.deepEqual(env.pageDates.pagesOf({ artistId, source: 'Y' }).map((page) => page.postedAt), [200]);
  assert.ok(
    env.repository.admittedPagesOf(artistId).every((page) => page.postedAt === 200),
    '准入页身份的日期取可用行，不取失效旧行',
  );
});
