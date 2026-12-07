// B05 M4 seq 2／5／6 与 B05-R3：外链三构造点在真实读模型字段形状上成立。
// 覆盖四类输入：Y/D 的 content 回链指 Pixiv、回链为空；以及多来源卡（Y 优先）的站别分支。
// 站点事实只来自 source_adapter.target_domain（经 view 出料），与 origin_url 互不顶替。

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { tagHref, postPageHref, sourceWorkHref } from '../../../src/web/waterfall/external-links.js';

// 一张卡要进读模型：勾选画师＋已发布登记（目录选择与发布状态机本体属既有批次，夹具按终态播种）。
function seedCard(env, opts) {
  const artistId = env.seed.artist();
  const round = env.seed.round();
  const workId = env.seed.work(opts);
  env.seed.release({ roundId: round.id, artistId, source: opts.source, workId });
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1);
  return items[0];
}

test('Y 行：站点事实 yande.re 出料，内容回链指 Pixiv 原样保留', (t) => {
  const env = createWaterfallEnv(t);
  const card = seedCard(env, { source: 'Y', sourcePid: '9001', originUrl: 'https://www.pixiv.net/artworks/7' });

  assert.equal(card.displaySource, 'Y');
  assert.equal(card.sources[0].siteOrigin, 'https://yande.re');

  assert.equal(postPageHref(card), 'https://yande.re/post/show/9001');
  assert.equal(tagHref(card, 'blue sky'), 'https://yande.re/post?tags=blue%20sky');
  assert.equal(sourceWorkHref(card), 'https://www.pixiv.net/artworks/7');
});

test('Y 行回链为空：站点事实仍在（有站点≠有回链），标签/作品页可点、原站链接不渲染', (t) => {
  const env = createWaterfallEnv(t);
  const card = seedCard(env, { source: 'Y', sourcePid: '9002', originUrl: null });

  assert.equal(card.sources[0].siteOrigin, 'https://yande.re');
  assert.equal(postPageHref(card), 'https://yande.re/post/show/9002');
  assert.equal(tagHref(card, 'x'), 'https://yande.re/post?tags=x');
  assert.equal(sourceWorkHref(card), null);
});

test('D 行回链为空串：按无回链处理，不返回空串', (t) => {
  const env = createWaterfallEnv(t);
  const card = seedCard(env, { source: 'D', sourcePid: '9003', originUrl: '' });

  assert.equal(card.sources[0].siteOrigin, 'https://danbooru.donmai.us');
  assert.equal(postPageHref(card), 'https://danbooru.donmai.us/posts/9003');
  assert.equal(tagHref(card, 'blue_sky'), 'https://danbooru.donmai.us/posts?tags=blue_sky');
  assert.equal(sourceWorkHref(card), null);
});

test('P 行：作品页走 /artworks/，标签页走 /tags/:tag/artworks；原站链接即回链', (t) => {
  const env = createWaterfallEnv(t);
  const card = seedCard(env, { source: 'P', sourcePid: '9004', originUrl: 'https://www.pixiv.net/artworks/9004' });

  assert.equal(card.sources[0].siteOrigin, 'https://www.pixiv.net');
  assert.equal(postPageHref(card), 'https://www.pixiv.net/artworks/9004');
  assert.equal(tagHref(card, '猫 / 空'), 'https://www.pixiv.net/tags/%E7%8C%AB%20%2F%20%E7%A9%BA/artworks');
  assert.equal(sourceWorkHref(card), 'https://www.pixiv.net/artworks/9004');
});

test('多来源卡：三类外链都按展示来源那一行取值（不跨行拼接）', (t) => {
  const env = createWaterfallEnv(t);
  // 先播 P 行（回链即 Pixiv），再补同作品的 Y 行（回链也指 Pixiv）。
  const card = (() => {
    const artistId = env.seed.artist();
    const round = env.seed.round();
    const workId = env.seed.work({
      source: 'P',
      sourcePid: '9005',
      originUrl: 'https://www.pixiv.net/artworks/9005',
    });
    env.db
      .prepare('INSERT INTO work_source (work_id, source, source_pid, status, origin_url) VALUES (?, ?, ?, ?, ?)')
      .run(workId, 'Y', 'y-9005', 'available', 'https://www.pixiv.net/artworks/9005');
    // 图片展示优先级 P>Y>D；P 行失效后展示来源回退到 Y，仍须整组取 Y 行事实。
    env.db
      .prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE work_id = ? AND source = 'P'")
      .run(workId);
    env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
    const { items } = env.view.buildView({});
    assert.equal(items.length, 1);
    return items[0];
  })();

  assert.equal(card.displaySource, 'Y');
  assert.equal(postPageHref(card), 'https://yande.re/post/show/y-9005');
  assert.equal(tagHref(card, 'x'), 'https://yande.re/post?tags=x');
  assert.equal(sourceWorkHref(card), 'https://www.pixiv.net/artworks/9005');
});
